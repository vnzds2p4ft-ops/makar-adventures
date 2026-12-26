# Economy & Progression Final Audit 1.0

Scope: Makar's Adventures, 200 authored levels, six worlds, existing wallet and profile. No deployment, no level budget, store price, reward amount, artwork or player-data migration changes.

## Verified baseline (commit 80e1c35f; Actions run 51990087196)

- Level Balance 1.0: 200 authored definitions, 105 V2 obstacle fields, 168 moves changes, 15 goal adjustments.
- Difficulty Curve: 140 normal, 48 hard, 12 expert; 3,360 sampled outcomes under fixed agent policies. These outcomes are not human win rates. One capped unresolved trial at level 77.
- Progression: 201 campaign states × 4 persistence modes, mapped across six worlds, collection and island; 200 first wins/replays and QA isolation.
- Economy stress 1.0, 1.1, 1.2: each 64 seeded campaign journeys (12,800 level first clears per gate). Economy 1.3: 128 paired journeys, 25,600 paired level comparisons; frames do not modify gameplay. All these gates passed.
- Build, ESLint, TypeScript, format, source/bundled asset verification and 122 server tests passed. Overall baseline CI was not green: six historical regression scripts failed, including obsolete profile count (6 actual vs 9 expected).

## Changes and independently reproducible test

The final overlay adds a regression gate using the actual wallet and, in full CI, the actual production campaign persistence adapter. It checks exact independently counted coins/crystals after every operation, 200 first wins, 200 grade upgrades/replays plus redundant replays, 40 authentic solved treasure rooms, six painting rewards, daily/quest/event/milestone claims and delayed claims, paid continuation and duplicate-payment prevention, life loss, free practice isolation, profile purchases/equip, per-level reload and every ten levels a backup/restore with real prepareRestore. The full gate also checks all three campaign persistence keys and QA unlock suppression. The local isolated fixture did not contain the complete production CampaignProgress model; only the wallet and raw receipt/recovery path were executed locally. It explicitly uses --wallet-only, which is never enabled by the CI gate.

Local result: 200 levels, 200 upgrades, 40 treasures, 6 paintings, 244 restore/reload comparisons, 16 purchases, 12 delayed reward claims, 16,700 coins from first wins at one star (including chapter-1 bonus), 9,495 final coins and 79 crystals in this deliberately synthetic scenario. This is not a recommendation for player income or a human session forecast.

Fixed: an incorrectly formatted legacy completion record no longer masks a valid current treasure receipt (or vice versa). Existing authentic puzzle, wallet receipt, and duplicate-reward checks remain unchanged. Updated obsolete profile fixture to pin the approved six avatars and six banners, retaining all previous DOM/persistence checks.

## Remaining release risks and decisions

- Full regression suite still requires a fresh green CI result. Five unrelated historical failing visual/gameplay regression scripts (gameplay-vfx-23, premium658, adventure-crafted-064-live, phoenix-v80, premium649) are outside this economy audit; do not waive them or treat them as proof of a visible defect without investigating the source/runtime.
- Weekly secret event still uses legacy mechanical difficulty rather than the displayed difficulty tier. This was deliberately preserved by Economy 1.1; a future policy decision should align the event with the visible label and rerun stress/economy evidence before changing payouts. No past receipts or counts were altered.
- Winning wallet writes use session fallback if storage fails; campaign writes may succeed separately. This is a remaining durability risk under selective storage failure (wallet receipt absent while campaign completion is saved). Add explicit recoverable settlement behavior before release rather than silently changing historical entitlement or minting duplicate payouts. Ordinary paid operations already require an atomic wallet commit.
- Actual player difficulty and retention, real iPhone performance, and premium treasure artwork/animations require device testing. Mini-game redesign is deferred at Ilya's request.

Recommendation: resolve durability and event label policy, then the remaining release regressions and iPhone playtest. Do not deploy from this audit branch automatically.
