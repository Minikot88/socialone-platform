"""Verify the frozen web-candidate package without running Node or Docker."""

import hashlib
import json
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZipFile

from scripts import build_main_local

PWA_ASSETS = (
    "manifest.webmanifest", "sw.js", "offline.html", "icons/icon-192.png",
    "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png",
)


class WebCandidatePwaTests(TestCase):
    def setUp(self):
        workspace = self.enterContext(TemporaryDirectory())
        self.root = Path(workspace).resolve()
        self.public = self.root / "frontend/public"
        self.evidence = self.root / "reports/private/pwa-test"
        for name in PWA_ASSETS:
            self.write("frontend/public/" + name, name)
        for name in (
            "frontend/index.html", "frontend/vite.config.ts", "frontend/package.json",
            "frontend/tsconfig.json", "frontend/ssr-server.mjs",
            "frontend/src/locales/manifest.json",
            "frontend/node_modules/@fontsource/noto-sans-thai/index.css",
            "infrastructure/nginx/default.conf", "infrastructure/nginx/nginx.conf",
        ):
            self.write(name, "fixture")
        self.enterContext(patch.object(build_main_local, "ROOT", self.root))
        self.enterContext(patch.object(build_main_local, "LOCK", {}))
        self.enterContext(patch.dict(build_main_local.os.environ, DOCKER_HOST=""))
        self.enterContext(patch.object(
            build_main_local, "docker", return_value="npipe:////./pipe/docker_engine",
        ))
        self.enterContext(patch.object(
            sys, "argv", ["build_main_local.py", "web", "--candidate", "pwa-test"],
        ))
        self.node = self.enterContext(patch.object(
            build_main_local.subprocess, "run", side_effect=self.fake_node,
        ))
        self.image = self.enterContext(patch.object(
            build_main_local, "build", side_effect=self.fake_image,
        ))

    def write(self, name, content):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

    def fake_node(self, args, *, cwd, check):
        if args[2:] == ["build"]:
            shutil.copytree(cwd / "public", cwd / "dist", dirs_exist_ok=True)
            (cwd / "dist/index.html").write_text("<!doctype html>", encoding="utf-8")
        elif "--ssr" in args:
            (cwd / "dist-server").mkdir()

    @staticmethod
    def fake_image(service, folder, commands):
        return {
            "payload": {
                path.relative_to(folder).as_posix(): build_main_local.sha(path)
                for path in (folder / "dist").rglob("*") if path.is_file()
            },
        }

    def test_public_allowlist_is_packaged_and_frozen(self):
        for name in ("private.js", "icons/unused.png", "icons/nested/unused.png"):
            self.write("frontend/public/" + name, "not a PWA asset")

        build_main_local.main()

        result = json.loads((self.evidence / "web-image.json").read_text(encoding="utf-8"))
        expected_source = {"frontend/public/" + name for name in PWA_ASSETS}
        source = result["source"]
        self.assertEqual({name for name in source if name.startswith("frontend/public/")}, expected_source)
        with ZipFile(self.evidence / "web-source.zip") as frozen:
            self.assertEqual({name for name in frozen.namelist() if name.startswith("frontend/public/")}, expected_source)
            for name in PWA_ASSETS:
                with self.subTest(name=name):
                    data = (self.public / name).read_bytes()
                    digest = hashlib.sha256(data).hexdigest()
                    self.assertEqual(frozen.read("frontend/public/" + name), data)
                    self.assertEqual(source["frontend/public/" + name], digest)
                    self.assertEqual((self.evidence / "served-client" / name).read_bytes(), data)
                    for service in ("renderer", "nginx"):
                        self.assertEqual(result[service]["payload"]["dist/" + name], digest)

    def test_missing_output_blocks_images(self):
        def remove_worker(args, *, cwd, check):
            self.fake_node(args, cwd=cwd, check=check)
            if args[2:] == ["build"]:
                (cwd / "dist/sw.js").unlink()

        self.node.side_effect = remove_worker
        with self.assertRaisesRegex(SystemExit, "Missing PWA build output: sw.js"):
            build_main_local.main()
        self.image.assert_not_called()

    def test_public_source_drift_blocks_images(self):
        def change_worker(args, *, cwd, check):
            self.fake_node(args, cwd=cwd, check=check)
            if "--ssr" in args:
                self.write("frontend/public/sw.js", "source changed")

        self.node.side_effect = change_worker
        with self.assertRaisesRegex(SystemExit, "A source changed during input collection"):
            build_main_local.main()
        self.image.assert_not_called()
