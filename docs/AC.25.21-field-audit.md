# AC.25.21 — Field audit and carrier protection

Audited the combined AC.25.20 plus approved bomb-size overlay, using the actual Match3Combo, Match3SpecialBlast, live footprint predictor, Match3Board.popPiece, V2 obstacle model, and gravity utilities. The regression uses controlled renderer/board delivery for extracted methods and deterministic generated logical inputs; it is not a physical iPhone test or full campaign win-rate simulation.

- 47 obstacle preview families, 12 mixed previews (59 total), 49 internal kinds including linked keys and the exposed amphora fill.
- Exhaustive single bomb/TNT and ordered area-pair checks on 5×5, 9×7, 9×9 and 10×10 grids, with and without holes. 3×3, 5×5, 6×6, 7×7 and 9×9; compare damage dispatch, visual targets, fixed-window prediction and edge clipping. Double bomb is invariant under reversing the two source positions.
- 8,496 deterministic model turns and gravity cases across all previews; check match and special batch idempotence, per-layer occupancy, in-bounds states, finite goal credit, settled-turn idempotence and fixed carrier conservation.
- Reproduced a same-wave duplicate-hit bug: after the first hit breaks a one-HP crate, a repeated delivery in that same batch could pop its newly exposed chip. Now all V2 blocked carriers are registered in the wave guard, not just released hazard carriers. Normal independent waves still damage/pop. Regression directly exercises Match3Board.popPiece for crate, ice, sealed amphora, dinosaur egg, coconut, pearl shell and ancient statue. Existing trap, chain, hazard and sand-amphora regression coverage is retained.
- Persistent audit runs in prebuild; no gameplay footprint, art, regular campaign allocations or economy changes. Local previous AC.25.09–20 model/adapter/lifecycle regression and selected core physics, bonus dispatch, live settlement and board recovery checks passed.

Remaining acceptance: real browser/iPhone visual, timing, performance and playability checks; distribute and balance the 47 new families within the main campaign afterwards. The stress cases are not a human win-rate or a claim of production-level balance. No Render deployment triggered by this stage.
