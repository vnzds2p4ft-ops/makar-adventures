# Reference-matched board art — phase 1

Ilya approved four original soft-light, single-hue 3D masters. Preserve the
approved design and reference matching across the field; do not replace bonus
or obstacle design until their visual harmony can be reviewed alongside these.

| Stable game ID | New model |
|---|---|
| piece-dragon | red pomegranate |
| piece-frog | blue rounded hexagon |
| piece-newt | green pear |
| piece-snake | yellow rounded square |

The existing Pixi renderer remains a shared two-atlas, one-sprite-per-chip
architecture. The pose atlas's 140 actual orthographic renders and fragment
atlas's 160 actual views are from the approved 3D masters, including five
closed volumetric Voronoi cuts per model. No real-time 3D context is added.
The material's world-normal lighting is rendered offline and the local-height
component follows the geometry during pitch/fracture. No extra glossy PBR
lighting or tint is applied to the authored fronts. The common-scale front
assets and same atlas front feed the board and goal illustrations; cut origins
and contact shadows are calibrated to the new silhouettes. Existing stable
identities, movement, fracture timing, particle budget, obstacle rules,
bonus recipes, blast counts, and UI geometry stay unchanged.

The six active WebP assets total 494,732 bytes instead of 628,522 bytes
(21.29% less transfer). Atlas dimensions/GPU texture allocation are unchanged.
The final exported pose RGB error relative to master render after resizing
is at most 1.15/255 mean channel units across interior pixels by model.
This is not a general quality rating.

The final overlay verifies the prior and new content hashes, updates the
field/weight manifests, keeps published asset paths and frame geometry,
adds atlas cache busting, and adds a regression gate. Earlier banana shape
criterion is superseded by the explicitly measured square; prior spear
requirements are unchanged. The overlay was executed twice in a reconstructed
local integration tree with an old-field-manifest fixture. The new gate
passed; native local AC.25.02 regression: 3,666 assertions; native local
AC.25.04: 30 assertions. Full dependency build, deployed device acceptance,
and iPhone performance have NOT been run. No Render deployment requested.

The Blender originals are retained separately as art source. Further bonus
and obstacle polish should follow the same reference-first method.
