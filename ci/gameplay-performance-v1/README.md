# Gameplay Performance 1.0
- Legacy cell queries index obstacle buckets instead of scanning every obstacle on each match/gravity check. Reset, finished obstacles, honey growth and moving platforms invalidate or rebuild the index. HP remains live. Empty legacy fields return immediately. No-op/non-destructive hits preserve the index.
- Idol beam queries inspect the validated static idol slots, never all unrelated entries; the original mask, nearest crossing and source removal behavior remain. Warning projection skips non-hazards before allocating results.
- Hazard presentation refresh projects just trap candidates, reuses the desired-marker set and builds a held-carrier map only at settled checkpoints. Motion preference is sampled once per frame. Existing art, freeze timing, locks, ray behavior, and cascades are unchanged.
- Settled crystals do not touch their sprite transform or clear their empty Graphics pulse every frame. Initial paint, visible growth, instant reduced-motion settlement and subsequent impacts still render the same poses.
- Regression measures actual source methods and renderer stand-ins: 200 campaign layouts and cascades; dense 42-cover lookups; mask, damage and reset ray oracle; recurring hazard refresh; 24 idle crystals over 600 frames, active/reduced growth. Operation counts are not measured GPU time, FPS, heap size or iPhone battery use.

## Verified operations (2026-12-28)
- Production-method regression: 129,028 assertions, across all 200 campaign layouts and mixed hit cascades.
- Dense legacy field: 597,720 to 9,564 inspected obstacle properties (98.4% fewer). This is a work-count comparison, not a measured FPS or CPU percentage.
- 1,000 falling-bonus crossings on a 35-cover non-idol field: zero full-field enumerations. 240 recurring hazard refreshes: zero full snapshot copies. 24 settled crystals over 600 frames: 14,400 avoided redundant Graphics clears and the same number of transform updates.
- Existing AC.24.08 and AC.24.09 mixed-VFX regressions re-run: 12,761 and 21,079 checks passed; 100 peak cycles reuse the warmed pool without creating additional render objects, preserve primary impacts and clean up on reset.
- Device follow-up: compare frame-time percentiles, peak/settled memory and thermal behavior on iPhone with simultaneous bonus and obstacle effects. No measured device FPS or heap numbers are claimed.
