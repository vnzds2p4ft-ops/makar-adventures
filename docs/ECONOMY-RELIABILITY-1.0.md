# Economy Reliability 1.0

Production win settlement is explicitly version 2. Existing price tables, grades, level definitions, base/first-chapter payouts, painting and treasure amounts, all previously persisted receipts, and legacy reference stress runs are unchanged. No deployment.

## Implementation

An actual campaign win is committed to the existing wallet before the game unlocks another level or starts victory presentation. If a write is blocked, the active ticket and original earned result are retained in memory; no coins, stars, event counts or win counters are acknowledged or duplicated. The same ticket can retry, including after legitimate changes to the wallet in a different tab. The gameplay board is stopped, so retry never re-executes a move or grants extra turns. The existing styled window explains that the win was not stored and offers a retry. Exiting without the reward is a two-tap explicit choice; discarding a won board does not charge a life. A durable wallet receipt can still repair a partially written campaign save through Progression 1.0.

The weekly secret event now credits the displayed hard and expert tiers (48 + 12 of 200 levels), not the prior mechanical hard flag. The normal tier is ineligible. The earlier reference simulations intentionally retain their historical flags; the live game and current integrated audit use V2. No already-earned event progress or receipts are reset.

## Verification

Previous Final Audit full CI run 51995572910 / job 160763523490: integrated 200 actual campaign wins, 200 grade upgrades, 40 treasure claims, six paintings, and 244 restore/reload comparisons passed. Profile regression was fixed. Type checking, lint, format, actual build and bundled assets all passed. Five unrelated legacy regressions are still red; no artifact upload or deployment.

Local Reliability result: all 200 exact tier eligibility checks (60 eligible), duplicate and stable-retry checks, write/read faults, cross-wallet refresh, exact original victory credit, no life loss on discard, practice safety, and execution of actual result recovery method fragments passed. The local updated integrated wallet audit retained the exact 200/40/6/244 counts; final balance in this synthetic scenario 9,495 coins and 79 crystals. Full latest source integration, TypeScript, build, and iPhone modal appearance remain subject to CI/device verification.

## Limitations

No browser API can promise a durable reward when local storage is entirely unavailable and the app/tab is closed. The player must retry while the game is open, or knowingly discard the unsaved win. No reward is silently acknowledged or a level silently unlocked when the wallet write fails. This does not add cloud storage or a multi-tab transaction lock; a sequential cross-tab change is reconciled using the existing wallet refresh/commit rule. The test validates real recovery methods with simulated UI, not full iPhone rendering. Five older non-economy regressions still require independent investigation before release.
