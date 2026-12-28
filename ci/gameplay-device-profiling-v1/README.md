# Gameplay Device Profiling 1.0
## Implementation
The existing QA-only `?perf=1` overlay now records raw foreground ticker intervals,
rolling 180-frame FPS and exact p95, lifetime and phase-specific frame statistics,
frames exceeding 16.67/33.33/50/100 ms, and observed action/cascade operation durations.
Phases: menu, idle, action, cascade, result. A first interval after screen, animation
epoch, visibility or recording changes is discarded (do not count a background gap
as a freeze). A genuine foreground long frame is retained.
One-second samples include current level, animation epoch, rolling frame stats,
canvas backing dimensions, pieces, formation and effect-layer nodes, logical visual
work items, explicit fragment/pool/goal-flight counts, and cascade round.
Browser-reported used JS heap is optional: on unsupported browsers it is null and
marked unavailable; attached nodes and canvas pixels are not RAM/GPU measurements.
The report retains only the newest 300 samples and a fixed-space aggregate; no
background uploads, storage, user/account identifiers, or production input hooks.
The overlay is enabled only by the existing QA gate, not normal play.
Use Pause recording and Report JSON to export a local file; reload to start over.
A diagnostic error pauses recording instead of failing the game.

## Reproducible iPhone profile (after an approved deployment)
Open the QA build in Safari, in portrait, no Low Power Mode for the baseline. Record
device model/iOS separately, including whether Low Power Mode is on.
- Baseline: 30 seconds on a settled field and 20 ordinary moves.
- Peak case: QA level 73 with mixed obstacles and the five seeded bonuses:
  `?perf=1&qaLevel=73&qaPlay=1&qaObstacle2=mixed5&qaBonuses=special-blast,special-tnt,special-row,special-snitch-green,special-colour`
  Combine adjacent bonuses, play new cascades, and allow each one to settle.
- Repeat level entry/exit five times in one tab; return to an idle field, then
  record at least 30 seconds to compare stabilized object counts.
- Export each scenario as JSON before reloading to change the QA scenario.
- For a longer heat/energy profile, play for 10–15 minutes and compare first and
  last minute with the timeline and lifetime aggregates. Temperature and actual
  system/GPU memory require external device instruments; browser counters are proxies.
  Do not interpret simulated frame values or a sampled heap delta as a leak verdict.

Targets for later measurement, not asserted achievements: near 60 FPS during normal
play on a 60 Hz baseline, p95 near the 16.7 ms frame budget, few frames >33.3 ms
during peak waves, and repeatable stabilized object counts after repeated levels.
Run renderer-free regression on every build and output audit.
