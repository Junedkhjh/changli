# SWZ / CHANGLI V1.5 — Outfit & material render

Full local fan project based on V1.4. Extract into a new changli15 folder.
Run `python -m http.server 8087 --bind 127.0.0.1` in the folder and open `http://127.0.0.1:8087/?v=150`.
Internet is required for Three.js CDN. No AI API or extra VRM file needed.

## Changes
- Reference palette derived from nine supplied outfit reference crops, with other supplied images used as visual guidance. UV colour adjustments are conservative and preserve patterns, trim and original facial features. The screenshots are not projected onto the character.
- Five 2048px diffuse maps changed: Up, Down, Cloth, Face, Eye. Original hair and bangs textures preserved. All non-image binary buffer views verified identical to V1.4.
- Outfit shading uses a smooth illustrative light ramp with cooler shadows, warmer highlights and restrained gold edge accents. Original normal maps still active. No additional meshes or rendering passes.
- Existing face, hair and iris material hooks retained with slight face shade refinement. Original skeleton, 15 clips, 7590 animation tracks, 27 bound morphs, environment and behaviour retained.
- Face close-up and full-body, rotate and auto quality options remain available.

## Testing / limitations
GLB structural validation, exact non-image buffer comparison, image decoding, JS syntax, material hook smoke test, and 50 dialogue tests passed. Shader was not GPU compiled and Android visual quality/FPS not verified. No original game shaders, new geometry or exact screenshot reproduction. Device performance and visual result may differ. Reference images not included in distribution; model rights must be verified before public sharing.

The optional refine_materials.py is a developer utility that consumes supplied reference JPGs; the already-refined model is included, so do not run it for installation. Re-running applies the grade again.
