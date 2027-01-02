# Bonus FX 2.0 — Spear (first bonus pass)

Uses the existing original gold horizontal/vertical approved 3D spear, split
head geometry, charge animation, and existing frame atlas. No replacement assets.
The flame is concentrated behind each tip, with a narrower bright core and
short tapered wake (154 ms standalone, 112 ms combo, 64 ms reduced motion).
A contact is a short directional fire flash / small sparks within one cell;
the ordinary chip fracture and the obstacle-specific renderers own their
respective material cues. Per-cell smoke and redundant cross-centre burst
and shake are removed.

The visual head fades just outside its lane's board edge rather than
continuing across the HUD. The logical distance clock, ramp, target threshold,
hit scheduling, chain rules, obstacle batch, combo radius and early-column
settlement remain authoritative. Visual clipping cannot erase a valid target:
the logical limit includes all target distances. Shared combo claims suppress
duplicate contact art at intersecting lanes, even if a covered chip remains.
Epoch invalidation breaks subsequent dispatch; decorations remain unawaited
by the board, with the existing layer disposal/cancellation.

After standard beta assembly:
`node puzzling-potions/scripts/bonus-fx-v2-spear-regression.cjs`
Covers pure presentation geometry and real V4 spear and combo paths using
renderer doubles: horizontal/vertical 9×11 lanes, mask gaps, covered targets,
offscreen clipping, duplicate targets, cross/wide combos, shared claims,
reduced motion, bounded stage nodes and cleanup. Also runs existing flight,
bomb/combination, frame clock, obstacle and parallel regressions.
An offline frame sampler with the original 3D and effects atlases has been
visually reviewed. Browser/GPU and iPhone performance are not verified.
