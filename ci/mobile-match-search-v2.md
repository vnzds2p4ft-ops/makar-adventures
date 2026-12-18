# Mobile performance V2 — match search

Pure match resolver optimization, no art, timings, level or reward changes. Match runs allocate coordinates only when they qualify; rectangle candidates are rejected before array allocation; overlapping groups use a cell index with original insertion order; duplicate coordinates use Set while preserving the first object.

The installer compares original and updated utility before writing and fails on unexpected source anchors. Differential test: 13,980 assertions on seeded boards (including empty, masks, frozen, overlapping patterns, preferred positions, match sizes and exact cascade replay). Local Node benchmark, median of five rounds of 3,000 7x9 searches: normal 421.9 -> 78.7 ms, masked 225.0 -> 29.3 ms, combination-heavy 773.6 -> 468.1 ms. These are CPU microbenchmarks, not full-game or Safari FPS measurements. Previous mobile cascade/session safeguards remain unchanged. Test on real iPhone still required.
