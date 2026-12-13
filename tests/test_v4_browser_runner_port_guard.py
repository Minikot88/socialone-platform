import os
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_browser_runner_rejects_alternate_port_before_runtime_start():
    safe_env = {
        key: os.environ[key]
        for key in ("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP")
        if key in os.environ
    }
    safe_env["PYTHONPATH"] = os.pathsep.join((str(ROOT / "backend"), str(ROOT)))
    result = subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts" / "test-v4-browser-local.py"),
            "v4_commerce",
            "--port",
            "18017",
        ],
        cwd=ROOT,
        env=safe_env,
        capture_output=True,
        text=True,
        timeout=20,
        check=False,
    )

    assert result.returncode == 2
    assert "invalid choice" in result.stderr
    assert "18015" in result.stderr
