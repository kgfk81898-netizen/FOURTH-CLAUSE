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