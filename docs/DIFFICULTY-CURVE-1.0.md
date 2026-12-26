# Difficulty Curve 1.0

This is a fixed, authored campaign layer after Level Balance 1.0. It is not
adaptive difficulty and does not inspect the player's losses, spending, identity,
or previous moves. The 200 levels retain their geometry, type mix, V2 obstacle
stages, objective identities and quantities, and legacy mechanical hard flag.

The existing home-level glow represents the authored difficulty: green =
normal, yellow = hard, orange = expert. The actual challenge is also reflected
in each level's final move budget. The separate legacy mechanical hard flag and
Economy 1.0's per-level settlement tiers remain unchanged: the difficulty
presentation does not silently alter already-calibrated payouts, milestones or
event receipts. A future economy review may explicitly choose new prize tiers.

## Authored cadence

| Chapter | Levels | Normal | Hard | Expert |
| --- | --- | ---: | ---: | ---: |
| 1 | 1–30 | 23 | 6 | 1 |
| 2 | 31–60 | 21 | 7 | 2 |
| 3 | 61–90 | 21 | 7 | 2 |
| 4 | 91–120 | 20 | 8 | 2 |
| 5 | 121–150 | 20 | 8 | 2 |
| 6 | 151–200 | 35 | 12 | 3 |
| Total | 1–200 | 140 | 48 | 12 |

At least one normal stage separates every challenge. The first five onboarding
levels retain exactly the V1 budget. The 47 first V2 mechanism introductions
are normal stages with no budget reductions. Chapters 1 and 5 and the final
campaign level end in expert challenges. The curve has 64 further move-budget
changes (56 reductions, eight increases) across 200 profiles; all goal counts
and geometry remain the same. The original Level Balance V1 table remains
independently testable.

## Offline screen

The existing approximate board/obstacle probe screened 3,200 independent
seeded attempts (eight per policy on every level), followed by 320 attempts
on ten priority levels (16 per policy). Final evidence selects the independent
follow-up on the ten retested levels, otherwise the initial holdout:

| Tier | Within configured budget | Selected attempts |
| --- | ---: | ---: |
| Normal | 2,236 (98.4%) | 2,272 |
| Hard | 716 (89.5%) | 800 |
| Expert | 230 (79.9%) | 288 |

These figures are offline model completion rates, not observed human success
rates. The model simplifies special combinations and does not render the
game. One level-77 crystal run remained unresolved at the 65-turn screening
cap; its final 46-move budget completed 31 of 32 follow-ups. Prioritize manual
playtesting of that board and the low-margin expert boards 58 and 163.
The isolated model fixture and the full application may differ in animation
and actual player experience; real-device acceptance is still required.

`curve.json` is the reviewed source of truth. `calibrate.py` creates a fixed
draft from the previous Level Balance raw trial inputs; subsequent refinements
are recorded on the affected rows. `generate.py` regenerates the runtime
table and per-level evidence from the approved curve and screening trials.
The runtime does not execute any of the offline calibration code. The isolated
obstacle preview and ID 0 custom board bypass the layer.

CI runs the new 200-row regression and the unchanged V1 definition checks.
The shared branch remains isolated from the deployed Beta 6 branch.
