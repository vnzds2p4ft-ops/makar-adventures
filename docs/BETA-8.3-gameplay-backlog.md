# BETA 8.3 — Premium Animations & FX / Gameplay Flow

Feedback accepted 2026-12-11; future work, not implemented. Finish Perfect Design first.

## 1. Cosmic sphere animation — Black Hole Effect (approved)

- [ ] Preserve the approved cosmic sphere artwork and placement. No rotation of the outer sprite or internal galaxy, including idle state.
- [ ] Begin absorbing the eligible target pieces immediately upon activation, without an initial charging or enlargement phase.
- [ ] Draw affected pieces toward the sphere's center; shrink and remove each visual as it reaches the center. Preserve existing target selection, combos, obstacle damage and goal accounting.
- [ ] Increase the sphere size only as pieces are absorbed, proportionally to the number absorbed, up to approximately 140% of its normal size.
- [ ] After the final absorption, rapidly contract into a tiny black dot; finish with a small light flash, a thin shockwave and a few sparks as the dot disappears. The final pulse is strictly cosmetic: no additional tile removal, obstacle damage, chain activation or score. No large explosion or rotation.
- [ ] Use one continuous animation with subtle distortion and absorption trails, without moving the sphere's center. Ordinary piece destruction outside this effect uses downward-falling debris.
- [ ] Keep visual effects separate from gameplay state; support independent input in unaffected areas once continuous gameplay is implemented.
- [ ] Target total animation duration approximately 1–1.3 seconds; verify zero rotation, immediate absorption, progressive growth, contraction, cosmetic final pulse and complete disappearance on iPhone.

## 2. Continuous gameplay (high priority)

- [ ] Allow valid swaps in stable, unaffected regions while bonuses, cascades and falling pieces animate elsewhere (e.g. play at bottom while a bonus fires at top).
- [ ] Replace global input lock with local cell/region locks, including reserved effect areas and gravity dependencies. Only a genuinely board-wide effect may require a board-wide lock.
- [ ] Make move acceptance atomic; prevent conflicts, duplicate rewards, incorrect move spending, inconsistent objectives, and race conditions. Reject or safely buffer conflicting moves, with revalidation.
- [ ] Preserve combo rules, goal accounting, and win/lose handling. Stop accepting moves after level resolution.
- [ ] Test independent and overlapping cascades, rapid swaps, global combos, and final-move outcomes; verify responsive input on iPhone.

These criteria are implementation proposals for the two requested future tasks. No gameplay code changes in this commit.
