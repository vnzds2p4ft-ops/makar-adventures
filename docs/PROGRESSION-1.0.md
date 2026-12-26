# Progression 1.0

- 200 sequential levels; six chapter ranges: 1–30, 31–60, 61–90, 91–120, 121–150, 151–200.
- 170 unique painting fragments: 25 × 5 + 45. Each first clear reveals at most one fragment; the last five levels of each chapter have no additional fragments. A chapter still unlocks only after its final level.
- One canonical read-only projection merges existing valid campaign and wallet records, then keeps the contiguous prefix; no new save format. Wallet receipts can repair an interrupted campaign write. The live campaign cache refreshes when records change, with an in-memory fallback when storage is unavailable.
- The world diary/map, collection, and island use the same completion count. Island earns one construction star per unique contiguous win; replays, QA jumps, and sparse/corrupt records cannot create extra stars. Existing construction purchases and costs are unchanged.
- Wallet claims remain independently gated by contiguous valid wallet receipts and the original claim record. A legacy campaign-only clear may reveal art but does not mint a monetary reward; a chapter reward stays 150 coins. No automatic payouts, no change to reward or continue prices.
- Regression: all 201 completion states across four save scenarios, every chapter boundary, corruption, duplicate clears, QA isolation, external save changes, and write failures. CI applies after prior overlays and runs regression before build.
- Local source fixture checks are not a substitute for the full production build or testing on iPhone.
