"""Safety tests for the project-local protected-review state migration."""

from __future__ import annotations

import copy
import hashlib
import json
import sys
import uuid
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[2]
RUNTIME = ROOT / ".kimmizo" / "core" / "runtime"
if str(RUNTIME) not in sys.path:
    sys.path.insert(0, str(RUNTIME))

from kimmizo_v2.contracts import (
    PROTECTED_REVIEW_POLICY,
    new_assurance,
    new_route_plan,
    new_task_from_plan,
    validate_task,
)
from kimmizo_v2.task_state import (
    create_task,
    read_task,
    task_paths,
    transition_task,
)


class ProtectedReviewMigrationTests(TestCase):
    task_id = "00000000-0000-4000-8000-000000000101"

    def setUp(self):
        self.temporary = TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        project_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"kimmizo-v2:{self.root.resolve()}"))
        route = new_route_plan(
            goal="Continue an existing protected review lineage",
            routing={
                "classification": "feature",
                "risk": "high",
                "capabilities": ["schema-migration"],
                "workflow": ["test", "migrate", "verify"],
                "agent_role": "orchestrator",
            },
            decision={
                "status": "scoped",
                "execution_mode": "team",
                "reason": "owner_authorized_local_migration",
                "assurance_level": "protected",
                "adapter": "software",
                "reason_codes": ["owner_authorized_team"],
                "context_budget": {"max_sources": 6, "max_lines": 300, "return_max_bullets": 10},
                "fallback": None,
            },
            assurance=new_assurance("protected", reviewer_available=True),
            assignments=[
                {
                    "functional_role": "produce",
                    "owner": "arin",
                    "backend": "gpt-6.2-sol",
                    "sandbox_mode": "workspace-write",
                    "runtime_evidence": "configured",
                    "ownership": {"mode": "bounded", "paths": [".kimmizo/core/runtime/kimmizo_v2"]},
                    "focused_verification": ["temp-copy migration tests"],
                }
            ],
            authority_sources=["AGENTS.md", ".agents/skills/kimweaver/references/contracts.md"],
            in_scope=["protected-review/1.1.0 metadata migration"],
            out_of_scope=["product databases", "Main runtime", "historical attempt contents"],
            constraints=["preserve prior attempts and history"],
            acceptance=["validate migrated state", "append an auditable migration event"],
            privacy_class="internal",
            approval_boundary="owner-approved local state migration only",
        )
        task = new_task_from_plan(
            route,
            task_id=self.task_id,
            project_id=project_id,
        )
        create_task(self.root, task)
        paths = task_paths(self.root, self.task_id)
        task["execution"].update({"state": "in_progress", "revision": 5})
        task["parent_proof"] = {"status": "verified", "evidence": ["parent/old.json"]}
        task["evidence"]["parent"] = ["parent/old.json"]

        task["assurance"]["review_attempts"] = [
            self.attempt("old-fix", "fix-first", ["reviews/old-fix-a.json", "reviews/old-fix-b.json"], 1),
            self.attempt("old-accept", "accept", ["reviews/old-accept-a.json", "reviews/old-accept-b.json"], 2),
            {
                **self.attempt("latest-fix", "fix-first", ["reviews/latest-fix-a.json", "reviews/latest-fix-b.json", "reviews/latest-fix-c.json"], 3),
                "call_number": 3,
                "policy_version": PROTECTED_REVIEW_POLICY,
                "reservation_state": "closed",
            },
        ]
        task["assurance"]["review_budget"]["used"] = 2
        task["assurance"]["review"].update(
            {"accepted": False, "evidence": ["reviews/latest-fix-a.json"]}
        )
        task["assurance"]["review"].update(
            {
                "attempt_id": "attempt-3-latest-fix",
                "candidate_sha256": task["assurance"]["review_attempts"][2]["candidate_sha256"],
                "outcome": "fix-first",
                "scope": "Legacy projection from the last closed review",
            }
        )
        task["assurance"]["active_review_attempt"] = None
        task["assurance"]["review_ready"] = False
        task["evidence"]["review"] = ["reviews/old-accept-a.json", "reviews/latest-fix-a.json"]
        paths["current"].write_text(json.dumps(task, indent=2) + "\n", encoding="utf-8")
        history = [json.loads(line) for line in paths["history"].read_text(encoding="utf-8").splitlines()]
        for revision, state in ((2, "checkpoint_ready"), (3, "parent_verified"), (4, "review_ready"), (5, "in_progress")):
            history.append({"at": task["execution"]["updated_at"], "event": "fixture_transition", "revision": revision, "state": state})
        self.history_before = "".join(json.dumps(item, sort_keys=True) + "\n" for item in history)
        paths["history"].write_text(self.history_before, encoding="utf-8")
        self.original_attempts = copy.deepcopy(task["assurance"]["review_attempts"])
        self.original_bytes = paths["current"].read_bytes()
        self.original_sha = hashlib.sha256(self.original_bytes).hexdigest()

    @staticmethod
    def attempt(name: str, outcome: str, evidence: list[str], call_number: int) -> dict:
        digest = hashlib.sha256(name.encode("utf-8")).hexdigest()
        return {
            "attempt_id": f"attempt-{call_number}-{name}",
            "state": "closed",
            "outcome": outcome,
            "evidence": evidence,
            "candidate_sha256": digest,
            "basis_sha256": hashlib.sha256((name + "-basis").encode("utf-8")).hexdigest(),
            "basis": f"Material candidate and evidence update {name}",
        }

    def test_migration_reconciles_projections_without_rewriting_attempts_or_old_history(self):
        from kimmizo_v2.task_state import migrate_protected_review_1_1_state

        migrated = migrate_protected_review_1_1_state(
            self.root,
            self.task_id,
            expected_revision=5,
        )

        self.assertEqual(migrated["assurance"]["legacy_review_attempts"], 2)
        self.assertEqual(migrated["assurance"]["review_budget"]["used"], 3)
        self.assertFalse(migrated["assurance"]["review"]["accepted"])
        expected_evidence = [
            "reviews/old-fix-a.json",
            "reviews/old-fix-b.json",
            "reviews/old-accept-a.json",
            "reviews/old-accept-b.json",
            "reviews/latest-fix-a.json",
            "reviews/latest-fix-b.json",
            "reviews/latest-fix-c.json",
        ]
        self.assertEqual(migrated["assurance"]["review"]["evidence"], expected_evidence)
        self.assertEqual(migrated["evidence"]["review"], expected_evidence)
        self.assertEqual(migrated["assurance"]["review_attempts"], self.original_attempts)
        self.assertEqual(validate_task(migrated), migrated)

        paths = task_paths(self.root, self.task_id)
        history = paths["history"].read_text(encoding="utf-8")
        self.assertTrue(history.startswith(self.history_before))
        receipt = json.loads(history.splitlines()[-1])
        self.assertEqual(receipt["event"], "protected_review_schema_migration")
        self.assertEqual(receipt["before_sha256"], self.original_sha)
        self.assertEqual(receipt["legacy_attempt_count"], 2)
        self.assertEqual(receipt["attempt_count"], 3)
        self.assertEqual(receipt["evidence_entry_count"], 7)

        current = transition_task(self.root, self.task_id, "checkpoint_ready")
        current = transition_task(
            self.root,
            self.task_id,
            "parent_verified",
            evidence=["parent/fresh.json"],
        )
        current = transition_task(
            self.root,
            self.task_id,
            "review_ready",
            candidate_sha256="a" * 64,
            review_basis_sha256="b" * 64,
            review_basis="New frozen source and runtime evidence",
        )
        latest = current["assurance"]["review_attempts"][-1]
        self.assertEqual(latest["call_number"], 4)
        self.assertEqual(latest["policy_version"], PROTECTED_REVIEW_POLICY)
        self.assertEqual(latest["reservation_state"], "reserved")
        self.assertEqual(current["assurance"]["review_budget"]["used"], 4)
        self.assertEqual(read_task(self.root, self.task_id), current)

        closed = transition_task(
            self.root,
            self.task_id,
            "in_progress",
            review_outcome="fix-first",
            review_attempt_id=latest["attempt_id"],
            review_evidence=["reviews/call-4-fix-first.json"],
            candidate_sha256="a" * 64,
        )
        latest_closed = closed["assurance"]["review_attempts"][-1]
        self.assertEqual(latest_closed["call_number"], 4)
        self.assertEqual(latest_closed["reservation_state"], "closed")
        self.assertEqual(validate_task(closed), closed)
        self.assertEqual(read_task(self.root, self.task_id), closed)

    def test_migration_rejects_partial_metadata_without_writing(self):
        from kimmizo_v2.task_state import migrate_protected_review_1_1_state

        paths = task_paths(self.root, self.task_id)
        task = json.loads(paths["current"].read_text(encoding="utf-8"))
        task["assurance"]["review_attempts"][2].pop("reservation_state")
        paths["current"].write_text(json.dumps(task, indent=2) + "\n", encoding="utf-8")
        before = paths["current"].read_bytes()
        history_before = paths["history"].read_bytes()

        with self.assertRaisesRegex(ValueError, "partial current-policy metadata"):
            migrate_protected_review_1_1_state(self.root, self.task_id, expected_revision=5)

        self.assertEqual(paths["current"].read_bytes(), before)
        self.assertEqual(paths["history"].read_bytes(), history_before)

    def test_migration_rejects_stale_revision_without_writing(self):
        from kimmizo_v2.task_state import migrate_protected_review_1_1_state

        paths = task_paths(self.root, self.task_id)
        before = paths["current"].read_bytes()
        history_before = paths["history"].read_bytes()
        with self.assertRaisesRegex(ValueError, "revision_conflict"):
            migrate_protected_review_1_1_state(self.root, self.task_id, expected_revision=4)
        self.assertEqual(paths["current"].read_bytes(), before)
        self.assertEqual(paths["history"].read_bytes(), history_before)
