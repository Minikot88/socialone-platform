"""Build immutable local V4 candidates using the verified rollback runtimes, never the rollback code."""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
BASE = {
    "backend": "179d2e2175121f494420161a4418065ba391c65f68f569f93b3a89f2eb790494",
    "renderer": "ae9b0c25186612f1f8901a1417f61e5a76504dc009f18f7270032e2e4bafc33f",
    "nginx": "098bb8bed59e24f43bcb34f4fa2043c91b9555a65ae83619d3124bdc2caee728",
}
LOCK = {
    "backend/uv.lock": "482e43b3c6f922aa96a9fb9c1c5949d4b5eeee1493103cd336612cd5c8981b11",
    "backend/pyproject.toml": "05baa75011c4afb46d86b4df2cb0c6c4c858cb89a1338686420bc44d5192b4aa",
    "frontend/package.json": "67c01c06eea3b182cce97c5933ee75a51ccc821e2633fb6f032c43088a1be0c8",
}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def docker(*args):
    return subprocess.check_output(["docker", *args], text=True).strip()


def check_base(service):
    tag = f"socialone-v4-test-{service}:0.4.0"
    if docker("image", "inspect", tag, "--format", "{{.Id}}") != "sha256:" + BASE[service]:
        raise SystemExit(f"Runtime dependency mismatch: {service}. Rebuild pinned dependencies first.")
    return tag


def build(service, folder, commands):
    base = check_base(service)
    tag = f"socialone-v4-{service}:candidate-{uuid4().hex}"
    payload = {p.relative_to(folder).as_posix(): sha(p) for p in folder.rglob("*") if p.is_file()}
    (folder / "Dockerfile").write_text(f"FROM {base}\n{commands}\n", encoding="utf-8")
    subprocess.run(["docker", "build", "--pull=false", "-t", tag, str(folder)], check=True)
    return {"tag": tag, "base": BASE[service], "image": docker("image", "inspect", tag, "--format", "{{.Id}}"),
            "payload": payload}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("part", choices=("backend", "web"))
    parser.add_argument("--candidate", required=True, help="New local evidence directory name. Does not update active tags.")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z][a-z0-9-]{2,59}", args.candidate):
        parser.error("Invalid candidate name")
    if os.getenv("DOCKER_HOST") or docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}") not in {
        "npipe:////./pipe/dockerDesktopLinuxEngine", "npipe:////./pipe/docker_engine"
    }:
        raise SystemExit("Local Docker Desktop required")
    if any(sha(ROOT / path) != h for path, h in LOCK.items()):
        raise SystemExit("Dependency lock changed. Use the full pinned image build.")
    parent = ROOT / "reports/private"
    evidence = parent / args.candidate
    if evidence.resolve() != evidence or (evidence / (args.part + "-image.json")).exists():
        raise SystemExit("Use a fresh candidate. Do not overwrite a previous review.")
    evidence.mkdir(parents=True, exist_ok=True)
    fe = ROOT / "frontend"
    source = {}

    def copy(name, staging, target=None):
        src = ROOT / name
        if not src.resolve().is_relative_to(ROOT) or src.is_symlink():
            raise SystemExit("Invalid build input")
        dest = staging / (target or name)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
        source[Path(name).as_posix()] = sha(dest)

    def tree(name, staging, suffixes):
        for src in sorted((ROOT / name).rglob("*")):
            if src.is_file() and src.suffix in suffixes and "__pycache__" not in src.parts:
                copy(src.relative_to(ROOT), staging)

    result = {"source": source}
    temp = fe / ".local-tools"
    temp.mkdir(exist_ok=True)
    if temp.resolve().parent != fe:
        raise SystemExit("Invalid temporary directory")
    def freeze():
        # Keep exactly the allowlisted source bytes used for this local review.
        name = args.part + "-source.zip"
        with zipfile.ZipFile(evidence / name, "w", zipfile.ZIP_DEFLATED) as archive:
            for path, expected in source.items():
                data = (ROOT / path).read_bytes()
                if hashlib.sha256(data).hexdigest() != expected:
                    raise SystemExit("A source changed during input collection")
                archive.writestr(path, data)

    with tempfile.TemporaryDirectory(dir=temp, prefix="local8000-") as scratch:
        folder = Path(scratch)
        if args.part == "backend":
            for name in ("backend/app", "backend/migrations", "database/scripts"):
                tree(name, folder, {".py", ".sql", ".mako", ".json"})
            for filename in ["backend/alembic.ini", "server.py", "socialone.py", "term24.py", "game_topup.py",
                             "access.py", "provider_sync.py", "provider_payload.py", "frontend/src/business-pages.json"]:
                copy(filename, folder)
            freeze()
            result["backend"] = build("backend", folder, "COPY . /workspace/\nUSER socialone")
        else:
            root = folder / "frontend"
            tree("frontend/src", folder, {".ts", ".js", ".css", ".json", ".vue", ".webp", ".jpg", ".png", ".svg"})
            for name in ("index.html", "vite.config.ts", "package.json", "tsconfig.json", "ssr-server.mjs"):
                copy("frontend/" + name, folder)
            public_assets = (
                "manifest.webmanifest", "sw.js", "offline.html", "icons/icon-192.png",
                "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png",
            )
            for name in public_assets:
                copy(f"frontend/public/{name}", folder)
            fonts = Path("node_modules/@fontsource/noto-sans-thai")
            shutil.copytree(fe / fonts, root / fonts)
            for entry, options in [("vue-tsc/bin/vue-tsc.js", ["--noEmit"]), ("vite/bin/vite.js", ["build"]),
                                   ("vite/bin/vite.js", ["build", "--ssr", "src/entry-server.ts", "--outDir", "dist-server"])]:
                subprocess.run(["node", str(fe / "node_modules" / entry), *options], cwd=root, check=True)
            if "node_modules" in (root / "dist/index.html").read_text(encoding="utf8"):
                raise SystemExit("Unresolved asset")
            missing_assets = [name for name in public_assets if not (root / "dist" / name).is_file()]
            if missing_assets:
                raise SystemExit("Missing PWA build output: " + ", ".join(missing_assets))
            renderer, proxy = folder / "renderer", folder / "nginx"
            for name in ("dist", "dist-server", "src/locales"):
                shutil.copytree(root / name, renderer / name)
            shutil.copyfile(root / "ssr-server.mjs", renderer / "ssr-server.mjs")
            shutil.copytree(root / "dist", proxy / "dist")
            shutil.copytree(root / "dist", evidence / "served-client")
            for name in ("default.conf", "nginx.conf"):
                copy("infrastructure/nginx/" + name, proxy, name)
            freeze()
            result["renderer"] = build("renderer", renderer, "COPY . /frontend/\nUSER node")
            result["nginx"] = build("nginx", proxy, "COPY default.conf /etc/nginx/conf.d/default.conf\n"
                                    "COPY nginx.conf /etc/nginx/nginx.conf\nCOPY dist /usr/share/nginx/html/v4\nUSER nginx")
    changed = [name for name, h in source.items() if not (ROOT / name).is_file() or sha(ROOT / name) != h]
    if changed:
        raise SystemExit("Source changed while building: " + ", ".join(changed))
    # Promotion is a separate reviewed action. Never replace a running service tag.
    (evidence / (args.part + "-image.json")).write_text(json.dumps(result, indent=2, sort_keys=True), encoding="utf8")


if __name__ == "__main__":
    main()
