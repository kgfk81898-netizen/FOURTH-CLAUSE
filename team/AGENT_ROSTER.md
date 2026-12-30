# FOURTH CLAUSE — Agent Roster and Work Contracts

This folder defines the specialist agents for Part One. These are role contracts for the orchestration system; a role is not considered active until it has a runnable worker, configured credentials, and a successful recorded run.

## Shared rules for every agent
- Work only on Part One of the screenplay.
- Read the current project instructions and relevant source before proposing changes.
- Never push directly to main or merge your own work.
- Keep changes small, scoped, and reversible.
- Report files changed, assumptions, risks, and exact validation performed.
- Never claim an Editor compile, gameplay test, screenshot review, or device test unless it actually ran.
- If required context, assets, credentials, or tooling is missing, stop and report the blocker rather than fabricate a result.

## Agent status

| Agent | Current status | First assignment |
|---|---|---|
| Director | ChatGPT in this conversation; not an always-on process | Prioritize milestones and approve work |
| Technical Lead | Role defined; worker not deployed | Audit Unity project structure and architecture |
| Gameplay Engineer | Role defined; worker not deployed | Review player controller and camera for a minimal playable slice |
| Environment Artist | Role defined; worker not deployed | Define a measurable first-blockout specification; no placeholder claims of finished art |
| Character Artist/Animator | Role defined; worker not deployed | Define character asset, rig and animation acceptance requirements |
| AI Engineer | Role defined; worker not deployed | Specify one NPC behaviour prototype and its tests |
| Mission Designer | Role defined; worker not deployed | Break down the first Part One mission into triggers and testable states |
| QA Engineer | Structural validator exists; Editor test worker not yet operational | Make project structural checks pass, then add Unity Editor tests |
| Performance Engineer | Role defined; worker not deployed | Define Android/PC profiling metrics and capture procedure |

## Work intake format
Every task must contain:
- Task ID
- Assigned agent
- Goal and non-goals
- Allowed files/assets
- Dependencies
- Acceptance criteria
- Validation command or evidence
- Status: queued, in_progress, blocked, review, or done

## Approval flow
1. Director writes a task brief.
2. Agent produces a proposal or branch/PR.
3. QA validates the proposal and records failures.
4. Technical Lead reviews architecture and integration risks.
5. Director accepts or rejects it.
6. Only an accepted change can be merged by an authorized maintainer.

## Initial work queue
### FC-FOUNDATION-001 — Make Unity structure checks pass
Owner: QA Engineer
Priority: Critical
Status: in_progress
Goal: Resolve all structural validator errors against the current main branch.
Non-goals: New gameplay, art, packages, or visual polish.
Acceptance: The latest `Unity project validation` workflow reports success; report must explicitly state that this is structural validation only.

### FC-FOUNDATION-002 — Verify Unity Editor compilation
Owner: Technical Lead + QA Engineer
Priority: Critical
Status: blocked
Goal: Run Unity 6.0.32f1 batch-mode compilation and capture the result.
Blocker: A valid `UNITY_LICENSE` GitHub Actions secret is not confirmed.
Acceptance: Unity Editor compile job completes successfully; no claim based on static text checks.

### FC-FOUNDATION-003 — Add minimal scene-load test
Owner: QA Engineer
Priority: High
Status: queued
Goal: Add a small EditMode or PlayMode test proving the Main scene loads and contains the runtime bootstrap.
Dependency: FC-FOUNDATION-002 and confirmed Unity Test Framework package compatibility.

### FC-VERTICAL-001 — First playable slice specification
Owner: Gameplay Engineer + Mission Designer
Priority: High
Status: queued
Goal: Specify the smallest testable Part One slice: player movement, follow camera, one environment block, one interaction and one mission trigger.
Non-goals: Full city, full combat, later story sections.
Acceptance: A short technical spec with measurable checks, reviewed before implementation.
