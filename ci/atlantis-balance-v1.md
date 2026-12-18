# Atlantis balance V1 (provisional)
Model-based screening, not an on-device playtest. 360 initial runs on levels 1–30 (12 seeds each), 540 independent runs on levels 16–30 (36 seeds each), and 144 independent runs of the four revised levels. The approximation uses the production pattern matcher, obstacle state and gravity, individual bonus targets, a goal-oriented policy choosing among the top three moves, and simplified dead-board recovery. It does not reproduce timing, bonus-to-bonus combinations, dynamic early refills, tools, player choices, or the full browser state. Its win rates are not estimates of actual player win rates.

Only four move budgets are raised. No goals, board shapes, obstacle counts/HP, rewards, or levels 31+ change. Model holdout old versus independent revised samples:
- 17: 22 -> 34 moves; 13/36 -> 33/36.
- 20: 41 -> 51 moves; 22/36 -> 30/36.
- 25: 18 -> 22 moves; 28/36 -> 32/36.
- 27: 16 -> 30 moves; 3/36 -> 31/36.

Retain the generous introductory levels and do not reduce other budgets without real device/player testing.
The build installer validates all 100 definitions and checks that nothing besides the four budgets changes.
Run the screen on an assembled checkout with `node ci/atlantis-balance-screen.mjs puzzling-potions 12 1 30`; for independent seed sets use `BALANCE_SEED_OFFSET=1000` or 2000.

Future animation backlog (not included in this release): after a first-time puzzle reward and Continue, reveal the earned large colored puzzle piece on the home world, fly it to its exact slot, scale and snap in with a small glow. No duplicate rewards or animations on replay; skip/reduced-motion support. Coordinate with the final author-designed world art and interface.
