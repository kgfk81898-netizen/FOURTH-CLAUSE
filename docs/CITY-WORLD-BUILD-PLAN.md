# Autonomous Washington, D.C. City Development Plan

## Objective
Build a connected, continuously explorable Washington, D.C. environment for FOURTH CLAUSE Part One. The city must function as a traversable game world, not as disconnected showcase scenes or a collection of concept documents.

## Development priorities
1. **World layout:** establish a coherent coordinate system, district boundaries, connected road graph, intersections, sidewalks, blocks, and navigable routes between screenplay locations.
2. **Districts and landmarks:** develop recognizable downtown, civic, residential, commercial, and waterfront areas; prioritize story-relevant locations and believable urban scale.
3. **Buildings:** create varied building footprints, heights, facades, entrances, alleys, courtyards, and rooftop silhouettes. Prefer reusable modular prefabs and procedural placement over repeated primitive boxes.
4. **Street-level detail:** add road markings, crosswalks, curbs, street furniture, signs, vegetation, bus stops, parking, and believable night lighting.
5. **Living city systems:** develop traffic lanes, vehicle spawning/pathing, pedestrian navigation, ambient activity, and day/night lighting in performance-bounded systems.
6. **Exploration and streaming:** support continuous traversal, district loading/streaming, collision, navigation, occlusion, and Android/PC scalability.
7. **Visual pipeline:** use licensed/importable assets already in the repository or the existing asset-intake pipeline. Never invent asset URLs, claim a model was downloaded, or commit binary placeholders.

## Agent execution rules
- Every cycle must implement a concrete, bounded city improvement where repository evidence supports it; do not substitute another planning-only report.
- Prefer one coherent vertical slice: scene/prefab/script changes that work together and can be inspected.
- Preserve existing GUIDs and include matching Unity .meta files for every new Unity asset.
- Keep changes within the agent's explicit allowlist and do not change package manifests, project settings, workflows, credentials, or unrelated story content.
- Run repository structural validation after each patch. Revert failed patches.
- Do not claim Unity Editor compilation, rendering, navigation baking, or device testing unless those checks actually ran.
- If a change requires Unity Editor operations or binary asset generation unavailable in CI, implement the supporting code/pipeline and record the exact remaining manual/editor step.

## Definition of meaningful progress
A cycle counts as city progress only when it changes a city-facing Unity script, scene, prefab, or supported art/config asset and passes structural validation. Documentation may explain the change but cannot be the only deliverable for repeated cycles.

## Performance targets
Design for PC and Android. Use pooling, spatial partitioning, level-of-detail strategy, batched rendering where appropriate, bounded active traffic/pedestrian counts, and district streaming. Do not add third-party dependencies without a separately reviewed compatibility and licensing decision.
