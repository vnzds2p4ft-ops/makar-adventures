# Makar’s Adventures — Parallel Gameplay 2.0, initial integration

From published base 22adddfcb8d25f4a7d5f93f0ae07174fb3fdd6af (Scarab Departure V3).
No visual assets, balance, flight animation timings or move counters changed.

## Scope
- Static, cell-bound V2 obstacle encounters can participate in existing regional actions.
- Eligibility is captured on reset (20 reviewed obstacle kinds; 42 of 105 scheduled V2 encounters across levels 1–200).
- Direct match and collateral obstacle reservations are established before a move is charged; independent actions may not uncover another move's owned cell.
- V2 regular matches preserve per-group color and obstacle-impact batches; columns settle when all impacting groups have finished.
- For a standalone scarab with a known, common-chip target footprint, each completed non-source column can refill and become interactive before its sibling flight finishes. Up to four safe cascade waves may run in the same owner window. No future target column is released prematurely.
- Dynamic obstacles, turn-based devices, unknown chains, overlapping reservations and unstable cells intentionally keep their existing conservative path. Dynamic obstacle scheduling needs a separate per-turn implementation before opening concurrent player actions.
- Existing two additional independent in-flight action limit remains.
- Test fixture exercises real action/process/special/obstacle models with controlled sprite clocks. Device playtest remains required.

## Reproduction
Apply after the existing Beta 7 installers using the final import in ci/beta7-visual-polish.mjs.
Run from puzzling-potions: npm run test:parallel-gameplay-v2
