# Kimweaver Contracts

## Contents

- Packet completion rule
- WORKER TASK PACKET
- REVIEW PACKET
- Protected assurance ledger
- REPOSITORY VERIFICATION PROFILE
- Kimweaver v2 object authority

## Packet Completion Rule

Templates use bracketed instructions so the parent can adapt them. An instantiated packet is valid only when every required label has a concrete value for the task. Instantiated packets reject full-line bracket instructions and unresolved `{{...}}`, `TBD`, `TODO`, and `FIXME` markers.

## WORKER TASK PACKET

```text
WORKER TASK PACKET
ROLE
[Terra or Luna role and task-specific responsibility]

EXECUTION MODE
[team]

ASSURANCE LEVEL
[standard, reviewed, or protected]

OBJECTIVE
[bounded, observable result]

OWNERSHIP
[paths, modules, or read-only evidence the worker owns]

DO NOT TOUCH
[paths, systems, decisions, and external actions outside scope]

CONTRACTS
[interfaces, source-of-truth documents, inputs, outputs, and dependencies]

CONSTRAINTS
[time, privacy, no-external-action, compatibility, and scope constraints]

ACCEPTANCE
[observable completion conditions]

SKILLS / TDD APPLICABILITY
[required skill, or not-applicable with a task-specific reason]

FOCUSED VERIFICATION
[exact commands, inspection, or evidence to run before return]

RETURN FORMAT
[Return exactly the schema below.]

STATUS
[complete | partial | blocked | rethink]

CHANGES / FINDINGS
[changed paths and concise findings; state read-only when no files changed]

VERIFIED
[commands/inspections run and their outcomes]

JUDGMENT CALLS
[decisions, assumptions, or escalations that need parent attention]

GAPS
[remaining acceptance, unknowns, risks, or none]
```

The parent completes every label before dispatch. For read-only work, `CHANGES / FINDINGS` reports findings and explicitly says that no files were changed.

## REVIEW PACKET

```text
REVIEW PACKET
ATTEMPT RESERVATION
[immutable attempt ID and durable reserved state created before dispatch]

CANDIDATE IDENTITY
[immutable candidate ID, base, complete changed-path list, content hashes, and freeze state]

ACCEPTANCE
[candidate acceptance criteria being assessed]

PARENT EVIDENCE
[fresh focused/candidate checks, artifact/diff inspection, and evidence locations]

REVIEW BUDGET / CALL
[assurance unit, policy version, reserved call number, and legacy cap if applicable]

REVIEW BASIS
[for protected-review/1.1.0, material change or new evidence, stable SHA-256 of that evidence, and why the risk warrants review]

GAPS
[known gaps, deviations, unproved runtime behavior, and review focus]

USER-AUTHORIZATION STATE
[not required | exact external action awaiting approval | exact action explicitly authorized]

VERDICT
[choose exactly: accept | fix-first | rethink]
```

The candidate identity and attempt ID remain immutable while review is open. For protected review under the amended policy, the verdict must name both the active attempt and its frozen candidate SHA-256. An independent reviewer evaluates the frozen candidate and returns the verdict. External action authority is checked separately.

## Protected Review Policy 1.1.0

The owner of Kimmizo and Kimweaver exercised `KIM_POLICY_EXECUTION_OWNER` in the 2026-12-02 Codex instruction titled **Kimmizo / Kimweaver — Owner Policy Amendment** (chat `01a22b4a-bb95-7c30-9e76-271fdc0d22b3`). That direct instruction supplies approval for this internal amendment and defines its scope. Server permissions, system approvals, organization rules, and protected release gates are independently enforced by their respective authorities. A reviewer role or a separate signature is required only when an applicable control calls for it.

`protected-review/1.1.0` applies prospectively. Target one independent review and allow another when a material candidate change or substantive new evidence justifies it. Keep the assurance-unit lineage, attempt count, original verdicts and external controls. The owner need not approve each internal iteration. Dispatch Vera or an authorized independent read-only reviewer after recording the basis. A repeat of a candidate and the same review evidence is rejected. Hash the frozen release identity and stable substantive evidence before dispatch, using a manifest when the evidence spans files. Timestamps, filenames, rerun counters and cosmetic edits do not establish a new basis.

Application release follows **DEVELOP → REVIEW → TEST → BUILD → STAGING → DEPLOY → VERIFY**. Retain focused parent verification before the review, independent code and security review, source and image integrity, credential protection, backup and rollback readiness, production health verification, audit evidence, and production coordination where needed. Reuse valid owner authorization in its original scope and satisfy the controls actually applicable to the release target.

## Protected Assurance Ledger

For `protected` work, select an existing repository phase or evidence log first. If none exists, use `docs/kimweaver/assurance/เลขาคิม-home-base-kimweaver-phase-a/` as the repository ledger location.

Before every reviewer call, record a durable reservation containing the assurance-unit identity, candidate SHA-256, call number, policy version, reservation state and redacted review basis. Append the new attempt to the existing canonical task history. Where the historical ledger predates canonical tasks, link its immutable path and digest in the canonical task authority sources and continue its release lineage without changing the historical file.

The ledger stores hashes, decisions, redacted evidence, and an authorized private-location pointer when sensitive evidence is necessary. Freeze the candidate before parent verification and review. Content or behavior changes invalidate that candidate and require a new freeze, parent verification, and independent review.

## Exhausted Review Budget Recovery

For unchanged protected work or an exhausted legacy or `reviewed` budget, the parent may finish addressable work after parent verification. A legacy protected task that exhausted its budget can resume under `protected-review/1.1.0` with fresh parent proof and a qualifying basis. Preserve its closed attempts as recorded. Report work and review separately:

```text
WORK_STATUS
[addressable work completed, partial, blocked, or rethink; parent evidence]

INDEPENDENT_REVIEW
[no accept; reason another call cannot proceed, calls used, verdicts and remaining review gap]

FINAL_STATUS
[complete, partial, blocked, rethink, or needs_approval without claiming independent acceptance]
```

## REPOSITORY VERIFICATION PROFILE

```text
REPOSITORY VERIFICATION PROFILE
AUTHORITY INSPECTED
[AGENTS.md, acceptance source, CI/workflow, package/task scripts, and runtime entrypoints used]

FOCUSED_CHECKS
[checks run during implementation and fix loops]

CANDIDATE_CHECKS
[checks run for the complete candidate, including scoped untracked files]

RUNTIME_CHECKS
[runtime behavior needed to meet acceptance, or not-applicable with reason]

EXTERNAL_CHECKS
[external checks and their explicit approval requirement]

CANDIDATE BOUNDARY
[changed paths, generated artifacts, untracked scope, and frozen identity]

PROFILE INVALIDATION
[authority, acceptance, CI/workflow, scripts, Compose/runtime entrypoint, or command changes that require rebuilding this profile]
```

Use focused checks while changing work, candidate checks only when the integrated candidate is ready, and external checks only after the corresponding authorization exists.

## Kimweaver v2 Object Authority

The schemas in `../schemas/` define `TaskEnvelope`, `RoutingDecision`, `Assignment`, `EvidenceReceipt`, `TaskCheckpoint`, and `ReviewPacket`. The domain adapters in `../adapters/` supply acceptance and verification defaults without changing project authority.

Canonical v2 state is the only writable task authority. Legacy fields are derived when serializing compatibility output. If supplied legacy and v2 values disagree, return `schema_conflict` before opening a task path or appending history.

Proof labels are `implemented`, `statically_verified`, `runtime_observed`, and `not_yet_proved`. Parent verification is evidence about the artifact; it does not promote a configured model, effort, sandbox, or worker identity to observed runtime evidence.
