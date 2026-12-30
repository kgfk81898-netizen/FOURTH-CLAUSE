# FOURTH CLAUSE — Asset source registry

This registry is the approved acquisition list for the Three.js GLTF/HDR pipeline. Only copy files into the runtime asset paths after validating their format, license, attribution and mobile cost.

## Environment

- **Zwinger Night HDRI** — [Poly Haven source](https://polyhaven.com/a/zwinger_night), author Greg Zaal, CC0. Runtime path: `assets/hdr/night_city.hdr`. The `Acquire licensed environment asset` GitHub Action downloads the 1K HDR via the official Poly Haven public API and commits it to this branch. Use 1K for Android initially. Poly Haven API integration requires a project-specific User-Agent and a visible “Powered by Poly Haven” credit; see [API terms](https://polyhaven.com/our-api).

## Vehicles

- **Police SUV** — [Lowpoly Generic SUV Police](https://sketchfab.com/3d-models/lowpoly-generic-suv-police-259fc16c23d548ba8d5802c563d8ebdc), mk2design, CC BY. About 9k triangles. Download manually from Sketchfab, preserve attribution, inspect wheel node names and textures, then convert/optimize to `assets/models/interceptor.glb`.
- **Vehicle collection** — [Free Low Poly Vehicles Pack](https://sketchfab.com/3d-models/free-low-poly-vehicles-pack-cb7640039e7a40679a53be705ebff50e), RgsDev. The listing indicates a CC0 pack with separated wheels; verify the exact license on the downloaded asset page before shipping. Use a suitable police sedan/SUV as the interceptor source.
- **Armored SUV** — acquire a licensed model separately; do not substitute an ordinary police SUV and label it armored. Target path: `assets/models/suv_armored.glb`.

## Character and animation

- [Quaternius Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) — CC0 library, 130+ animations; check the specific free pack contents.
- [Mixamo](https://www.mixamo.com/) — animation authoring/download service. Export/retarget in Blender to GLB; check Adobe's current terms for the downloaded assets.
- Target files: `cole_mercer.glb` with Idle/Walk/Sprint/Aim clips; `jacob_hunter.glb` with a weapon node named `weapon`.

## City and road props

- [Kenney City Kit Roads](https://kenney-assets.itch.io/city-kit-roads) — CC0, glTF included, over 65 road/roadside models. Use selectively for story-required road infrastructure, barriers, streetlights and traffic details, not as random city filler.

## Import policy

1. Keep source archive and license text in the asset intake record where redistribution permits.
2. Record author, exact source URL, exact license identifier, required attribution and date in `assets/ASSET_CREDITS.md`.
3. Check orientation, scale, pivot, animation names, wheel hierarchy, missing textures and GLB load in Three.js r170.
4. Target 1K textures and low/mobile geometry first. Do not import a large HDR or high-poly character into the Android build without performance measurements.
5. Never commit Sketchfab assets until the exact download license and attribution are verified.
