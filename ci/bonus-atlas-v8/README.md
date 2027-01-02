# Bonus Atlas V8 — Makar's Adventures
Visual-only integration, based on the user's original Atlas V8 Blender sources:
- Bomb V12, horizontal/vertical spear V13, TNT V9, sphere V10, scarab V22 coral/aqua
- 48 true 3D sampled angles for each of seven variants, mapped by nearest angle to the existing 96-slot animation clock (no synthetic morphs)
- 125 actual evaluated rig/camera poses per scarab color, following the existing deploy/search/fly/strike phases; no change to target selection, path, game timing or collision
- Sphere upper/lower and front/back orbit layers from the same assembled model; internal caps excluded from compositing
- Accurate V8 fuse terminal projections and same settled front for idle/activation
- Original individual Preview 1/Scarab V12 fallbacks remain available, including old legacy layers
- Ordinary chips, level/balance rules, field V3 HUD/cell art, board mechanics, and deployment settings untouched.

The installer applies after the existing approved overlay chain. Manifest records SHA-256, dimensions, per-frame alpha bounds, and native-angle counts; regression tests exercise primary and older isolated fallback paths. Game uses pre-rendered Pixi textures, not a live Blender or WebGL 3D mesh for each cell.
Production source archive: user's Makar_Bonus_3D_Atlas_V8 package, SHA-256 54d51e8d84b7df1eb3f4148109a6e0067bdfb6f370cc2ca611177c21cfb449cd. The Python render/packing source records the production process; it uses the original Atlas V8 assets and prior motion renders arranged in the production workspace.
