# Economy & Progression Stress Test 1.0

## Scope

Actual patched Economy, Events, TreasureModel and the live CampaignProgress adapter on isolated storage; no player save is touched. All 200 fixed Difficulty Curve profiles are linked to their independent holdout/follow-up probe statistics and hashes. The 3,360 historical board-screening outcomes are resampled with replacement (not full new board-engine plays or real player telemetry). The novice sensitivity multiplies sampled casual move demand by 1.35, rounded up; it is intentionally hypothetical. Capped outcomes are never treated as observed successes.

64 seeds per policy, eight policies. All start with zero coins/crystals, five lives, 30-minute virtual daily sessions, 4 seconds per move, 25 seconds attempt overhead and 3 seconds per paid offer. Every campaign must complete within 120 virtual days. No external purchases, ads or boosters; optional awards are claimed except in the explicitly minimal policy. Refill/unlimited is purchased only with earned coins.

**512 / 512 completed, 102,400 first clears, 670,652 assertions.**

| Policy | Average days | Losses | Continues | Coins spent | Final coins |
|---|---:|---:|---:|---:|---:|
| Skilled / no spending | 7.08 | 11.31 | 0.00 | 0 | 37,467 |
| Casual / no spending | 7.28 | 12.20 | 0.00 | 0 | 37,620 |
| Casual / no optional rewards | 7.28 | 12.20 | 0.00 | 0 | 32,325 |
| Casual / one continue, 500 coin reserve | 7.00 | 1.13 | 9.72 | 2,430 | 34,862 |
| Casual / up to three continues | 7.00 | 0.06 | 10.55 | 2,777 | 34,516 |
| Novice sensitivity / no spending | 25.50 | 122.91 | 0.00 | 0 | 43,992 |
| Novice sensitivity / up to three continues | 8.55 | 1.06 | 61.22 | 16,947 | 21,496 |
| Novice sensitivity / life shop only | 12.55 | 122.91 | 0.00 | 5,823 | 33,251 |

## Findings

- Accounting and progression: exact wallet ledger; no negative resources, no skipped levels; all six collections (900 coins) and 40 treasures (465 coins) settle exactly once when claimed; same-grade replays mint zero coins. Exhaustion, exact regeneration, practice and confirmed exit pass the real rules. Daily/weekly rewards and reloads are exercised.
- Strong accumulation: even the casual player who ignores every optional reward retains about 32,325 coins; the novice sensitivity player who spends on up to three continuations retains about 21,496 coins on average. This flags possible over-supply; it is not a measurement of live player demand or evidence that awards must be reduced.
- Time pressure: without purchases, novice sensitivity averages 25.50 virtual days, 122.91 losses and 23.34 life-blocked sessions. Spending only on lives averages 12.55 days, 9.70 refills and 7.28 unlimited-15 purchases; paid continuations average 8.55 days with no observed life-blocked sessions. Real session behavior is unknown.
- Pressure candidates in the novice sensitivity: levels 78 (482 losses across 64 runs), 142 (465), 93 (400), 119 (351), 100 (337). These are candidates for device playtesting, not proven defects.
- Visible difficulty and legacy payout tiers are distinct by design since Difficulty Curve 1.0: 47 normal-marked levels still use hard-tier payouts, 34 hard-marked levels use medium, and 6 expert-marked levels use medium. Existing first-world completion bonus is 500 coins only at level 30, separate from all six 150-coin collection receipts. Do not change these approved rules without a separate balance decision.
- **No gameplay or economy values changed.** Recommend Economy Balance 1.1 with calibrated reward tiers and fair coin sinks after real iPhone playtesting; preserve reward receipts and avoid mandatory spending.

## Reproduction

The committed report is a deterministic run of 64 seeds per policy; CI replays 8 seeds per policy and compares the first four to the saved reference. It verifies every individual trial group against Difficulty Curve evidence. To reproduce on the fully extracted project:

```sh
cd puzzling-potions
ECON_STRESS_RUNS=64 ECON_STRESS_OUTPUT=../ci/economy-stress-v1/report.json node scripts/economy-stress-v1-regression.cjs
```

The original screening uses simplified bonus footprints/device effects. No actual iPhone FPS, timings, human retention or conversion rates are established by this test.
