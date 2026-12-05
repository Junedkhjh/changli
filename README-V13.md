# SWZ Changli V1.3 — Texture & Lighting Overhaul

Complete local web build based on V1.2.2. Extract to a separate folder; no previous assets needed. Use `python -m http.server 8085 --bind 127.0.0.1` and open http://127.0.0.1:8085/?v=130. Internet needed for existing Three.js CDN dependency.

All 15 authored animations, skeleton, mesh geometry and morph targets are preserved. Seven source diffuse atlases are upgraded to 2048x2048, with restrained local sharpening. Face/eye maps remain PNG; other atlases use high-quality JPEG. Existing normal maps retained. Material and lighting changes are runtime adjustments, not new face geometry. New original procedural image textures support cloud cover, distant mountain layers, stone, timber, roof tiles, rock, water, bird wings and butterfly wings. Day/night and existing dialogue/controls are retained. These are original generated texture assets, not extracted Wuthering Waves environment screenshots.

References for visual direction: https://wutheringwaves.kurogames.com/en/main/news/detail/921 ; https://twinfinite.net/guides/how-to-change-time-in-wuthering-waves/ ; https://wiki.biligame.com/wutheringwaves/探索报告/今州城 . User-supplied character archive supplies the character diffuse images. No external reference images embedded. Verify character asset redistribution rights before public hosting.

Tests: GLB structural integrity, original animation/geometry tables and binary payload identical, seven 2048x2048 texture decodes, JavaScript syntax, dialogue/controller tests. Live WebGL/Android performance and visual quality not verified: CDN unavailable in build environment. Not an exact game shader or game map recreation.
