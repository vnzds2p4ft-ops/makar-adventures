# AC.25.09 — first-wave isolated obstacle field
23.12.2026. AC.25.08: all three GitHub Actions workflows passed.

## Test access
Use the existing **ТЕСТ** picker and choose **Новые препятствия (AC.25.09)**: crates, magic water, moss, ice, altar, or mixed. Press Play. No real level progression, lives, or rewards are changed by existing playtest isolation. A direct test URL can use `?qaLevel=1&qaPlay=1&qaObstacle2=water` (allowed mode values: crate, water, moss, ice, altar, mixed).
The regular campaign is unchanged; do not schedule replacement levels until iPhone approval.

## Implementation
- Actual committed match groups provide the footprint for V2; grouped effects do not share water with disjoint matches. Confirmed bonus hits are distinct from planned target footprints. Water starts at its real wet origin and consumes a planned target only after confirmed hit/conversion; unused plans expire at the settled checkpoint.
- The same grid lock and matchability callbacks used by the regular game handle the V2 model. Solid crates/altar hide and retain their chip until unlocked, ice allows matches through its contained chip, moss and water sit beneath ordinary moving chips.
- Destruction/coverage/artifact updates score the corresponding objective once. Three charges visibly light the altar, then a unique relic rises and the altar resets.
- 13 original fixed-camera 3D-derived registered WebP stage assets, physically modeled in Blender; original editable source in `art-source/ac2509-obstacles`. Deliberately not live mesh rendering on the phone: lightweight sprites, material-matched debris, short stage transitions, bounded lifecycle, reduced-effects mode. Water/moss are drawn underneath chips; cover/solid art is above.
- Independent V2 boards conservatively disable live parallel player input and early device refill until acceptance. Ordinary campaign retains its existing timing/physics.

## Verification
245 local assertions using actual rule adapter, stage lifecycle against a deterministic display test host, real source integration contracts, registered asset checks. TypeScript strict model check. Full CI build and actual iPhone visual/game-feel acceptance still required; no device test claimed. No deployment triggered.
