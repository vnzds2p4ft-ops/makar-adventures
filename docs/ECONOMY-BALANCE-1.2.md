# Economy Balance 1.2 — useful optional coin offers

Status: implemented in the layered release build; no deployment.

## Offer policy

The existing catalog and prices are preserved. Two deterministic optional
offers are added in the full shop's Lives tab and its Offers listing:

| Item | Price | Benefit |
|---|---:|---|
| **New: single life** | 90 coins | +1 life, up to five |
| Existing full refill | 300 coins | Restore to five |
| Existing unlimited 15 min | 400 coins | Add 15 minutes |
| **New: unlimited 30 min, coins** | 750 coins | Add 30 minutes |
| Existing unlimited 30 min | 10 crystals | Add 30 minutes |
| Existing unlimited 60 min | 18 crystals | Add 60 minutes |

Choice rationale: one or two missing lives can be restored for 90/180 coins;
three for 270; a full refill is the better deal when four or five are missing.
The 30-minute coin offer is 50 coins less than two 15-minute purchases.
The crystal offers remain available at the same prices. No random boxes,
automatic purchase, currency conversion or real-money purchase flow is added.

The coin tab has a direct link to the existing Lives tab. Prices are sourced
from the same wallet definitions that perform the debit. All purchases retain
the existing 450 ms two-step confirmation, stale-click protection, status
feedback and resource icon. The small legacy rewards popup intentionally
retains four items: adding two cards to its fixed-height layout would overlap
the cancellation button. The full shop is scrollable and displays all six.

The single life preserves the next free-life timer if not yet full, and clears
the timer when the fifth life is restored. The timer offer stacks using the
same 24-hour maximum. Both benefits are committed atomically with their
currency debit, using the existing wallet storage and save format. Neither
initial balances, rewards, move limits, continue prices nor the free-life
recovery interval changes. Server-side private/isolated shop catalog remains
unchanged; these offers use the actual existing local live shop and its wallet,
not any real-payment API.

## Validation

All 200 campaign levels were tested with the same 3,360 probe samples and
8 profiles × 64 seeds previously used by Economy Balance 1.1:
512/512 simulated journeys, 102,400 first clears, 670,690 counted stress
assertions plus direct wallet/UI checks.

The simulated flexible shopping preference is illustrative, not an automated
game behavior or measured user behavior. When no lives remain, it considers
remaining virtual session time and affordability: 30-minute offer when at
least 20 minutes remain, 15-minute offer when at least 12 remain, one life
near the end of a session or when unable to fund a refill, otherwise refill.
All free profiles and continuation-only profiles preserve their baseline
results. The ordinary free player's final average wallet is still 25,469.84;
this stage is about choice/value, not a further reduction in reward inflation.

In the stressed life-buying profile (artificial +35% move demand):

| Metric | 1.1 | 1.2 |
|---|---:|---:|
| Completed profiles | 64/64 | 64/64 |
| Virtual days | 12.55 | 12.55 |
| Coins spent on lives | 5,823.44 | 5,417.03 |
| Ending coins | 21,100.63 | 21,507.03 |
| Full refills | 9.70 | 3.17 |
| Unlimited 15-minute purchases | 7.28 | 4.52 |
| Single-life purchases | — | 6.50 |
| Unlimited 30-minute coin purchases | — | 2.77 |

No simulated journey stalled or had a negative wallet. New choices were
used in the life-spending scenario without increasing its completion time.
It saved about 406 coins on average (7.0% of old life spend).
Optional spend does not guarantee fewer coins in the wallet. Long-term
cosmetic/collection sinks require an independently approved design and
assets; no previously free avatars/banners have been paywalled.

The built-in regression directly exercises all six products, failure and
full-life guard, timer continuity, timer cap and stacking, storage failure,
existing prices, free recovery, active-attempt rejection, real full-shop
navigation, labels, two-step confirmation, cancellation, stale taps and
post-close safety through the actual source and a synthetic DOM. Tests do
not claim a physical iPhone visual verification. A separate reference report
preserves both previous reports and enables reproducible CI verification.
