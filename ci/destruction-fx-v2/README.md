# Destruction FX 2.0 — original V4 material fracture

Four approved chip materials share the existing five physical cut meshes
and eight-angle cut atlas; no replacement artwork or new textures.
At ordinary contact, short warm/cool material-specific light, a compact
air-pressure ring and two small glints accompany the actual broken chip.
Pieces launch from the contracted source silhouette, move on independent
ballistic arcs, tumble in depth and fade/shrink locally within 286–364 ms.
Special-hit fragments are less numerous, smaller and shorter (218–254 ms);
sphere absorption and bonus formation retain their own visual paths.

The 144-cut budget scales 5 -> 3 -> 2 per normal hit with concurrent effects,
never evicts an earlier local cut to add a new one, and reduced-motion mode
has only a restrained static contact light. Cascades have a short accent
at combo 3+ rather than large repeated rings or extra whole-board shake.
Existing goal flights, game rules, cell reservations and fall clocks are unchanged.
The renderer consumes the original pop event without awaiting any new effect.
Old fragment fallback remains for non-campaign material callers; approved
materials fall back to their existing material-specific cut textures if the
rigid atlas cannot load. Reset, disposal and epoch changes retire owned cuts.

After standard beta assembly:
`node puzzling-potions/scripts/destruction-fx-v2-regression.cjs`
Tests exercise pure poses and real GameEffects pop/tick/clear methods with
renderer doubles, all four materials, 99-cell simultaneous destruction and
repeated cascades, goal-path exclusions and reduced-motion.
A local atlas-based motion sampler was visually reviewed. The actual browser
smoke test could not start because Chromium's binary is absent in this
environment; human touch/graphics performance on iPhone is not verified.
