# FOURTH CLAUSE — Rendering baseline

## Current target
Unity 6.0.32f1 with URP 17.0.3. Keep one URP renderer and select a runtime profile by platform until device benchmarks justify separate pipeline assets.

## Runtime profiles
`RenderingQualityBootstrap.Apply()` runs before procedural scene construction.

| Setting | PC baseline | Android baseline |
|---|---:|---:|
| Target frame rate | 60 | 30 |
| URP render scale | 1.00 | 0.85 |
| URP MSAA | 4x | 2x |
| Shadow distance | 110 m | 35 m |
| Shadow cascades (QualitySettings) | 4 | 2 |
| HDR | On | Off |
| Texture streaming budget | 1024 MB | 384 MB |

These are starting values, not performance claims. Real targets must be established by profiling on representative PC and Android devices. The Android profile intentionally prioritizes stability over visual parity.

## Important current limitations
- The current world is procedural greybox geometry. It is not a finished Washington DC environment.
- The runtime bootstrap creates many individual primitive renderers, including window objects. This is a temporary blockout approach and must be replaced by instanced/batched modular environment meshes before expanding the city.
- Runtime quality settings do not create a URP pipeline asset or assign one in Project Settings. The project must have its URP 17 asset correctly assigned in the Unity Editor.
- No post-processing Volume, baked lighting, reflection probes, occlusion bake, LOD groups, terrain streaming, or device profiling has been completed.
- Unity Editor compilation and Android/PC builds have not yet been run in this environment.

## Next engineering gates
1. Open with Unity 6000.0.32f1 and confirm URP 17.0.3 is installed and assigned in Project Settings > Graphics and Quality.
2. Resolve all compiler/import errors before art production.
3. Replace per-window GameObjects with combined modular building meshes or GPU instancing.
4. Add LOD groups and occlusion culling for environment modules.
5. Add a post-processing Volume (color grading, restrained bloom, vignette) and test on target hardware.
6. Profile CPU/GPU frame time, memory, draw calls, and thermal behavior on an actual Android device and a baseline PC.
7. Only then raise quality targets or add expensive effects.

## Reference
Unity documents that URP Asset properties with public setters can be adjusted at runtime, and that render scale, MSAA, HDR and shadow distance are quality/performance controls:
- https://docs.unity.com/en-us/engine/6000.6/manual/render-pipelines/universal-render-pipeline/urp-reference/universalrp-asset
- https://docs.unity.cn/Packages/com.unity.render-pipelines.universal@16.0/manual/quality/quality-settings-through-code.html
