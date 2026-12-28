# Phoenix B17 — Final Flight Polish (Beta 6)
Late, isolated overlay for the existing game build. The original B17 packages are retained in `base/` and `polish/` for integrity/fallback. The approved 71-frame flight uses two 1560×1560 pages per color; 36 authored B17 keyframes per color are bit-exact in the new lossless atlas. All phases of the existing 80-phase game clock, target selection, board jewel, reward rules, and original contact timing remain unchanged.

The integration loader first attempts the polished pages, then the original B17 atlas. V24 and AC2503 remain present; an uninstalled B16 variant is skipped rather than fetched. B17’s separate 330 ms contact effect is an optional tail on the existing land event and is canceled on epoch changes.

Both installers validate the exact SHA-256 and dimensions of their source resources. The late integration extends the existing AC2503 regression and published-output checks while retaining the existing motion, facing, carried bonus, contact, legacy fire, and cancellation checks. The 71-frame mapping, two-page loading, partial-page cleanup, and per-color fallbacks are additionally tested.

`polish/qa.json` records the earlier isolated WebGL2 and Blender review, not a physical iPhone benchmark. The primary flight atlases alone have a theoretical combined decoded RGBA size of ~37.1 MiB. Measure actual iPhone behavior after deployment.
