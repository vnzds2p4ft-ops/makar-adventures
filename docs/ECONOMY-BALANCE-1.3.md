# Economy Balance 1.3 — original permanent profile frames

No deployment. This is a voluntary cosmetic coin collection, not a paid
continuation, a gameplay power-up, or a new difficulty gate.

## Catalog

| Frame | World | Coins |
|---|---|---:|
| Classic (existing appearance) | — | 0 |
| Жемчуг Атлантиды | Atlantis | 900 |
| Лист джунглей | Jungle | 1,400 |
| Золото саванны | Safari | 2,200 |
| Янтарь древности | Dinosaurs | 3,200 |
| Реликвия Египта | Egypt | 4,300 |
| Ледяная корона | Ice | 6,000 |
| All six optional frames | | 18,000 |

These prices are a provisional authored policy, not user telemetry. They
are deliberately one-time costs. The standard frame, all six original
avatars, all six original banners, shop offers, existing wallet and
progression remain unchanged. No random packs, no paywall on previously
available appearance items, no advantage in matches.

The player opens Profile → Avatars → Profile Frames. The two-column
catalogue shows actual current portrait previews with the six original
matte transparent 256×256 RGBA frame assets, coins, ownership and exact
prices. The classic option is always free. Purchase has an explicit
two-step confirmation with a 450 ms minimum, cancellation and stale-tap
protection. The player then equips a purchased frame (or returns to
classic) freely. Purchased frames are shown both on the profile card
and around the current portrait on the existing Home V3 canvas; only the
selected frame is decoded on Home, with an unmodified classic fallback if
an optional asset fails. All six original PNGs are procedural originals;
the source generator, catalogue and per-file hash manifest accompany them.
No live iPhone or browser visual review has yet been performed.

## State and compatibility

The canonical catalogue generates the wallet TypeScript definitions,
runtime asset whitelist and validated filenames from one source. Ownership
and coin debit are one durable wallet transaction with the existing
commitWallet mechanism. The optional cosmetics record is only present in
saves that own at least one frame. It is restored through an exact catalogue
whitelist and the equipped ID must belong to the owned list (or be classic).
Snapshot returns an independent copy. No storage mutation for failed
purchase/equip, no duplicate receipt, no charged equip, and no purchase
during an active attempt.

The existing private backup stores the raw wallet JSON string, and the
actual restore preparation round-trip retains the optional record. This
is local gameplay state and the existing opt-in backup, not a new
server-authoritative or cross-player cosmetic marketplace.

## Screening

Economy Balance 1.2's full board-probe resampling report recorded an
average ordinary no-paid-spend balance of 25,469.84 coins (20,175 without
optional rewards). A full collection would use 18,000 coins, leaving about
7,470 or 2,175 respectively if purchased after those journeys. This is
arithmetic, not a prediction of voluntary purchase rates.

In 1.3, the real wallet settlement was exercised on 128 deterministic
pairs of 200-level journeys, 25,600 paired first clears (51,200 actual
first-win settlements across the paired wallets). These are synthetic
matched win/grade/loss outcomes, not measured player performance.
A collector buys the cheapest remaining frame only when preserving
a voluntary 1,500-coin reserve; the other wallet buys nothing. The
reserve is a simulation policy, NOT a restriction in the live shop.

| Cohort | Mean free ending coins | Mean spent on frames | Mean collector end | Mean frames | Full sets |
|---|---:|---:|---:|---:|---:|
| Minimal, no extra claims | 18,700.16 | 12,000 | 6,700.16 | 5 | 0/64 |
| Daily/quest/event/milestone/painting claims | 23,618.91 | 18,000 | 5,618.91 | 6 | 64/64 |

Minimum ending collector balances: 6,690 and 4,890. Every level's
non-cosmetic wallet and gameplay state matched exactly, including stars,
lives, rewards, events and progress profile. The final sixth frame is
a long-term optional goal for players who skip extra rewards, not an
admission requirement.

Direct regression checks six permanent buys and free equips, duplicate
and stale cross-wallet claims, insufficient coins, busy attempts,
malformed records, disk errors, restoration, private-backup preparation,
actual six-avatar/six-banner profile navigation and real cosmetic UI
confirmation, stale asynchronous Home asset loading, manifest and
asset dimensions. All existing 1.0/1.1/1.2 economy/progression regression
gates remain in the build. No level, reward, life or continue parameter
was changed in this stage.
