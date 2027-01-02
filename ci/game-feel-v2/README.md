# Game Feel 2.0 — gravity and cascade flow

This staging overlay follows Game Field V4; no visual assets, campaign IDs,
goals, moves, obstacle damage rules or deployment configuration are changed.
It applies to the 9-column × 11-row board and both authored mask geometries.

## Motion

Normal gravity uses a shared spatial acceleration law, exponent 2.25 (formerly
3.6). A one-cell travel is 128 ms instead of 200 ms. Travel limits remain 380 ms
normal and 240 ms reduced motion, including 11-cell travel. Existing art-only
landing suspension is 105 ms instead of 115 ms; input releases at actual contact.

| Cells | Prior translation (ms) | V2 translation (ms) |
|---:|---:|---:|
| 1 | 200 | 128 |
| 2 | 242 | 174 |
| 3 | 271 | 209 |
| 5 | 313 | 262 |
| 9 | 368 | 340 |
| 11 | 380 | 372 |

These are configured animation durations, not measured mobile frame times.
Existing gravity and refill start in the same logical pass, now sharing
one column trajectory batch. A follower may be constrained by a slow forming
bonus; it cannot overtake the front chip. Ordinary equal-acceleration tracks
skip recursive follower sampling. Approved formation rotations and charge
effects are retained. New chips below a permanent gap or a solid blocker
remain hidden until reaching their own segment; top-edge board masking is unchanged.

## Cascades

When static, parallel-safe columns finish falling, a match may resolve while
unrelated columns remain in flight. All match cells and legacy/V2 collateral
are checked and reserved; legacy key hits also reserve linked locks. Maximum
three early waves per gravity window; full checkpoint handles the remainder.
Dynamic device/turn-owned fields keep existing checkpoint ordering. The
post-victory refill/celebration sequence remains unchanged. No additional
move is spent by an automatic cascade; no change to target selection.

## Verification

- New deterministic regression: 1,238,028 numerical and engine assertions,
  including 11-row travel, both motion settings, formation followers, actual
  Match3Piece tween integration, cancellation, shaped-board inlet, real
  gravity/refill ownership, early cascade, legacy collateral, independent
  input and device isolation.
- Old historical extracted-method regressions now bind the new runtime
  dependency; existing behavior assertions remain intact. Only the explicitly
  superseded old one-cell timing assertion changed.
- No physical iPhone, GPU/frame-time or subjective visual assessment yet.
