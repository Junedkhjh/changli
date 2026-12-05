# SWZ Changli V1.6 — Ultra Courtyard

Local 3D demo based on V1.5. The GLB, authored motion, facial morphs and material-render-v150.js are unchanged. Character attribution remains in the settings. Original character belongs to Kuro Games; do not publicly redistribute model assets unless permission is confirmed.

## Run on Android / Termux
Extract the complete ZIP into a new `changli16` folder. Run `python -m http.server 8088 --bind 127.0.0.1` in that directory. Open `http://127.0.0.1:8088/?v=160`. Internet is required for the pinned Three.js r180 CDN modules, including Reflector. No API key required.

## Features
- Original 1024px courtyard stone, matching normal and roughness maps, staggered beveled seams and directional highlights. No mirror-floor render pass.
- Two denser relief mountain meshes and stratified cliff texture; retained far ridge backdrop and animated sky.
- Four branched maple trees with 200 alpha-tested foliage cards, 60 flower stems and 360 instanced petals. Lower quality reduces flower and grass counts.
- Existing animated lake with sun/moon highlights in all modes. Ultra++ adds a 768x512 planar scene reflection, distorted by moving ripple samples. This is not ray tracing.
- Sun/moon-direction light, moving character and architecture shadows, warm sunset/cool night lighting. Smooth uses contact shadow only; Auto can reduce effects. HD+ uses 1024 shadow map; Ultra++ requests 2048, hardware limited.
- Ultra++ caps render scale at 3x device CSS pixels and 5.5M pixels (also limited by device DPR and GPU buffer size); does not guarantee a given FPS or true 4K. FPS panel shows calculated render dimensions. Ultra may be slower; Auto is the recommended mode for low-end phones.
- Optional animated SWZ branding, compact landscape settings, same dialogue categories. Identity response remains transparent that Changli is a fictional NPC, not a human.

## Verification
Node syntax checks, dialogue tests (50 cases and 300s scheduler), GLB validator, texture image decode and original asset SHA-256 comparison. CDN DNS unavailable in build environment; live WebGL shader compile, reflections, and Android performance NOT verified. No game environment assets included; environment textures are original procedural designs.
