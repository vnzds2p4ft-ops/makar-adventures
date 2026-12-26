# Economy Balance 1.1 — campaign payout alignment

Status: implemented in the layered release build, no deployment.
Depends on Level Balance 1.0, Difficulty Curve 1.0, Progression 1.0 and Economy & Progression Stress 1.0.

## Policy

The actual campaign win settlement explicitly opts into the authored visible tier
for its attempt ID. The existing Economy 1.0 reward calculation is unchanged:

| Visible tier | Levels | First-win base |
| --- | ---: | ---: |
| Normal | 140 | 50 |
| Hard | 48 | 100 |
| Expert | 12 | 200 |

The fixed curve is the single source of truth; no duplicate level table or
adaptive reward scaling. The actual ticket ID (not an arbitrary proposed coin
amount) resolves the tier. The rest of the reward formula is identical:
+10 per newly earned star; historical +500 on first level-30 completion.
The separate 150 coin painting rewards, existing treasure/quest/event/milestone
rewards and the historical event hard-board eligibility remain unchanged.
Continue prices 250/350/450 (five moves), life refill 300, unlimited 15 min 400,
five free lives and life recovery every 30 minutes are unchanged.
No save format migration or repricing of previous balances/receipts.
Practice receives nothing, replays only reward additional stars.
Out-of-range IDs and historical callers keep the old settlement contract.

Total fixed first-win base across 200 levels: 26,350 -> 14,200 coins
(-12,150; -46.1%). This is a base total, not a wallet forecast.

## Paired screening (same evidence and deterministic seeds)

Reused original 3,360 sampled board-probe outcomes. The actual Economy and
campaign adapter were exercised in isolated fake storage across 8 player
profiles x 64 seeds. 512/512 simulated journeys completed 200 levels
(102,400 first clears, 670,692 counted stress assertions, plus direct checks).
No real money was modeled. Virtual sessions last 30 minutes, not actual
measured human play time. Novice scenarios inflate observed casual move demand
by 35% as sensitivity, not observed player data.

| Profile | old final coins | new final coins | old/new virtual days |
| --- | ---: | ---: | ---: |
| skilled free | 37,466.95 | 25,316.95 | 7.08 / 7.08 |
| casual free | 37,619.84 | 25,469.84 | 7.28 / 7.28 |
| casual without extras | 32,325.00 | 20,175.00 | 7.28 / 7.28 |
| casual reserve budget | 34,862.03 | 22,712.03 | 7 / 7 |
| casual spender | 34,516.41 | 22,366.41 | 7 / 7 |
| novice free stress | 43,992.19 | 31,842.19 | 25.50 / 25.50 |
| novice buys continues | 21,496.33 | 9,378.36 | 8.55 / 8.55 |
| novice buys lives | 33,250.63 | 21,100.63 | 12.55 / 12.55 |

Mean denied continue offers increased from 0 to 0.14 in the novice
continue-spending profile, and mean losses from 1.06 to 1.20. Its 10th
percentile ending balance was 5,940 coins. Other profiles had unchanged
mean loss counts and no denied offers. No simulated campaign stalled.
This is a meaningful but conservative reduction of inflation; the casual
free wallet still accumulates surplus, so further reductions are deliberately
deferred pending actual playtests and decisions about attractive optional
coin sinks. The novice free profile remains life-limited. No move budgets,
obstacle patterns, or chapter progression have been altered.

## Reproducibility and safety

The historical stress report/test remains intact and checks legacy settlement.
The installer derives a new, independent prebuild regression from that exact
script; its live-game reward opt-in and reference report are distinct.
Direct tests cover all 200 actual wallet payouts, legacy event eligibility,
invalid arguments, no duplicate rewards, no practice rewards, replay star
improvements, previous balance preservation across reopen, unknown ID
fallback and exact total base coins. The first four seeds per profile must
match the committed new baseline on CI. The default CI runs eight seeds per
profile. Generate a full reference locally only with the explicit
ECON_BALANCE11_OUTPUT and ECON_STRESS_RUNS=64 environment variables.
