# Game Field V4 — 9 columns × 11 rows

Staging-only overlay after Parallel Gameplay 2.1. Original V3 art, pieces and bonus
assets remain unchanged. New full-width responsive layout and smaller on-screen
pieces. A short viewport may reduce the width to fit the HUD and tools.

- All 200 existing levels continue to use their original authored definitions,
  progress IDs and calibrated move budgets. A runtime adapter centers the old
  7×9 geometry, expands its perimeter, preserves its original holes and translates
  obstacles/linked cells; ray idols keep their inward-facing edge.
- Both 7×9 legacy masks and explicit 9×11 native masks are validated. QA obstacle
  formations and guarded device footprints use actual field geometry. The
  standalone editor continues to author legacy levels; those levels migrate
  automatically at runtime.
- Chip-only collection quotas rise by 15% (legacy) or 10% (V2 encounter), rounded
  up, excluding levels 1–10, V2 introductions, vine levels, and custom/QA games.
  Obstacle quotas and number of moves stay unchanged.

Offline balance probe (casual policy; one deterministic session per level per
seed, not human win rates):

| Seed offset | Old 7×9 wins | New 9×11 wins | Old mean opening moves | New mean opening moves |
|---|---:|---:|---:|---:|
| 8827017, uncalibrated V4 | 189/200 | 197/200 | 19.58 | 35.585 |
| 8827017, calibrated V4 | 189/200 | 193/200 | 19.58 | 35.585 |
| 9182347, calibrated holdout | 192/200 | 196/200 | 19.73 | 36.22 |

No unresolved sessions. Calibration is preliminary; real-device testing and
human difficulty calibration remain necessary.

Run `node ci/game-field-ui-v4/balance-probe.cjs` after assembling the game.
Set `SEED_OFFSET=9182347` for holdout or `UNTUNED=1` for the untuned comparison.
V4 prebuild regression covers all 200 levels, 600 seeded openings, 74 shaped
levels, 105 V2 encounters, hole/fixed-cell gravity, refill, custom masks,
moving-device guards, concurrent bonuses and responsive geometry. 9680
assertions passed. No deployment or physical device testing.
