# FOURTH CLAUSE — AI Development Team

## Purpose
Build Part One of FOURTH CLAUSE as a high-quality third-person cinematic action game in Unity 6 URP, targeting PC and Android. The existing Three.js prototype is retained as a reference only. Do not design or implement Part Two.

## Operating model
The AI team is a staged workflow, not a set of independent bots that can freely edit the project. Each specialist receives a bounded task, produces an artifact or a pull request, and must pass review and validation before integration.

## Roles

| Role | Responsibility | Required output |
|---|---|---|
| Studio Director (ChatGPT) | Set priorities, define acceptance criteria, review proposals, resolve conflicts | Approved task briefs and integration decisions |
| Technical Lead Agent | Unity architecture, code conventions, dependency and scene integrity | Architecture notes and reviewed code PRs |
| Gameplay Agent | Player movement, camera, interaction, combat and mission systems | Small Unity C# feature PRs |
| Environment Agent | Greybox layout, level blockout, lighting and environment assembly | Scene/prefab changes with screenshots or build evidence |
| Character Agent | Character pipeline, rigs, animation integration and materials | Import settings, prefabs and animation test evidence |
| AI & Simulation Agent | NPC state machines, perception and traffic/crowd prototypes | Isolated systems with tests |
| Narrative & Mission Agent | Convert Part One screenplay into mission beats, dialogue and triggers | Mission specifications and validated content |
| QA Agent | Structural checks, compilation, automated tests and reproducible bug reports | CI results and defect reports |
| Performance Agent | Profile frame time, memory and platform-specific bottlenecks | Before/after profiling evidence |

## Governance rules
1. One active milestone at a time. Do not start visual polish or new gameplay systems while the current foundation fails validation.
2. Agents work on separate branches or isolated worktrees. No agent pushes directly to main.
3. Every proposed change must state its purpose, files changed, risks, and how it was tested.
4. No automatic merge of agent-authored changes. The Director reviews the diff and CI evidence first.
5. Never report a Unity build, visual test, or device test as successful unless the corresponding tool actually ran and returned success.
6. Keep mobile performance in scope from the start, but do not claim Android compatibility until tested on a real device.
7. Use original or properly licensed assets only. No invented asset provenance.
8. Screenplay fidelity is mandatory: Part One only.

## Milestone 0 — Reliable Unity foundation (current)
**Goal:** prove the Unity project can be opened and validated before adding features.

Acceptance criteria:
- Unity version and package manifest agree.
- Main scene and all script GUID references validate.
- Unity Editor batch-mode compile succeeds in CI when a valid Unity license is configured.
- A minimal PlayMode test can load the main scene and find the runtime bootstrap.
- A reproducible build pipeline is documented.
- No gameplay expansion until these checks pass.

## Milestone 1 — Playable vertical slice
One small, polished section of Part One: player movement, camera, one environment block, one interaction, one mission trigger, reliable input, and a testable build. Quality before scale.

## Milestone 2 — Core gameplay and mission systems
Expand the validated vertical slice into the first mission sequence, then add combat, vehicles and NPC behaviours as separate tested systems.

## Milestone 3 — Art and cinematic production
Replace placeholders with licensed/properly created character, vehicle, environment, animation, audio and cinematic assets. Validate visual quality in captured builds.

## Milestone 4 — Content, optimization and release
Complete Part One content, accessibility, save/load, input options, PC/Android performance profiles, regression testing and release packaging.

## Current automation reality
The repository currently contains a structural validator and a narrow AI-assisted repair workflow. The repair workflow checks failed Unity CI runs and can propose limited C# fixes as pull requests. It is not yet a multi-agent team and cannot author professional 3D assets or visually operate Unity.

Required repository secrets for model-assisted repair are documented in tools/UNITY_REPAIR_AGENT_SETUP.md. A Unity license is additionally required for actual Editor compilation and PlayMode/EditMode tests. Until those secrets are configured and a successful run is observed, the autonomous repair service must be treated as not operational.

## Next implementation step
Make Milestone 0 green: correct structural validation, inspect the latest CI report, then add the smallest Unity Editor test and obtain a real Unity compile result. Only after that should the team expand beyond foundation and QA.


## Production departments — manager and employees

The team is being upgraded from advisory-only reviews to department workflows. A department director assigns bounded deliverables to specialist worker agents, runs independent work in parallel, consolidates their outputs, and sends a reviewed handoff to the next department.

### First executable department: Character Department
- Character Director (manager): owns the brief, resolves conflicts and approves handoffs.
- Concept Artist: visual identity and model design brief.
- Character Technical Artist: geometry, topology, materials and LOD specification.
- Rigger: skeleton, skinning and rig validation specification.
- Animator: animation set, state transitions and motion acceptance checks.
- Unity Integration Artist: prefab, avatar, Animator and import specification.
- Character QA: measurable quality and defect checks.

The workflow is `.github/workflows/character-department.yml`; its worker orchestrator is `tools/production_team.py`. It runs six independent specialist model calls concurrently and uploads a production-pack artifact. At this stage, those employees generate production specifications, not finished mesh/rig/animation files. Actual asset creation must be connected to image/3D generation and Unity import tools in the next stage.

### Scaling policy
More workers can shorten the critical path only when tasks are independent and enough compute/API capacity is available. They do not create linear speedup: shared dependencies, integration, review, retries, API rate limits and asset-generation queues become bottlenecks. The Director should increase concurrency only when the task graph has parallel work and the integration capacity can absorb the results. Start with six character specialists; measure successful outputs and rework before increasing the count.

### Activation requirements
The Character Department workflow requires the repository secret `OPENAI_API_KEY`. Until the user configures it and a successful workflow run is observed, the workers have not actually executed. Generation of paid 3D assets may also require separate model/account credits and explicit cost approval.


## Parallel production floor — second expansion

Added `tools/parallel_production_floor.py` and `.github/workflows/parallel-production-floor.yml`. One bounded task is distributed to 16 independent specialist workers across four departments:
- Environment: level design, world building, lighting, environment QA.
- Gameplay: player engineering, interactions, mission systems, gameplay QA.
- AI and Simulation: NPC behaviour, traffic, crowds, simulation QA.
- Technical and QA: Unity build, Android performance, automation, integration QA.

Each department has a named manager role in the workflow contract. Workers execute concurrently; their results are consolidated into one report artifact. This expands parallel planning and task decomposition, but does not yet give workers permission to write shared Unity files or claim completed 3D assets. That requires a separate artifact/code execution pipeline and review gates.

## Throughput rule

Adding workers can reduce elapsed time only for independent tasks. Total time is bounded by the longest dependency chain plus integration/review time. More parallel workers also increase API usage, rate-limit pressure and coordination overhead. Use parallelism for independent deliverables; serialize dependent steps such as approved concept → model → rig → animation → Unity integration. Do not equate headcount with guaranteed speed.
