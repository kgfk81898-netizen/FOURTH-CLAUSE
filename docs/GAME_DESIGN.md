# Game design direction

## Narrative foundation
Source of truth: **FOURTH_CLAUSE_Revised_Screenplay_v3**.

The screenplay is structured as four acts and 49 scenes. Its central mechanism is Section 4.12(b), a four-hour statutory severance window beginning with the Rock Creek Parkway convoy ambush at 01:44 EST and expiring at 05:44 EST. The final Washington confrontation remains in the 1941 Treasury–White House tunnel; the London hook remains the closing lead.

## Player fantasy
Play Cole Mercer, an experienced operative forced to reconstruct a coordinated continuity conspiracy while the clock runs. The game should balance:
1. Investigation and evidence collection.
2. Third-person traversal through recognizable locations.
3. Cinematic action sequences.
4. Dialogue choices and intelligence synthesis.
5. A persistent crisis clock that creates pressure without making exploration arbitrary.

## Vertical-slice scope
**Mission 01 — Rock Creek Parkway**
- Establish the night environment and convoy aftermath.
- Teach movement, camera and interaction.
- Collect three evidence objects.
- Record each discovery in the field-intelligence panel.
- Complete the first objective and unlock the next story beat.

## Production priorities
1. Replace placeholder geometry with optimized modular environment assets.
2. Add a rigged, animated Cole Mercer character and proper locomotion.
3. Add interaction prompts, objective markers, checkpoints and save state.
4. Build cinematic dialogue/cutscene sequencing.
5. Expand to the screenplay's Prague, Zurich, Arlington, Washington, Fort Meade, Metro Center and Treasury tunnel locations.
6. Add accessibility options: remappable controls, subtitles, adjustable UI scale and reduced camera motion.

## Continuity rules
- Do not replace the Treasury–White House tunnel climax with a new location.
- Preserve the Vance admission concerning David's death.
- Preserve the final London / Clause 5 hook.
- Treat the fictional tunnel and other fictionalized facilities as story locations, not verified real-world infrastructure.

## Character visual bible — first pass

### Jacob (interceptor driver)
- **Identity:** Black man. This is an explicit character-design decision, not a change to Cole Mercer.
- **Visual reference:** The user's supplied portrait is the approved likeness reference for this fictional character.
- **Recognizable features to preserve:** short, dense natural high-top curls; strong eyebrows; warm deep-brown complexion; youthful rounded face; open, confident smile when neutral.
- **Wardrobe direction:** dark charcoal/black practical street jacket over a plain dark shirt; no conspicuous logos. For the night convoy sequence, use believable rain-darkened fabric and restrained details.
- **Prototype status:** a simple Three.js placeholder mesh has been added near the interceptor vehicle. It is not a finished likeness scan, facial rig, or motion-captured character.

### Cole Mercer
- **Source-supported description:** 39, tall and lean, close-cropped hair, worn charcoal suit over a plain white shirt; quiet, observant eyes. Keep him visually distinct from Jacob.
- **Production target:** realistic proportions, subtle facial performance, full-body rig, grounded walk/run cycle, and contextual animations.

### Environment research and art direction
- **Rock Creek & Potomac Parkway:** build a narrow, four-lane parkway corridor with the Potomac-side edge, retaining walls, bridge piers, wet asphalt, and a constrained night-time sightline. The National Park Service describes the parkway as a scenic motorway running north from the Potomac along Rock Creek; the screenplay's exact ambush geometry is a dramatic staging choice and should be checked against the selected stretch.
- **Prague / Schönborn Palace:** use early-Baroque palace massing, multiple wings and courtyards, ornate stonework, and a terraced garden rising behind the palace. The U.S. Embassy confirms the palace is in Malá Strana and describes its three courtyards and hillside garden.
- **Zurich:** Paradeplatz is a financial-centre tram junction at the heart of Bahnhofstrasse; Bahnhofstrasse runs about 1.4 km between the main station and Lake Zurich; Bürkliplatz is a lakeside boat dock and promenade. These are distinct spaces and should not be collapsed into one generic plaza.
- **Mount Weather:** the screenplay uses the real FEMA facility in Bluemont, Virginia. Exterior visuals should remain broad and non-sensitive; interiors and specific operational layouts should be treated as fictionalized game spaces.
- **Arlington:** use the official cemetery map for broad spatial orientation; do not invent exact grave locations or claim a fictional camera position is a surveyed match.
- **1941 Treasury–White House tunnel:** retain it as the screenplay's fictional story location. Do not present the stated tunnel dimensions or access route as verified public infrastructure.

### Production truth
This repository is currently a browser-based Three.js prototype. The newly added Jacob is primitive geometry for blocking and scale tests, not a finished AAA character. The next character milestone is a proper rigged model, facial materials, clothing simulation/normal maps, and animation.
