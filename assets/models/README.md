# FOURTH CLAUSE GLB assets

Place optimized, licensed glTF binary models in this folder:

- `cole_mercer.glb`: rigged Cole Mercer character with animation clips named Idle, Walk, Sprint (or Run), and Aim. Keep the character facing local -Z and feet at the origin.
- `jacob_hunter.glb`: Commander Jacob, ideally rigged; include a child node named `weapon` (or `Weapon`) for the red laser attachment.
- `suv_armored.glb`: armored SUV, facing local -Z. Name independently rotating wheel nodes with `wheel` or `tire` in their names.
- `interceptor.glb`: police/interceptor vehicle with the same wheel naming and forward-axis convention.

Models are loaded locally by `src/AssetManager.js`. Missing files intentionally trigger the current lightweight procedural fallback. No placeholder binary models are included here; do not treat the fallback as an imported production asset.
