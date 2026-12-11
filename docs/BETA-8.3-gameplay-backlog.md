# BETA 8.3 — Premium Animations & FX / Gameplay Flow

Feedback accepted 2026-12-11; future work, not implemented. Finish Perfect Design first.

## 1. Cosmic sphere animation

- [ ] Stop rotation of the entire sphere sprite clockwise/counterclockwise in its resting animation.
- [ ] Animate the galaxy and colored energy inside the glass sphere; keep the outer shell and golden rings visually stable.
- [ ] Preserve approved artwork, scale, position and activation mechanics. Use separate layers if necessary. Seamless cycle with no drift or jitter.
- [ ] Verify on iPhone.

## 2. Continuous gameplay (high priority)

- [ ] Allow valid swaps in stable, unaffected regions while bonuses, cascades and falling pieces animate elsewhere (e.g. play at bottom while a bonus fires at top).
- [ ] Replace global input lock with local cell/region locks, including reserved effect areas and gravity dependencies. Only a genuinely board-wide effect may require a board-wide lock.
- [ ] Make move acceptance atomic; prevent conflicts, duplicate rewards, incorrect move spending, inconsistent objectives, and race conditions. Reject or safely buffer conflicting moves, with revalidation.
- [ ] Preserve combo rules, goal accounting, and win/lose handling. Stop accepting moves after level resolution.
- [ ] Test independent and overlapping cascades, rapid swaps, global combos, and final-move outcomes; verify responsive input on iPhone.

These criteria are implementation proposals for the two requested future tasks. No gameplay code changes in this commit.
