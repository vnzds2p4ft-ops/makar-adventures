# Gameplay Integration QA 2.0
Staging-only changes after Game Field V4, Game Feel/Destruction/Bonus/Obstacle FX 2.0.
- Fixed the obsolete stress harness to bind actual `FallBatch`/motion functions, provide tile size, use 11×9 grids and assert a shared gravity/refill batch. Preserved the rejection, restart, duplicate-hit and all cascade checks.
- Updated the production GameScreen setup audit, dimensions, field-performance oracles and preview expectations to V4. Historical offline V3 replay evidence stays historical; it is not evidence of V4 human win rates.
- Real fall rendering now snaps to its already committed destination on a failed animation or formation wait, restores interactivity and clears the visual state only for the matching animation version. Old pooled pieces are never modified. Normal motion timing and formulas remain unchanged.
- Individual gravity/refill phase and independent-column groups drain sibling promises before propagating a failure; no sibling is abandoned mid-landing.
- New regression executes extracted/actual native methods: 24 failed visual landings, 12 stale rejects, 32 sibling drains, plus exact position/alpha/lock checks. Existing V4 field, combo, scarab, physics, obstacle and stress regressions remain enabled.
- Install: existing `ci/beta7-visual-polish.mjs` chain. Test: `cd puzzling-potions && npm run test:gameplay-integration-v2`.
- Native-device visual feel, touch latency, GPU/FPS, battery and thermal load require testing on the target iPhone. Browser smoke could not run in the local environment because the Chromium executable was unavailable. No deploy.
