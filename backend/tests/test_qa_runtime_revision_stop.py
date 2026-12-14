"""Keep normal QA Health pinned to head while allowing safe old-instance Stop."""

import json
from types import SimpleNamespace

import pytest
from scripts import qa_runtime


@pytest.mark.parametrize(
    ("revision", "allow_previous", "accepted"),
    [
        ("0031_social_catalog_metadata", False, True),
        ("0030_notif_support_pref", False, False),
        ("0030_notif_support_pref", True, True),
        ("0029_security_audit", True, False),
    ],
)
def test_launcher_revision_policy_is_strict_except_for_scoped_stop(
    tmp_path, monkeypatch, revision, allow_previous, accepted
):
    owner = {"instance": "a" * 32, "pid": 321}
    monkeypatch.setattr(qa_runtime, "STATE", tmp_path / "runtime.json")
    qa_runtime.STATE.write_text(json.dumps(owner), encoding="utf-8")
    identity = {
        "database": qa_runtime.DB,
        "role": qa_runtime.ROLE,
        "schema": "public",
        "revision": revision,
        "host": qa_runtime.HOST,
        "port": 55433,
        "fixtures": True,
        "provider_enabled": False,
        "payment_enabled": False,
        **owner,
        "http_port": qa_runtime.HTTP_PORT,
    }
    ready = {
        "application": "SocialOne",
        "status": "ok",
        "database": "postgresql",
        "fixtures": True,
        "mode": "mock",
    }

    def response(payload):
        return SimpleNamespace(
            status_code=200,
            headers={"X-SocialOne-Fixtures": "1"},
            json=lambda: payload,
        )

    responses = iter((response(identity), response(ready)))
    monkeypatch.setattr(qa_runtime.httpx, "get", lambda *args, **kwargs: next(responses))

    if accepted:
        proof = qa_runtime.verify_launcher(allow_previous_revision=allow_previous)
        assert proof["revision"] == revision
    else:
        with pytest.raises(RuntimeError, match="qa_launcher_not_verified"):
            qa_runtime.verify_launcher(allow_previous_revision=allow_previous)
