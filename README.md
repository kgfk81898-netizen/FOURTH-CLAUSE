# FOURTH CLAUSE

A browser-based 3D action-thriller prototype inspired by the **FOURTH CLAUSE — Revised Prestige Screenplay v3**.

## Play locally
This project uses Three.js as an ES module from jsDelivr. Serve the repository root with any static web server; opening `index.html` directly may block module loading.

Example:
```bash
python -m http.server 8000
```
Then open http://localhost:8000.

## Controls
- **WASD / Arrow keys:** move Cole Mercer
- **Mouse:** look around (click the game to capture the pointer)
- **E:** interact with nearby evidence
- **Mobile:** on-screen directional pad and Interact button

## Current vertical slice
- Nighttime Rock Creek Parkway-inspired environment
- Third-person player movement and camera
- Three collectible evidence items with an intelligence log
- Four-hour statutory-window countdown
- Responsive touch controls

## Important scope note
This is an early playable prototype, not a finished AAA game. The environment, character and mission systems are placeholders intended for iterative replacement with production assets, animation, sound, and expanded level design.

## Story continuity
The prototype follows the screenplay's opening convoy incident and evidence-recovery premise. The screenplay's four-hour crisis window runs from 01:44 EST to 05:44 EST. The larger narrative architecture remains four acts and 49 scenes; this prototype does not yet implement the full story.
## Washington, D.C. map research and data sources

The first-game city layout is being rebuilt around real Washington geography. Current landmarks and named corridors are manually placed approximations in a local game coordinate system; they are **not yet a GIS-accurate georeferenced import**.

Official public datasets used as reference for the next mapping pass:
- [DDOT Street Centerline / Roadway SubBlock service](https://maps2.dcgis.dc.gov/arcgis/rest/services/DCGIS_APPS/DDOT_TOPS/MapServer/5) — street centerline geometry, route names, road type, lane and sidewalk attributes.
- [DC GIS Building Footprints 2023](https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Planimetrics_2023/MapServer/1) — building roofline footprints; published under CC BY 4.0.
- [DC Open Data — Building Footprints 2023](https://opendata.dc.gov/datasets/65246daf2e12425bae77e12dab00336f_1).

Attribution: District of Columbia Office of the Chief Technology Officer (DC GIS) and District Department of Transportation (DDOT). The current game commit adds named avenue geometry and street signs as authored approximations; it does not redistribute the source GIS datasets.
