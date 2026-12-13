"""Exercise Main frontend release evidence using a synthetic workspace only."""

import hashlib
import json
import os
import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parents[1] / "main_frontend_release.ps1"
PWSH = shutil.which("pwsh")
pytestmark = pytest.mark.skipif(not PWSH, reason="PowerShell 7 is required")

ATTEMPT = "12121212-1212-1212-1212-121212121212"
TASK = "11111111-1111-1111-1111-111111111111"
AUDIT = "reports/private/integration-1212"
BASELINE = "reports/private/integration-1212-final"
RELEASE = "reports/private/frontend-review/frontend-release.json"
CANDIDATE = "reports/private/frontend-review/candidate.json"
VERDICT = "reports/private/frontend-review/a24-verdict.json"
BUILD = "reports/private/frontend-review/build-artifact-manifest.json"
WEB = "reports/private/frontend-image/web-image.json"
DIST = "frontend/dist-test"
SOURCE = "frontend/src/LanguageSwitcher.vue"
LEDGER = f".kimmizo/runtime/tasks/{TASK}/current.json"


def digest(value):
    return hashlib.sha256(value).hexdigest()


def write(root, path, data):
    target = root / path
    target.parent.mkdir(parents=True, exist_ok=True)
    raw = data if isinstance(data, bytes) else json.dumps(data, ensure_ascii=False).encode()
    target.write_bytes(raw)
    return digest(raw)


def image(service, token, payload):
    return {
        "tag": f"socialone-v4-{service}:candidate-{token * 32}",
        "image": f"sha256:{token * 64}",
        "base": "f" * 64,
        "payload": payload,
    }


@pytest.fixture
def release_fixture(tmp_path):
    script = tmp_path / "scripts" / SCRIPT.name
    script.parent.mkdir()
    shutil.copyfile(SCRIPT, script)

    source_hash = write(tmp_path, SOURCE, "ภาษาไทย".encode())
    payload = {
        "dist/index.html": write(tmp_path, f"{DIST}/index.html", b"<main></main>"),
        "dist/assets/app.js": write(tmp_path, f"{DIST}/assets/app.js", b"export {};"),
        "dist/assets/app.css": write(tmp_path, f"{DIST}/assets/app.css", b"main {}"),
    }
    build_hash = write(tmp_path, BUILD, {
        "build_id": "test-frontend",
        "artifact_count": len(payload),
        "files": {f"{DIST}/{name.removeprefix('dist/')}": h for name, h in payload.items()},
    })
    candidate = {
        "candidate_id": "test-frontend",
        "schema_version": 1,
        "status": "frozen_scoped_candidate",
        "scope": "ภาษาไทย",
        "source_files": {SOURCE: source_hash},
        "evidence_files": {BUILD: build_hash},
        "build_artifact_manifest_sha256": build_hash,
        "build_artifact_count": len(payload),
        "limitations": ["Browser", {"nested": [True, 7, None]}],
    }
    sha = digest(json.dumps(candidate, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode())
    write(tmp_path, CANDIDATE, dict(candidate, candidate_sha256=sha))
    write(tmp_path, VERDICT, {
        "candidate_id": candidate["candidate_id"], "task_id": TASK, "attempt_id": ATTEMPT,
        "candidate_sha256": sha, "review_basis_sha256": "a" * 64,
        "policy_version": "protected-review/1.1.0", "verdict": "accept",
    })
    write(tmp_path, LEDGER, {
        "identity": {"task_id": TASK}, "execution": {"state": "complete"},
        "assignments": {"backend": "socialone_24_acceptance scoped review"},
        "evidence": {"parent": [CANDIDATE]},
        "assurance": {"review_attempts": [{
            "attempt_id": ATTEMPT, "candidate_sha256": sha, "basis_sha256": "a" * 64,
            "policy_version": "protected-review/1.1.0", "state": "closed",
            "reservation_state": "closed", "outcome": "accept", "evidence": [VERDICT],
        }]},
    })
    web_hash = write(tmp_path, WEB, {
        "source": {SOURCE: source_hash},
        "renderer": image("renderer", "1", dict(payload, **{
            "dist-server/entry-server.js": "b" * 64, "ssr-server.mjs": "c" * 64,
        })),
        "nginx": image("nginx", "2", dict(payload, **{
            "default.conf": "d" * 64, "nginx.conf": "e" * 64,
        })),
    })

    prior = {service: image(service, token, {}) for service, token in (
        ("backend", "3"), ("renderer", "4"), ("nginx", "5"),
    )}
    prior_files = {}
    for path, data in {
        "compose.refresh-local.yaml": b"services: {}\n",
        f"{BASELINE}/backend-image.json": {"backend": prior["backend"]},
        f"{BASELINE}/web-image.json": {k: prior[k] for k in ("renderer", "nginx")},
        f"{AUDIT}/rehearsal.json": {
            "candidate": "9" * 64, "volume": "socialone-v4_main-0025-68f2c068",
            "after": {"revision": "0025_affiliate_interests"},
        },
    }.items():
        prior_files[path] = write(tmp_path, path, data)
    images = {service: record["image"] for service, record in prior.items()}
    prior_sha = write(tmp_path, f"{AUDIT}/refresh2-candidate.json", {
        "release": "9" * 64, "files": prior_files, "images": images,
    })
    write(tmp_path, f"{AUDIT}/refresh2-verdict.json", {"candidate_sha256": prior_sha, "verdict": "accept"})
    selector_sha = write(tmp_path, f"{AUDIT}/current-app.json", {"review": prior_sha, "images": images})
    release = {
        "schema_version": 1, "scope": "main-frontend-only", "candidate_sha256": sha,
        "attempt_id": ATTEMPT, "candidate_path": CANDIDATE, "verdict_path": VERDICT,
        "dist_root": DIST, "web_image_manifest_path": WEB, "web_image_manifest_sha256": web_hash,
        "current_selector_sha256": selector_sha,
    }
    write(tmp_path, RELEASE, release)
    return tmp_path, script, release


def run(release_fixture, *, action="ValidateEvidence", manifest_path=RELEASE, manifest_sha=None):
    root, script, release = release_fixture
    args = [PWSH, "-NoLogo", "-NoProfile", "-NonInteractive", "-File", str(script)]
    if action:
        args += ["-Action", action, "-ManifestPath", manifest_path,
                 "-ManifestSha256", manifest_sha or digest((root / RELEASE).read_bytes()),
                 "-CandidateSha256", release["candidate_sha256"], "-AttemptId", ATTEMPT]
    return subprocess.run(args, cwd=root, capture_output=True, text=True, timeout=15, check=False)


def test_exact_evidence_reports_expected_preimage_and_keeps_deployment_blocked(release_fixture):
    result = run(release_fixture)
    assert result.returncode == 0, result.stderr
    evidence = json.loads(result.stdout)
    assert evidence["expected_main"]["revision"] == "0025_affiliate_interests"
    assert evidence["expected_preimage"]["backend"]["image"] == "sha256:" + "3" * 64
    assert evidence["expected_preimage"]["renderer"]["image"] == "sha256:" + "4" * 64
    assert evidence["target"]["renderer"]["image"] == "sha256:" + "1" * 64
    assert evidence["client_artifacts"] == 3
    assert evidence["runtime_verification"] == "not_run"
    assert evidence["deployment"] == "blocked_pending_guarded_selector_and_runtime_verification"


def test_no_default_operation_and_no_deploy_action(release_fixture):
    default = run(release_fixture, action=None)
    assert default.returncode == 0 and not default.stdout
    assert run(release_fixture, action="Deploy").returncode != 0


def test_manifest_bytes_must_match_the_requested_digest(release_fixture):
    result = run(release_fixture, manifest_sha="0" * 64)
    assert result.returncode != 0 and "Release evidence digest mismatch" in result.stderr


@pytest.mark.parametrize(("path", "field", "value", "error"), [
    (CANDIDATE, "scope", "unreviewed", "Candidate content does not match"),
    (VERDICT, "verdict", "fix-first", "Exact A24 ACCEPT is required"),
    (VERDICT, "attempt_id", TASK, "Exact A24 ACCEPT is required"),
    (LEDGER, "execution", {"state": "in_progress"}, "Canonical A24 review does not match"),
    (f"{AUDIT}/current-app.json", "review", "0" * 64, "Release evidence digest mismatch"),
])
def test_drift_or_incomplete_review_refuses_release(release_fixture, path, field, value, error):
    root, _, _ = release_fixture
    data = json.loads((root / path).read_bytes())
    data[field] = value
    write(root, path, data)
    result = run(release_fixture)
    assert result.returncode != 0 and error in result.stderr


@pytest.mark.parametrize("change", ["asset", "extra-asset", "tag", "source", "missing-ssr"])
def test_build_and_target_identity_are_bound(release_fixture, change):
    root, _, release = release_fixture
    manifest = json.loads((root / WEB).read_bytes())
    if change == "asset":
        manifest["nginx"]["payload"]["dist/assets/app.css"] = "0" * 64
    elif change == "extra-asset":
        manifest["nginx"]["payload"]["dist/assets/extra.js"] = "0" * 64
    elif change == "tag":
        manifest["nginx"]["tag"] = "socialone-v4-nginx:candidate-" + "5" * 32
    elif change == "source":
        manifest["source"][SOURCE] = "0" * 64
    else:
        del manifest["renderer"]["payload"]["dist-server/entry-server.js"]
    updated = dict(release, web_image_manifest_sha256=write(root, WEB, manifest))
    write(root, RELEASE, updated)
    result = run(release_fixture)
    assert result.returncode != 0 and not result.stdout


def test_asset_bytes_and_pending_state_are_checked(release_fixture):
    root, _, _ = release_fixture
    write(root, f"{DIST}/assets/app.js", b"different")
    result = run(release_fixture)
    assert result.returncode != 0 and "Release evidence digest mismatch" in result.stderr
    write(root, f"{DIST}/assets/app.js", b"export {};")
    write(root, f"{AUDIT}/current-app.pending", b"interrupted")
    result = run(release_fixture)
    assert result.returncode != 0 and "an update is pending" in result.stderr


def test_ambiguous_json_and_path_aliases_are_rejected(release_fixture):
    root, _, release = release_fixture
    manifest = json.dumps(release).encode()
    write(root, RELEASE, b'{"schema_version":1,' + manifest[1:])
    result = run(release_fixture)
    assert result.returncode != 0 and "ambiguous key" in result.stderr
    write(root, RELEASE, release)
    traversal = RELEASE.replace("frontend-review/", "frontend-review/../frontend-review/")
    result = run(release_fixture, manifest_path=traversal)
    assert result.returncode != 0 and "Invalid repository-relative release path" in result.stderr


def test_reparse_path_rejected(release_fixture):
    root, _, release = release_fixture
    alias = root / "reports/private/frontend-alias"
    target = root / "reports/private/frontend-image"
    if os.name == "nt":
        env = dict(os.environ, RELEASE_TEST_ALIAS=str(alias), RELEASE_TEST_TARGET=str(target))
        junction = subprocess.run(
            [PWSH, "-NoProfile", "-NonInteractive", "-Command",
             "New-Item -ItemType Junction -Path $env:RELEASE_TEST_ALIAS -Target $env:RELEASE_TEST_TARGET"],
            env=env, cwd=root, capture_output=True, timeout=15, check=False,
        )
        if junction.returncode:
            pytest.skip("This host disallows creating a test junction")
    else:
        alias.symlink_to(target, target_is_directory=True)
    write(root, RELEASE, dict(release, web_image_manifest_path="reports/private/frontend-alias/web-image.json"))
    result = run(release_fixture)
    assert result.returncode != 0 and "reparse point" in result.stderr
