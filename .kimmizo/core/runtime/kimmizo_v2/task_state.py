"""Atomic, project-local persistence for canonical Kimweaver v2 task state."""

from __future__ import annotations

import copy
import hashlib
import json
import os
import stat
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator, Mapping

from .contracts import (
    PROTECTED_REVIEW_POLICY,
    SCHEMA,
    _REVIEW_OUTCOMES,
    review_digest,
    transition_allowed,
    utc_now,
    validate_new_task,
    validate_task,
)


def _canonical_task_id(value: str) -> str:
    try:
        parsed = uuid.UUID(str(value))
    except (ValueError, AttributeError, TypeError) as error:
        raise ValueError(f"schema_invalid: task_id must be a UUID: {value!r}") from error
    if str(parsed) != str(value).casefold():
        raise ValueError(f"schema_invalid: task_id must be canonical: {value!r}")
    return str(parsed)


def _canonical_project_id(value: Any) -> str:
    try:
        parsed = uuid.UUID(str(value))
    except (ValueError, AttributeError, TypeError) as error:
        raise ValueError("schema_invalid: project manifest project_id must be a UUID") from error
    if str(parsed) != str(value).casefold():
        raise ValueError("schema_invalid: project manifest project_id must be canonical")
    return str(parsed)


def task_paths(target: str | Path, task_id: str) -> dict[str, Path]:
    canonical_id = _canonical_task_id(task_id)
    target_root = Path(target).expanduser().resolve()
    root = target_root / ".kimmizo" / "runtime" / "tasks" / canonical_id
    try:
        root.resolve().relative_to(target_root)
    except ValueError as error:
        raise ValueError("path_escape: task runtime root resolves outside the project") from error
    _assert_no_path_aliases(root, target_root)
    return {
        "project": target_root,
        "root": root,
        "current": root / "current.json",
        "history": root / "history.jsonl",
        "lock": root / ".state.lock",
    }


def _is_reparse_point(path: Path) -> bool:
    info = path.lstat()
    return bool(
        getattr(info, "st_file_attributes", 0)
        & getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0)
    )


def _assert_no_path_aliases(path: Path, project_root: Path) -> None:
    """Reject existing symlink/junction ancestors, including aliases that stay in-project."""
    canonical_project = project_root.resolve()
    try:
        relative = path.relative_to(canonical_project)
    except ValueError as error:
        raise ValueError("path_escape: task runtime path is outside the project") from error
    current = canonical_project
    for part in relative.parts:
        current = current / part
        if not current.exists() and not current.is_symlink():
            continue
        if current.is_symlink() or _is_reparse_point(current):
            raise ValueError(f"path_alias: task runtime path contains a symlink or junction: {current}")


def _assert_safe_leaf(path: Path, project_root: Path, *, allow_missing: bool = False) -> None:
    _assert_no_path_aliases(path.parent, project_root)
    if not path.exists() and not path.is_symlink():
        if allow_missing:
            return
        raise FileNotFoundError(f"Task state not found: {path}")
    if path.is_symlink():
        raise ValueError(f"unsafe_link: task state leaf is a symlink: {path}")
    try:
        path.resolve().relative_to(project_root.resolve())
    except ValueError as error:
        raise ValueError("path_escape: task state leaf resolves outside the project") from error
    info = path.lstat()
    reparse = _is_reparse_point(path)
    if reparse or info.st_nlink != 1 or not stat.S_ISREG(info.st_mode):
        raise ValueError(f"unsafe_link: task state leaf is not a singly-owned regular file: {path}")


def _expected_project_id(project_root: Path) -> str:
    """Resolve the task's project identity from local authority, never from task state."""
    manifest = project_root / ".kimmizo" / "manifest.json"
    if not manifest.exists() and not manifest.is_symlink():
        return str(uuid.uuid5(uuid.NAMESPACE_URL, f"kimmizo-v2:{project_root.resolve()}"))
    _assert_safe_leaf(manifest, project_root)
    try:
        raw = json.loads(manifest.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        raise ValueError("schema_invalid: project manifest cannot be read") from error
    if not isinstance(raw, Mapping):
        raise ValueError("schema_invalid: project manifest must be an object")
    return _canonical_project_id(raw.get("project_id"))


def _json_text(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n"


def _atomic_write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.parent / f".{path.name}.kimmizo-v2-{uuid.uuid4().hex}.tmp"
    try:
        with temporary.open("x", encoding="utf-8", newline="") as handle:
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


@contextmanager
def _exclusive_task_lock(root: Path, *, timeout_seconds: float = 15.0) -> Iterator[None]:
    root.mkdir(parents=True, exist_ok=True)
    lock = root / ".state.lock"
    deadline = time.monotonic() + timeout_seconds
    descriptor: int | None = None
    while descriptor is None:
        try:
            descriptor = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(descriptor, f"pid={os.getpid()} at={utc_now()}".encode("utf-8"))
        except FileExistsError:
            if time.monotonic() >= deadline:
                raise TimeoutError(f"Timed out waiting for v2 task lock: {lock}")
            time.sleep(0.05)
    try:
        yield
    finally:
        if descriptor is not None:
            os.close(descriptor)
        lock.unlink(missing_ok=True)


def _load_current(path: Path, project_root: Path, expected_task_id: str) -> dict[str, Any]:
    _assert_safe_leaf(path, project_root)
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        raise ValueError(f"schema_invalid: task state cannot be read: {path}") from error
    validated = validate_task(raw)
    if validated["identity"]["task_id"] != expected_task_id:
        raise ValueError(
            "identity_mismatch: persisted task identity does not match its task directory"
        )
    if validated["identity"]["project_id"] != _expected_project_id(project_root):
        raise ValueError(
            "project_identity_mismatch: persisted task does not belong to the target project"
        )
    return validated


def _history_line(*, event: str, task: Mapping[str, Any], previous_state: str | None = None) -> str:
    execution = task["execution"]
    record: dict[str, Any] = {
        "at": execution["updated_at"],
        "event": event,
        "revision": execution["revision"],
        "state": execution["state"],
    }
    if previous_state is not None:
        record["previous_state"] = previous_state
    assurance = task["assurance"]
    if "review_policy" in assurance:
        record["review_policy"] = assurance["review_policy"]
        if execution["state"] == "review_ready" or previous_state == "review_ready":
            record["review_attempt"] = assurance["review_attempts"][-1]
    return json.dumps(record, ensure_ascii=False, sort_keys=True) + "\n"


def _write_current_and_history(
    paths: Mapping[str, Path],
    *,
    current: Mapping[str, Any],
    history: str,
    old_current: str | None,
    old_history: str | None,
) -> None:
    """Publish two files under one lock and restore both on a write failure."""
    current_content = _json_text(current)
    try:
        _atomic_write_text(paths["history"], history)
        _atomic_write_text(paths["current"], current_content)
    except Exception:
        if old_history is None:
            paths["history"].unlink(missing_ok=True)
        else:
            _atomic_write_text(paths["history"], old_history)
        if old_current is None:
            paths["current"].unlink(missing_ok=True)
        else:
            _atomic_write_text(paths["current"], old_current)
        raise


def create_task(target: str | Path, task: Mapping[str, Any]) -> dict[str, Any]:
    """Persist a validated new task at the only v2 state location."""
    normalized = validate_new_task(task)
    paths = task_paths(target, normalized["identity"]["task_id"])
    if normalized["identity"]["project_id"] != _expected_project_id(paths["project"]):
        raise ValueError(
            "project_identity_mismatch: new task does not belong to the target project"
        )
    with _exclusive_task_lock(paths["root"]):
        if paths["current"].exists():
            raise FileExistsError(f"Task state already exists: {paths['current']}")
        _assert_safe_leaf(paths["current"], paths["project"], allow_missing=True)
        _assert_safe_leaf(paths["history"], paths["project"], allow_missing=True)
        _write_current_and_history(
            paths,
            current=normalized,
            history=_history_line(event="started", task=normalized),
            old_current=None,
            old_history=None,
        )
    return copy.deepcopy(normalized)


def read_task(target: str | Path, task_id: str) -> dict[str, Any]:
    paths = task_paths(target, task_id)
    canonical_id = _canonical_task_id(task_id)
    return _load_current(paths["current"], paths["project"], canonical_id)


def migrate_protected_review_1_1_state(
    target: str | Path,
    task_id: str,
    *,
    expected_revision: int,
) -> dict[str, Any]:
    """Reconcile the narrowly defined 1.1 review-history projection drift.

    Attempt records and all prior history lines are immutable. This operation only
    derives the legacy-prefix marker, attempt count, and review-evidence projection
    from closed attempt records, then appends a digest-bound migration event.
    """
    paths = task_paths(target, task_id)
    canonical_id = _canonical_task_id(task_id)
    with _exclusive_task_lock(paths["root"]):
        _assert_safe_leaf(paths["current"], paths["project"])
        _assert_safe_leaf(paths["history"], paths["project"])
        current_bytes = paths["current"].read_bytes()
        current_text = current_bytes.decode("utf-8")
        try:
            raw = json.loads(current_text)
        except (UnicodeError, json.JSONDecodeError) as error:
            raise ValueError("schema_invalid: current task JSON cannot be parsed") from error
        if not isinstance(raw, dict):
            raise ValueError("schema_invalid: current task must be an object")
        identity = raw.get("identity")
        if not isinstance(identity, dict) or identity.get("task_id") != canonical_id:
            raise ValueError("identity_mismatch: migration task ID does not match current state")
        if identity.get("project_id") != _expected_project_id(paths["project"]):
            raise ValueError("project_identity_mismatch: migration task belongs to another project")
        if set(raw) != {"schema", "task", "decision", "assurance", "assignments", "evidence_profile", "parent_proof", "identity", "execution", "evidence"}:
            raise ValueError("schema_conflict: migration refuses non-canonical task envelope")
        if raw.get("schema") != SCHEMA:
            raise ValueError("schema_invalid: migration requires canonical task v2")

        execution = raw.get("execution")
        assurance = raw.get("assurance")
        if not isinstance(execution, dict) or not isinstance(assurance, dict):
            raise ValueError("schema_invalid: migration requires execution and assurance objects")
        if expected_revision != execution.get("revision"):
            raise ValueError(
                f"revision_conflict: expected {expected_revision}, observed {execution.get('revision')}"
            )
        if assurance.get("level") != "protected" or assurance.get("review_policy") != PROTECTED_REVIEW_POLICY:
            raise ValueError("migration_scope_invalid: expected protected-review/1.1.0 task")
        if execution.get("state") == "review_ready" or assurance.get("active_review_attempt") is not None:
            raise ValueError("review_attempt_active: resolve the active reservation before migration")

        attempts = assurance.get("review_attempts")
        if not isinstance(attempts, list) or not attempts:
            raise ValueError("schema_invalid: migration requires existing review attempts")
        policy_fields = {"call_number", "policy_version", "reservation_state"}
        allowed_attempt_fields = {
            "attempt_id", "state", "outcome", "evidence", "candidate_sha256", "basis_sha256", "basis",
            *policy_fields,
        }
        legacy_count = 0
        current_policy_started = False
        all_evidence: list[str] = []
        current_accepts = 0
        for index, attempt in enumerate(attempts):
            if not isinstance(attempt, dict) or set(attempt) - allowed_attempt_fields:
                raise ValueError("schema_conflict: review attempt has unsupported fields")
            present = policy_fields & attempt.keys()
            if present and present != policy_fields:
                raise ValueError("partial current-policy metadata: refusal to infer missing values")
            if not present:
                if current_policy_started:
                    raise ValueError("noncontiguous legacy review prefix: refusal to reorder history")
                legacy_count += 1
            else:
                current_policy_started = True
                if attempt.get("call_number") != index + 1:
                    raise ValueError("review_call_conflict: call number does not match attempt order")
                if attempt.get("policy_version") != PROTECTED_REVIEW_POLICY:
                    raise ValueError("review_policy_conflict: attempt policy differs from task policy")
                if attempt.get("reservation_state") != attempt.get("state"):
                    raise ValueError("reservation_state_conflict: metadata differs from attempt state")
            evidence = attempt.get("evidence")
            if (
                attempt.get("state") != "closed"
                or attempt.get("outcome") not in _REVIEW_OUTCOMES
                or not isinstance(evidence, list)
                or not evidence
                or not all(isinstance(item, str) and item.strip() for item in evidence)
            ):
                raise ValueError("migration_scope_invalid: only fully closed attempts can be reconciled")
            all_evidence.extend(evidence)
            if index >= legacy_count and attempt.get("outcome") == "accept":
                current_accepts += 1
        if current_accepts > 1:
            raise ValueError("review_history_conflict: multiple current-policy accepts")
        if current_accepts and execution.get("state") != "complete":
            raise ValueError("review_history_conflict: current accepted attempt requires complete state")
        if execution.get("state") == "complete" and not current_accepts:
            raise ValueError("review_history_conflict: completed state lacks current-policy acceptance")

        budget = assurance.get("review_budget")
        review = assurance.get("review")
        evidence_projection = raw.get("evidence")
        if not isinstance(budget, dict) or not isinstance(review, dict) or not isinstance(evidence_projection, dict):
            raise ValueError("schema_invalid: migration requires review projections")
        legacy_review_fields = {"attempt_id", "candidate_sha256", "outcome", "scope"}
        review_extra = set(review) - {"reviewer_available", "accepted", "evidence"}
        if review_extra and review_extra != legacy_review_fields:
            raise ValueError("schema_conflict: migration refuses unknown review projection keys")
        if review_extra:
            bound = attempts[-1]
            if any(review.get(key) != bound.get(key) for key in ("attempt_id", "candidate_sha256", "outcome")):
                raise ValueError("review_projection_conflict: legacy fields do not match latest attempt")
            if not isinstance(review.get("scope"), str) or not review["scope"].strip():
                raise ValueError("review_projection_conflict: legacy scope is invalid")
        budget_before = budget.get("used")
        if type(budget_before) is not int or budget_before < 0 or budget_before > len(attempts):
            raise ValueError("review_budget_conflict: cannot reconcile an impossible attempt count")

        history_text = paths["history"].read_text(encoding="utf-8")
        history_lines = [line for line in history_text.splitlines() if line.strip()]
        if not history_lines:
            raise ValueError("history_missing: migration requires prior canonical history")
        try:
            last_history = json.loads(history_lines[-1])
        except json.JSONDecodeError as error:
            raise ValueError("history_invalid: last history event cannot be verified") from error
        if (
            last_history.get("revision") != execution.get("revision")
            or last_history.get("state") != execution.get("state")
        ):
            raise ValueError("history_conflict: latest history does not match current task state")

        proposed = copy.deepcopy(raw)
        normalized_assurance = proposed["assurance"]
        if legacy_count:
            normalized_assurance["legacy_review_attempts"] = legacy_count
        else:
            normalized_assurance.pop("legacy_review_attempts", None)
        normalized_assurance["review_budget"]["used"] = len(attempts)
        normalized_assurance["review"]["accepted"] = current_accepts == 1
        normalized_assurance["review"]["evidence"] = list(all_evidence)
        normalized_assurance["review"]["reviewer_available"] = normalized_assurance["reviewer_available"]
        for key in legacy_review_fields:
            normalized_assurance["review"].pop(key, None)
        proposed["evidence"]["review"] = list(all_evidence)
        proposed["execution"]["revision"] += 1
        proposed["execution"]["updated_at"] = utc_now()

        normalized = validate_task(proposed)
        new_current_text = _json_text(normalized)
        before_sha = hashlib.sha256(current_bytes).hexdigest()
        after_sha = hashlib.sha256(new_current_text.encode("utf-8")).hexdigest()
        event = {
            "at": normalized["execution"]["updated_at"],
            "event": "protected_review_schema_migration",
            "revision": normalized["execution"]["revision"],
            "state": normalized["execution"]["state"],
            "review_policy": PROTECTED_REVIEW_POLICY,
            "before_sha256": before_sha,
            "after_sha256": after_sha,
            "legacy_attempt_count": legacy_count,
            "attempt_count": len(attempts),
            "budget_used_before": budget_before,
            "budget_used_after": len(attempts),
            "evidence_entry_count": len(all_evidence),
            "accepted_current_attempts": current_accepts,
        }
        _write_current_and_history(
            paths,
            current=normalized,
            history=history_text + json.dumps(event, ensure_ascii=False, sort_keys=True) + "\n",
            old_current=current_text,
            old_history=history_text,
        )
    return normalized


def transition_task(
    target: str | Path,
    task_id: str,
    target_state: str,
    *,
    evidence: list[str] | None = None,
    review_accepted: bool = False,
    review_outcome: str | None = None,
    review_attempt_id: str | None = None,
    review_evidence: list[str] | None = None,
    candidate_sha256: str | None = None,
    review_basis_sha256: str | None = None,
    review_basis: str | None = None,
    expected_revision: int | None = None,
) -> dict[str, Any]:
    """Apply one validated lifecycle transition without persisting legacy projections."""
    paths = task_paths(target, task_id)
    parent_evidence = list(evidence or [])
    accepted_evidence = list(review_evidence or [])
    if not all(isinstance(item, str) and item.strip() for item in parent_evidence + accepted_evidence):
        raise ValueError("schema_invalid: evidence values must be non-empty strings")
    if review_attempt_id is not None and (
        not isinstance(review_attempt_id, str) or not review_attempt_id.strip()
    ):
        raise ValueError("schema_invalid: review_attempt_id must be a non-empty string")
    with _exclusive_task_lock(paths["root"]):
        current = _load_current(paths["current"], paths["project"], _canonical_task_id(task_id))
        _assert_safe_leaf(paths["history"], paths["project"])
        current_revision = current["execution"]["revision"]
        if expected_revision is not None and expected_revision != current_revision:
            raise ValueError(
                f"revision_conflict: expected {expected_revision}, observed {current_revision}"
            )
        assurance = current["assurance"]
        protected = assurance["level"] == "protected"
        current_policy = assurance.get("review_policy") == PROTECTED_REVIEW_POLICY
        reserving = target_state == "review_ready"
        adopting_policy = reserving and protected and not current_policy
        resuming_legacy = adopting_policy and assurance["review_exhausted"]
        if not (resuming_legacy or transition_allowed(current, target_state)):
            raise ValueError(
                f"invalid_transition: {current['execution']['state']} -> {target_state}"
            )

        if resuming_legacy and not set(parent_evidence).difference(current["evidence"]["parent"]):
            raise ValueError("evidence_required: resuming a legacy review requires fresh parent proof")
        if target_state == "parent_verified" and not parent_evidence:
            raise ValueError("evidence_required: parent_verified requires evidence")
        if target_state == "review_ready" and (
            review_outcome is not None or review_accepted or accepted_evidence
        ):
            raise ValueError(
                "review_reservation_invalid: reserve the attempt before dispatching a verdict"
            )
        if target_state == "review_ready" and not assurance["review"]["reviewer_available"]:
            # This is an honest non-transition: protected work remains parent-verified
            # until an independent, read-only review backend is available.
            result = copy.deepcopy(current)
            result["assurance"]["review_ready"] = False
            return result
        maximum = assurance["review_budget"]["max"]
        if reserving and not adopting_policy and maximum is not None and assurance["review_budget"]["used"] >= maximum:
            raise ValueError("review_budget_exhausted: no review attempts remain")
        if target_state == "review_ready" and assurance["active_review_attempt"] is not None:
            raise ValueError("review_attempt_active: a review attempt is already reserved")
        rejected_review = current["execution"]["state"] == "review_ready" and target_state in {
            "in_progress",
            "rethink",
        }
        if rejected_review:
            if (
                review_accepted
                or review_outcome not in {"fix-first", "rethink", "unusable"}
                or not accepted_evidence
            ):
                raise ValueError(
                    "review_outcome_required: review_ready exit requires fix-first/rethink/unusable evidence"
                )
            if review_attempt_id != assurance["active_review_attempt"]:
                raise ValueError("review_attempt_mismatch: verdict does not match active reservation")
        if target_state == "complete" and assurance["review_required"]:
            if review_outcome is not None or not review_accepted or not accepted_evidence:
                raise ValueError("review_evidence_required: reviewed completion requires accepted review evidence")
            if review_attempt_id != assurance["active_review_attempt"]:
                raise ValueError("review_attempt_mismatch: verdict does not match active reservation")

        review_identity = {}
        if reserving and protected:
            review_identity = {
                "candidate_sha256": review_digest(candidate_sha256, "candidate_sha256"),
                "basis_sha256": review_digest(review_basis_sha256, "review_basis_sha256"),
                "basis": review_basis,
            }
            if not isinstance(review_basis, str) or not review_basis.strip():
                raise ValueError("review_basis_required: describe the material change or new evidence")
            if any(
                attempt.get("candidate_sha256") == candidate_sha256
                and attempt.get("basis_sha256") == review_basis_sha256
                for attempt in assurance["review_attempts"]
            ):
                raise ValueError("review_basis_unchanged: candidate and evidence already reviewed")
        if current_policy and (rejected_review or target_state == "complete"):
            if review_digest(candidate_sha256, "candidate_sha256") != assurance["review_attempts"][-1]["candidate_sha256"]:
                raise ValueError("review_candidate_mismatch: verdict does not match reserved candidate")

        proposed = copy.deepcopy(current)
        previous_state = proposed["execution"]["state"]
        timestamp = utc_now()
        proposed["execution"].update(
            {
                "state": target_state,
                "revision": current_revision + 1,
                "updated_at": timestamp,
            }
        )
        if target_state == "parent_verified" or resuming_legacy:
            proposed["evidence"]["parent"].extend(parent_evidence)
            proposed["parent_proof"] = {"status": "verified", "evidence": list(parent_evidence)}
        if target_state == "review_ready":
            if adopting_policy:
                proposed["assurance"]["review_policy"] = PROTECTED_REVIEW_POLICY
                if assurance["review_attempts"]:
                    proposed["assurance"]["legacy_review_attempts"] = len(assurance["review_attempts"])
                proposed["assurance"]["review_budget"]["max"] = None
                proposed["assurance"]["review_exhausted"] = False
            reserved_id = review_attempt_id or str(uuid.uuid4())
            if any(
                item["attempt_id"] == reserved_id
                for item in proposed["assurance"]["review_attempts"]
            ):
                raise ValueError("review_attempt_conflict: review attempt ID was already used")
            proposed["assurance"]["review_ready"] = True
            proposed["assurance"]["active_review_attempt"] = reserved_id
            proposed["assurance"]["review_budget"]["used"] += 1
            proposed["assurance"]["review_attempts"].append(
                {
                    "attempt_id": reserved_id,
                    "state": "reserved",
                    "outcome": None,
                    "evidence": [],
                    **(
                        {
                            "call_number": len(proposed["assurance"]["review_attempts"]) + 1,
                            "policy_version": PROTECTED_REVIEW_POLICY,
                            "reservation_state": "reserved",
                        }
                        if proposed["assurance"].get("review_policy") == PROTECTED_REVIEW_POLICY
                        else {}
                    ),
                    **review_identity,
                }
            )
        if rejected_review:
            proposed["assurance"]["review_ready"] = False
            proposed["assurance"]["active_review_attempt"] = None
            proposed["assurance"]["review"]["accepted"] = False
            proposed["assurance"]["review"]["evidence"].extend(accepted_evidence)
            proposed["evidence"]["review"].extend(accepted_evidence)
            active_attempt = proposed["assurance"]["review_attempts"][-1]
            active_attempt.update(
                {"state": "closed", "outcome": review_outcome, "evidence": accepted_evidence}
            )
            if current_policy:
                active_attempt["reservation_state"] = "closed"
            if maximum is not None and proposed["assurance"]["review_budget"]["used"] >= maximum:
                proposed["execution"]["state"] = "blocked"
                proposed["assurance"]["review_exhausted"] = True
        if target_state == "complete" and proposed["assurance"]["review_required"]:
            proposed["assurance"]["review_ready"] = False
            proposed["assurance"]["active_review_attempt"] = None
            proposed["assurance"]["review"]["accepted"] = True
            proposed["assurance"]["review"]["evidence"].extend(accepted_evidence)
            proposed["evidence"]["review"].extend(accepted_evidence)
            active_attempt = proposed["assurance"]["review_attempts"][-1]
            active_attempt.update(
                {"state": "closed", "outcome": "accept", "evidence": accepted_evidence}
            )
            if current_policy:
                active_attempt["reservation_state"] = "closed"
        normalized = validate_task(proposed)
        old_current = paths["current"].read_text(encoding="utf-8")
        old_history = paths["history"].read_text(encoding="utf-8") if paths["history"].is_file() else ""
        _write_current_and_history(
            paths,
            current=normalized,
            history=old_history + _history_line(
                event="transition", task=normalized, previous_state=previous_state
            ),
            old_current=old_current,
            old_history=old_history,
        )
    return normalized


def validate_persisted_task(target: str | Path, task_id: str) -> dict[str, Any]:
    return read_task(target, task_id)
