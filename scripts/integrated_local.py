"""Gated 0021 to 0025 local handover. Run via scripts/main-local.ps1 only.
No in-place schema changes. An old DB is never selected after new writes.
"""

import hashlib
import json
import os
import re
import stat
import subprocess
import sys
import time
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / "reports/private/integration-1212"
RC = ROOT / "reports/private/delivery-1212-rc3"
REFRESH = ROOT / "reports/private/integration-1212-final"
CURRENT = AUDIT / "current-app.json"
BASE = ROOT / "reports/private/local8000-1212"
APP = "68f2c068589ecc3b554205eed0dbb28f01c9f9e6918ab15ddec1f101090d2397"
OLD = "socialone-v4_postgres-alpine-data"
NEW = "socialone-v4_main-0025-68f2c068"
PG = "socialone-v4-postgres-1"
TEMP = "socialone-integration-pg-68f2c068"
NET = "socialone-integration-internal-68f2c068"
PG_IMAGE = "sha256:b8a6ab14ee909165dd2a34eef3e70d46e5ade6892d054893412bbdfc91a34c6d"
REDIS_IMAGE = "sha256:a786ca7e4e23d74e01a898b52146ae125a2471d6baa9bfadba4e42d7e2bcf713"
START = "0021_game_account_listings"
TARGET = "0025_affiliate_interests"
BASE_ARGS = [
    "compose",
    "--project-name",
    "socialone-v4",
    "-f",
    "compose.yaml",
    "-f",
    "compose.local8000.yaml",
]
SWITCH = ["-f", "compose.integrated-local.yaml"]
UPDATE = ["-f", "compose.refresh-local.yaml"]
AUTH_RATE_LIMIT_OVERLAY = ("-f", "compose.auth-rate-limits-local.yaml")
use_refresh = False
SERVICES = ["backend", "renderer", "worker", "scheduler", "nginx"]


def require(cond, reason):
    if not cond:
        raise RuntimeError(reason)


def read(path):
    return json.loads(path.read_text("utf-8-sig"))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def log(event, **detail):
    record = dict(utc=datetime.now(UTC).isoformat(), event=event, **detail)
    with (AUDIT / "operations.jsonl").open("a", encoding="utf8") as f:
        print(json.dumps(record), file=f)
    print(json.dumps(record), flush=True)


def docker(*args, timeout=160):
    run = subprocess.run(
        ["docker", *args], capture_output=True, timeout=timeout, cwd=ROOT, check=False
    )
    if run.returncode:
        # Do not propagate potentially secret-bearing Compose diagnostics.
        reasons = [
            "permission denied",
            "already exists",
            "connection refused",
            "no such",
            "unhealthy",
            "not found",
            "unknown flag",
            "could not open",
            "not running",
            "does not exist",
            "password authentication failed",
        ]
        why = [r for r in reasons if r in run.stderr.decode("utf8", "replace").lower()]
        raise RuntimeError(f"Docker {args[0]} failed {run.returncode}: {why}")
    return run.stdout.decode("utf8").strip()


def auth_rate_limit_overlay():
    source = os.getenv("SOCIALONE_RATE_LIMIT_KEY_SOURCE")
    if not source:
        return ()
    path = Path(source)
    require(
        path.is_absolute()
        and not source.startswith(("\\\\", "//"))
        and not any(char in source for char in ("\x00", "\r", "\n"))
        and not any(part == ".." or ":" in part for part in path.parts[1:]),
        "The auth rate limit key source must be an absolute local file",
    )
    try:
        # Check each component from the drive/root down so we do not traverse
        # a symlink or junction while validating the owner-supplied mount.
        for entry in (*reversed(path.parents), path):
            metadata = entry.lstat()
            require(
                not stat.S_ISLNK(metadata.st_mode)
                and not (getattr(metadata, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT),
                "The auth rate limit key path may not contain a symlink or reparse point",
            )
        require(stat.S_ISREG(metadata.st_mode), "The auth rate limit key must be a regular local file")
    except (OSError, ValueError):
        raise RuntimeError("The configured auth rate limit key file is unavailable") from None
    return AUTH_RATE_LIMIT_OVERLAY


def compose(new, *args, include_auth_mount=False):
    return docker(
        *BASE_ARGS,
        *(SWITCH if new else []),
        *(UPDATE if new and use_refresh else []),
        *(auth_rate_limit_overlay() if include_auth_mount else ()),
        *args,
    )


def inspect(name, expr):
    return docker("inspect", name, "--format", "{{" + expr + "}}")


def engine(*, recovery=False):
    require(
        not os.environ.get("DOCKER_HOST")
        and docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}")
        in (
            "npipe:////./pipe/dockerDesktopLinuxEngine",
            "npipe:////./pipe/docker_engine",
        ),
        "Local Docker Desktop required",
    )
    require(
        os.getenv("SOCIALONE_V4_PORT") == "8000" and os.getenv("SOCIALONE_DEMO") == "0",
        "Use protected local launcher",
    )
    require(
        inspect("socialone-v4-redis-1", ".Image") == REDIS_IMAGE
        and inspect(PG, ".Image") == PG_IMAGE
        and docker(
            "image",
            "inspect",
            "socialone-v4-test-postgres:17.12",
            "--format",
            "{{.Id}}",
        )
        == PG_IMAGE,
        "Database/Redis base drift",
    )
    require(
        docker("exec", "socialone-v4-redis-1", "redis-cli", "PING") == "PONG",
        "Redis unhealthy",
    )
    release = ROOT / "reports/private/delivery-1212"
    require(digest(release / "candidate.json") == APP, "Expected frozen QA candidate")
    receipt = read(release / "verdict.json")
    require(
        receipt["candidate_sha256"] == APP and receipt["verdict"] == "accept",
        "Missing QA review",
    )
    for path, expected in read(release / "candidate.json")["inputs"].items():
        require(digest(ROOT / path) == expected, "Build evidence drift")
    for new in (True, False):
        compose(new, "config", "--quiet")
        for name, info in images(new).items():
            tag = info["tag"] if new else f"socialone-v4-{name}:0.4.0"
            require(
                docker("image", "inspect", tag, "--format", "{{.Id}}") == info["image"],
                name + " tag drift",
            )
    if recovery:
        return
    require(
        mount("socialone-v4-test-postgres-1")
        == "socialone-v4-test_postgres-alpine-data",
        "Previous storage drift",
    )
    with urllib.request.urlopen(
        "http://127.0.0.1:18014/api/v1/ready", timeout=8
    ) as res:
        old = json.load(res)
        require(
            old["status"] == "ok" and old["fixtures"] is False, "Previous health failed"
        )


def images(new):
    directory = (REFRESH if use_refresh else RC) if new else BASE
    return {
        k: v
        for part in ("backend", "web")
        for k, v in read(directory / (part + "-image.json")).items()
        if k in ("backend", "renderer", "nginx")
    }


def mount(container):
    return docker(
        "inspect",
        container,
        "--format",
        '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}',
    )


def sql(container, query):
    return docker(
        "exec",
        container,
        "psql",
        "-X",
        "-qAt",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "socialone_migrator",
        "-d",
        "socialone_db",
        "-c",
        "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY; SET LOCAL timezone='UTC'; "
        + query
        + "; COMMIT;",
    )


def state(container, revision):
    data = sql(
        container,
        """SELECT current_database(),version_num,(SELECT count(*) FROM sqlite_imports),
     (SELECT count(*) FROM financial_differences),(SELECT count(*) FROM users u LEFT JOIN
     (SELECT user_id,sum(amount) AS net FROM ledger GROUP BY user_id) l ON u.id=l.user_id
     WHERE u.balance<>coalesce(l.net,0)),(SELECT count(*) FROM ledger),(SELECT count(*) FROM pg_tables
     WHERE schemaname='public') FROM alembic_version""",
    ).split("|")
    require(
        data[:5] == ["socialone_db", revision, "1", "0", "0"],
        "Schema, identity or ledger mismatch",
    )
    return {
        "revision": revision,
        "ledger": int(data[5]),
        "tables": int(data[6]),
        "differences": 0,
    }


def fingerprint(container):
    names = sql(
        container,
        "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1",
    ).splitlines()
    require(
        names and all(re.fullmatch("[a-z_][a-z0-9_]*", n) for n in names),
        "Table inventory mismatch",
    )
    # Compare every row in a stable snapshot; only table digest, count and sequence information exit PG.
    stmts = [
        f"""SELECT '{name}',count(*),md5(string_agg(row_hash,'' ORDER BY row_hash)) FROM
    (SELECT md5(row_to_json(t)::text) AS row_hash FROM public."{name}" t) x"""
        for name in names
    ]
    stmts.append(
        "SELECT sequencename,last_value FROM pg_sequences WHERE schemaname='public' ORDER BY 1"
    )
    return hashlib.sha256(sql(container, ";".join(stmts)).encode()).hexdigest()


def verify_services(new):
    require(mount(PG) == (NEW if new else OLD), "Main storage mismatch")
    current = images(new)
    for service in SERVICES:
        cid = "socialone-v4-" + service + "-1"
        part = "backend" if service in ("scheduler", "worker") else service
        require(
            inspect(cid, ".Image") == current[part]["image"]
            and inspect(cid, ".State.Running") == "true",
            "Service mismatch " + service,
        )
    require(
        docker("port", "socialone-v4-nginx-1", "8080/tcp") == "127.0.0.1:8000",
        "Unexpected port",
    )
    flags = docker(
        "inspect",
        "socialone-v4-backend-1",
        "--format",
        "{{range .Mounts}}{{.Destination}}={{.RW}} {{end}}",
    )
    require(
        all(
            "/run/secrets/" + s + "=false" in flags
            for s in ("term24_key", "social24_key")
        ),
        "Secret mount mismatch",
    )
    return state(PG, TARGET if new else START)


def prepare(backup, sha):
    require(
        backup
        and re.fullmatch("[a-z0-9-]{3,48}", backup)
        and sha
        and re.fullmatch("[a-f0-9]{64}", sha),
        "Invalid snapshot reference",
    )
    original = verify_services(False)
    require(
        NEW not in docker("volume", "ls", "-q").splitlines(),
        "Never overwrite a prepared volume",
    )
    require(
        NET not in docker("network", "ls", "--format", "{{.Name}}").splitlines(),
        "Existing rehearsal network",
    )
    snap = f"/snapshot/.socialone-closure/socialone-main-0021-{backup}.dump"
    docker("network", "create", "--internal", NET)
    docker(
        "volume",
        "create",
        "--label",
        "com.docker.compose.project=socialone-v4",
        "--label",
        "socialone.release=" + APP,
        NEW,
    )
    os.environ["POSTGRES_PASSWORD"] = os.environ["SOCIALONE_POSTGRES_PASSWORD"]
    try:
        docker(
            "run",
            "--pull",
            "never",
            "--name",
            TEMP,
            "--network",
            NET,
            "--network-alias",
            "postgres",
            "-e",
            "POSTGRES_PASSWORD",
            "-e",
            "POSTGRES_DB=socialone_db",
            "-e",
            "POSTGRES_USER=socialone_migrator",
            "--mount",
            "type=volume,source=" + NEW + ",target=/var/lib/postgresql/data",
            "--mount",
            "type=volume,source=" + OLD + ",target=/snapshot,readonly",
            "-d",
            PG_IMAGE,
        )
    finally:
        os.environ.pop("POSTGRES_PASSWORD", None)
    require(mount(TEMP) == NEW, "Rehearsal mount mismatch")
    for _ in range(40):
        try:
            if docker(
                "exec",
                TEMP,
                "pg_isready",
                "-h",
                "127.0.0.1",
                "-U",
                "socialone_migrator",
                "-d",
                "socialone_db",
            ).endswith("accepting connections"):
                break
        except RuntimeError:
            pass
        time.sleep(1)
    else:
        raise RuntimeError("Staged PostgreSQL not ready")
    require(
        docker("exec", TEMP, "sha256sum", snap).split()[0] == sha,
        "Snapshot digest mismatch",
    )
    require(
        sql(TEMP, "SELECT count(*) FROM pg_tables WHERE schemaname='public'") == "0",
        "Nonempty clone",
    )
    docker(
        "exec",
        TEMP,
        "pg_restore",
        "--no-owner",
        "--no-acl",
        "--single-transaction",
        "--exit-on-error",
        "-U",
        "socialone_migrator",
        "-d",
        "socialone_db",
        snap,
    )
    require(state(TEMP, START) == original, "Restored state mismatch")
    restored = fingerprint(TEMP)
    require(restored == fingerprint(PG), "Main changed since snapshot")
    log("verified_restore", fingerprint=restored, **original)

    def isolated(*cmd):
        docker(
            "run",
            "--pull",
            "never",
            "--rm",
            "--network",
            NET,
            "--security-opt",
            "no-new-privileges:true",
            "-e",
            "SOCIALONE_DATABASE_URL",
            "-e",
            "SOCIALONE_MIGRATION_DATABASE_URL",
            images(True)["backend"]["image"],
            *cmd,
        )

    isolated("alembic", "-c", "backend/alembic.ini", "upgrade", "head")
    isolated("python", "-B", "database/scripts/grant_app_role.py")
    after = state(TEMP, TARGET)
    require(
        after["ledger"] == original["ledger"] and after["tables"] == 98,
        "Unexpected target data",
    )
    staged = fingerprint(TEMP)
    require(
        inspect(TEMP, ".Image") == PG_IMAGE and mount(TEMP) == NEW,
        "Unexpected staging identity",
    )
    docker("stop", "-t", "40", TEMP)
    receipt = {
        "candidate": APP,
        "volume": NEW,
        "old": OLD,
        "backup_sha256": sha,
        "backup_id": backup,
        "source": restored,
        "staged": staged,
        "original": original,
        "after": after,
    }
    with (AUDIT / "rehearsal.json").open("x", encoding="utf8") as f:
        json.dump(receipt, f, indent=2)
    log("rehearsed", **receipt)


def verify_queue():
    # Single default Celery queue, including Kombu priority lists and reserved jobs.
    check = """local cursor='0'
    repeat
      local r=redis.call('SCAN',cursor,'MATCH','celery*','COUNT',100)
      cursor=r[1]
      for _,k in ipairs(r[2]) do
        if redis.call('TYPE',k).ok=='list' and redis.call('LLEN',k)>0 then return 0 end
      end
    until cursor=='0'
    return 1-redis.call('EXISTS','unacked','unacked_index')"""
    require(
        docker("exec", "socialone-v4-redis-1", "redis-cli", "EVAL_RO", check, "0")
        == "1",
        "Queued or unacknowledged work",
    )


def quiesced_snapshot():
    """Pause only the local service writers; always resume before restoring offline."""
    from uuid import uuid4

    backup = "rc3-" + uuid4().hex[:12]
    services = ["socialone-v4-" + s + "-1" for s in ("scheduler", "worker", "backend")]
    require(
        all(inspect(c, ".State.Paused") == "false" for c in services),
        "Another maintenance operation active",
    )
    verify_queue()
    paused = []
    try:
        for cid in services:
            docker("pause", cid)
            paused.append(cid)
        run = subprocess.run(
            [
                "pwsh.exe",
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                "& ./scripts/main-closure-storage.ps1 -Action Snapshot -SnapshotId "
                + backup
                + " -ConfirmWritersQuiesced | ConvertTo-Json -Compress -Depth 4",
            ],
            cwd=ROOT,
            capture_output=True,
            timeout=45,
            check=False,
        )
        require(
            run.returncode == 0 and run.stdout.strip(),
            "Snapshot failed; inspect protected diagnostics",
        )
        info = json.loads(run.stdout.decode("utf-8-sig"))
        require(
            info["action"] == "Snapshot" and info["bytes"] > 0, "Invalid backup receipt"
        )
        log("snapshot", backup=backup, sha256=info["sha256"], size=info["bytes"])
        return backup, info["sha256"]
    finally:
        failures = []
        for cid in reversed(paused):
            try:
                docker("unpause", cid)
            except (RuntimeError, OSError, subprocess.SubprocessError):
                failures.append(cid)
        require(not failures, "Unable to resume services: " + str(failures))


def release_ready(*, application_only=False):
    proof = read(AUDIT / "rehearsal.json")
    require(
        proof["candidate"] == APP and proof["volume"] == NEW and proof["old"] == OLD,
        "Wrong rehearsal",
    )
    # Application approval can never authorize a database volume switch.
    scope = "refresh2" if application_only else "cutover"
    gate = read(AUDIT / (scope + "-verdict.json"))
    candidate = AUDIT / (scope + "-candidate.json")
    manifest = read(candidate)
    require(
        gate["verdict"] == "accept"
        and gate["candidate_sha256"] == digest(candidate)
        and manifest["release"] == APP,
        "Not reviewed for local cutover",
    )
    ledger = read(ROOT / ".kimmizo/runtime/tasks" / gate["task_id"] / "current.json")
    attempt = ledger["assurance"]["review_attempts"][-1]
    require(
        ledger["execution"]["state"] == "complete"
        and attempt["outcome"] == "accept"
        and attempt["attempt_id"] == gate["attempt_id"]
        and attempt["candidate_sha256"] == digest(candidate),
        "Mismatched protected review",
    )
    for path, h in manifest["files"].items():
        require(digest(ROOT / path) == h, "Cutover file drift: " + path)
    require(
        inspect(TEMP, ".State.Running") == "false" and mount(TEMP) == NEW,
        "Rehearsal is not stopped",
    )
    require(
        docker(
            "volume",
            "inspect",
            NEW,
            "--format",
            '{{index .Labels "socialone.release"}}',
        )
        == APP,
        "Unrecognized volume",
    )
    verify_queue()
    return proof


def wait_http(new):
    for _ in range(20):
        try:
            with urllib.request.urlopen(
                "http://127.0.0.1:8000/api/v1/ready", timeout=4
            ) as res:
                health = json.load(res)
            require(
                health.get("application") == "SocialOne"
                and health.get("fixtures") is False
                and health.get("status") == "ok"
                and health.get("database") == "postgresql",
                "Readiness mismatch",
            )
            break
        except OSError:
            time.sleep(1)
    else:
        raise RuntimeError("Main not ready")
    target = images(new)["nginx"]["payload"]
    with urllib.request.urlopen("http://127.0.0.1:8000/", timeout=15) as res:
        content = res.read().decode("utf8")
        require(
            res.status == 200
            and "__PUBLIC_DATA__" in content
            and "noindex" in res.headers.get("X-Robots-Tag", ""),
            "SSR or noindex failed",
        )
    paths = set(re.findall(r'(?:href|src)="(/v4/assets/[\w.-]+\.(?:js|css))"', content))
    require(
        any(p.endswith(".js") for p in paths)
        and any(p.endswith(".css") for p in paths),
        "Missing critical assets",
    )
    for path in paths:
        with urllib.request.urlopen("http://127.0.0.1:8000" + path, timeout=8) as res:
            require(
                hashlib.sha256(res.read()).hexdigest()
                == target.get("dist/" + path[4:]),
                "Wrong asset " + path,
            )
    return len(paths)


def start_services(new, *services):
    compose(
        new,
        "up",
        "--pull",
        "never",
        "--no-build",
        "--no-deps",
        "--force-recreate",
        "-d",
        "--wait",
        "--wait-timeout",
        "100",
        *services,
        include_auth_mount="backend" in services,
    )


def internal_probe(new):
    for name in ("backend", "renderer"):
        cid = "socialone-v4-" + name + "-1"
        require(
            inspect(cid, ".Image") == images(new)[name]["image"],
            "Wrong service before exposure",
        )
    check = """require('node:http').get({hostname:'127.0.0.1',port:3000,path:'/v4/th/games',
    headers:{Host:'127.0.0.1:8000'}},res=>{let text='';res.on('data',chunk=>text+=chunk);
    res.on('end',()=>{if(res.statusCode!==200||!text.includes('__PUBLIC_DATA__'))process.exit(1)})})
    .on('error',()=>process.exit(1))"""
    docker("exec", "socialone-v4-renderer-1", "node", "-e", check)


def select_storage(new, proof):
    start_services(new, "postgres")
    require(
        mount(PG) == (NEW if new else OLD) and inspect(PG, ".Image") == PG_IMAGE,
        "Wrong PostgreSQL volume or image",
    )
    expected = proof["staged" if new else "source"]
    require(
        state(PG, TARGET if new else START) == proof["after" if new else "original"],
        "Unexpected financial state",
    )
    require(fingerprint(PG) == expected, "Restored database contents changed")
    start_services(new, "backend", "renderer")
    internal_probe(new)
    require(fingerprint(PG) == expected, "Internal validation changed database")


def switch(new):
    auth_rate_limit_overlay()
    proof = release_ready()
    if new:
        verify_services(False)
    else:
        # Recovery must also work when a partial start leaves the new listener down.
        require(
            mount(PG) == NEW and state(PG, TARGET) == proof["after"],
            "Wrong recovery source",
        )
    require(
        fingerprint(PG) == proof["source" if new else "staged"],
        "New writes: retain active data and re-stage",
    )
    t = time.monotonic()
    original = not new
    stopped = False
    changed = False
    opened = False
    try:
        stopped = True
        compose(
            original, "stop", "-t", "75", "nginx", "scheduler", "renderer", "backend"
        )
        compose(original, "stop", "-t", "75", "worker")
        verify_queue()
        require(
            sql(
                PG,
                "SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND backend_type='client backend'",
            )
            == "0",
            "Active clients",
        )
        require(
            fingerprint(PG) == proof["source" if new else "staged"],
            "New writes detected at boundary",
        )
        changed = True
        select_storage(new, proof)
        if new:
            # Exercise the old app against untouched 0021 while the public listener is still stopped.
            start = time.monotonic()
            compose(True, "stop", "renderer", "backend")
            select_storage(False, proof)
            log(
                "rollback_drill",
                seconds=round(time.monotonic() - start, 2),
                revision=START,
                original_data_verified=True,
            )
            compose(False, "stop", "renderer", "backend")
            select_storage(True, proof)
        log("preopen", state=state(PG, TARGET if new else START))
        # Keep Beat off until the listener is ready. After opening, never auto-revert.
        start_services(new, "worker")
        verify_queue()
        opened = True
        start_services(new, "nginx")
        wait_http(new)
        start_services(new, "scheduler")
        log(
            "activated",
            new=new,
            seconds=round(time.monotonic() - t, 2),
            assets=wait_http(new),
            state=verify_services(new),
        )
    except Exception:
        if stopped and not opened:
            if changed:
                compose(new, "stop", "-t", "75", "worker", "renderer", "backend")
                verify_queue()
                if mount(PG) == (NEW if new else OLD):
                    require(
                        fingerprint(PG) == proof["staged" if new else "source"],
                        "Unexpected writes; preserve active storage",
                    )
                select_storage(original, proof)
            start_services(original, *SERVICES)
            log(
                "original_resumed",
                state=verify_services(original),
                assets=wait_http(original),
            )
        elif opened:
            # No automatic database reversal once writes are possible.
            log("inspect_before_recovery", volume=mount(PG))
        raise


def use_application(updated):
    global use_refresh
    use_refresh = updated


def verify_refresh():
    # Same database and role contract. Only the application containers may be replaced.
    release_ready(application_only=True)
    old = read(RC / "backend-image.json")["source"]
    target = read(REFRESH / "backend-image.json")["source"]

    def migrations(source):
        return {
            k: v
            for k, v in source.items()
            if k.startswith(("backend/migrations/", "database/scripts/"))
            or k == "backend/alembic.ini"
        }

    require(
        migrations(old) and migrations(old) == migrations(target),
        "Application update requires a separate schema review",
    )
    reviewed = read(AUDIT / "refresh2-candidate.json")
    before = use_refresh
    try:
        for updated in [False, True]:
            use_application(updated)
            compose(True, "config", "--quiet")
            for name, info in images(True).items():
                require(
                    docker("image", "inspect", info["tag"], "--format", "{{.Id}}")
                    == info["image"],
                    "Changed application tag",
                )
                if updated:
                    require(
                        reviewed["images"][name] == info["image"],
                        "Application identity changed",
                    )
    finally:
        use_application(before)


def refresh(updated):
    auth_rate_limit_overlay()
    verify_refresh()
    original = use_refresh
    pending = CURRENT.with_suffix(".pending")
    review = digest(AUDIT / "refresh2-candidate.json")
    if pending.exists():
        require(
            not updated and pending.read_text("ascii") == review,
            "Interrupted update: use reviewed app recovery",
        )
    else:
        require(original != updated, "Application is already selected")
    if updated:
        verify_services(True)
    require(
        mount(PG) == NEW and state(PG, TARGET)["differences"] == 0, "Wrong Main storage"
    )
    before = None

    def activate(which):
        use_application(which)
        start_services(True, "backend", "renderer")
        internal_probe(True)
        if before is not None:
            require(
                fingerprint(PG) == before,
                "Unexpected writes during application refresh",
            )
        start_services(True, "worker", "nginx")
        assets = wait_http(True)
        start_services(True, "scheduler")
        return assets, verify_services(True)

    if not pending.exists():
        temporary = pending.with_suffix(".preparing")
        temporary.write_text(review, encoding="ascii")
        temporary.replace(pending)
    try:
        compose(True, "stop", "-t", "12", "nginx", "scheduler", "renderer")
        compose(True, "stop", "-t", "75", "backend", "worker")
        verify_queue()
        before = fingerprint(PG)
        assets, actual = activate(updated)
        # Only publish the selected application after health and exact asset verification.
        if updated:
            staged = CURRENT.with_suffix(".tmp")
            staged.write_text(
                json.dumps(
                    {
                        "review": digest(AUDIT / "refresh2-candidate.json"),
                        "images": read(AUDIT / "refresh2-candidate.json")["images"],
                    }
                ),
                encoding="utf8",
            )
            staged.replace(CURRENT)
        elif CURRENT.exists():
            CURRENT.replace(AUDIT / ("retired-" + str(time.time_ns()) + ".json"))
    except Exception:
        # The application-only rollback keeps all current data, even after new writes.
        compose(True, "stop", "-t", "75", *SERVICES)
        require(mount(PG) == NEW, "Unexpected storage during app rollback")
        before = None
        assets, actual = activate(original)
        pending.replace(CURRENT.with_suffix(".rolled-back"))
        log("app_rollback", updated=original, state=actual, assets=assets)
        raise
    pending.replace(CURRENT.with_suffix(".confirmed"))
    log("app_refresh", updated=updated, state=actual, assets=assets)


def main(action):
    import msvcrt

    AUDIT.mkdir(exist_ok=True)
    with (AUDIT / "owner.lock").open("a+b") as lock:
        lock.seek(0)
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        use_application(CURRENT.exists())
        engine(recovery=action in ("RecoverIntegration", "RevertRefreshIntegration"))
        if action in ("RefreshIntegration", "RevertRefreshIntegration"):
            refresh(action == "RefreshIntegration")
            return
        if action == "ReviewIntegration":
            verify_queue()
            log(
                "review",
                live=verify_services(mount(PG) == NEW),
                fingerprint=fingerprint(PG),
            )
        elif action == "RehearseIntegration":
            verify_services(False)
            require(
                NEW not in docker("volume", "ls", "-q").splitlines(),
                "Prepared volume already exists",
            )
            prepare(*quiesced_snapshot())
        elif action in ("ActivateIntegration", "RecoverIntegration"):
            switch(action == "ActivateIntegration")
        else:
            raise RuntimeError("Unknown integration action")


if __name__ == "__main__":
    main(sys.argv[1])
