import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_commerce_e2e_refuses_to_write_without_guarded_qa_environment():
    environment = {
        key: os.environ[key]
        for key in ("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP")
        if key in os.environ
    }
    environment["PYTHONPATH"] = os.pathsep.join((str(ROOT / "backend"), str(ROOT)))
    result = subprocess.run(
        [sys.executable, str(ROOT / "tests" / "e2e" / "v4_commerce.py"), "--run-id", "guard-check-01"],
        cwd=ROOT,
        env=environment,
        capture_output=True,
        text=True,
        timeout=20,
        check=False,
    )

    assert result.returncode == 1
    assert "guarded 18015 QA runner" in result.stderr
