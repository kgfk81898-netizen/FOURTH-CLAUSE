# Character asset intake

This folder is the controlled entry point for character assets approved by the Character Director.

## Accepted source formats
- `.fbx`: preferred Unity interchange for skeletal characters and animation clips.
- `.glb`: accepted for static/preview assets; skeletal import requires a supported Unity glTF importer and must be verified separately.
- `.obj`: static geometry only; no skeleton or animation.

## Required handoff
Each delivery must include:
1. Asset file and source/model provenance.
2. Fixed character identity reference and design brief.
3. Scale convention (meters) and forward axis.
4. For rigged characters: skeleton hierarchy, bind pose, skin weights, humanoid mapping notes.
5. For animation: clip list, frame rate, root-motion policy and loop flags.
6. Known limitations and evidence of visual/Unity testing.

## Intake gate
Run:
```bash
python tools/validate_character_asset.py path/to/ColeMercer.fbx
```
The validator checks file signatures/basic geometry markers only. It does not certify mesh quality, topology, materials, rigging, animation, or Unity import. Those require later visual and Unity tests.

Do not put unapproved or licensed-restricted assets in this folder. Do not commit large binary assets to Git unless the Director approves the storage route; use Git LFS or approved artifact storage for large files.
