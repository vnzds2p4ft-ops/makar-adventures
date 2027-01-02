# Special Effects 1.0 — Makar's Adventures
Original visual-only overlay after the approved Field V3 and Bonus Atlas V8.
- 52 RGBA WebP frames (24 fire, 16 neutral tintable ion impulses, 12 directional jet loop); shared single texture 1184×1036, ~301 KB on disk, ~4.7 MiB decoded.
- Bomb/TNT and spear retain the existing blast/flight poses and actual target clocks. Existing smoke, secondary lobes and embers remain; the new fire is shared and optional.
- Sphere conversions use contact-timed compact ion light without artificial selection rings; double sphere keeps the existing radial wave.
- Scarab has aqua/coral contact cues, compact launch, and four optional trailing sprites only during its real attack path. Six active trail flights maximum; no trail in reduced mode. Old art still works without the new atlas.
- Formation contracts inward; pair merges receive a short dual-tone impulse. A maximum of 22 pooled impulses; no new damage, target selection, balance, cell art, model geometry or deployment change.
- The installer validates atlas geometry, SHA-256 and frame bounds before any staged writes. Existing source extraction mocks explicitly use old-art fallback; regression exercises both primary and fallback loading.
- Production visual preview samples the actual existing pose functions and renders game textures against a V3 field study; it is NOT runtime footage. Spear preview is an illustrative compositing of the jet and models, rather than a capture of actual lane resolution. Verify actual gameplay and frame pacing on device before release.
- Reproduce the procedural artwork with Python (numpy, scipy, Pillow). Reproduce the visual preview by executing preview.cjs from the assembled project's puzzling-potions directory, then preview.py with the assembled directory, pose JSON path and desired MP4 path.
