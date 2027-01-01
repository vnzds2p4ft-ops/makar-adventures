# Analytics 1.0 — local diagnostic candidate

This is a deliberately opt-in, browser-local instrument, not a live analytics service. Open the candidate with `?analytics=1` (without `qaLevel` / `qaPlay`). The small QA Analytics button opens a readable summary, JSON export and a clear action. Ordinary sessions do not install listeners, create the diagnostic storage key or change the game UI. Do not interpret data from a tester as a public population or funnel.

## Source of truth and semantics

- Admission comes from Economy.begin, not a click. Practice and QA are excluded; rejected admission is excluded. Real outcomes are first accepted loss, confirmed abandon, technical cancellation, or successful victory settlement; durable native wins are recorded only after wallet write. Retrying a pending victory does not count another attempt or win. Closing the entire page may interrupt a start without a terminal observation; it is not labelled a defeat.
- Times are elapsed seconds including pauses/loading, capped at two hours, with technical cancellations excluded from duration. Win rate = wins / (wins + losses); explicit exit rate = exits / (wins + losses + exits). Null means no denominator. Replay wins are distinguished from first wins.
- Logical formation, activation, combinations and free extra moves use existing mission-gated engine hooks; no per-frame or animation counting. Formations/activations are grouped by existing bonus families. Counts are aggregated at terminal attempt; an abruptly closed page may lose transient counters. Tutorial shown/acknowledged/skipped are deduplicated within an observed attempt.
- Committed currency changes are real clamped deltas classified by native source. Rejected writes and repeated claims are excluded. Native wallet and analytics storage are independent. A diagnostic write failure cannot block play, but counts can be missing; failures are displayed for the current diagnostic instance. Legacy non-durable victories are gameplay observations only, not verified currency receipts.
- Daily buckets retain 45 UTC days; cumulative per-level totals cover the 200 authored levels until clear. D1/D7/D30 is an exact-day return flag for this opted-in browser since its first observed diagnostic visit, not cohort retention; no data before maturity. Visits count diagnostic document instances, not unique people or true sessions. Multiple simultaneous tabs are best-effort, not server-atomic.
- No account ID, session identifier, raw event trail, name, IP, location, stack trace, raw URL, or third-party SDK; no uploads or scheduled background processing. Error count contains no message. Clear removes only diagnostic records, not the game. Reports are manually exported; no external analytics ingestion or cross-device aggregation is enabled.

## Verification

`scripts/analytics-v1-regression.cjs` runs against the generated native wallet and diagnostic code in CI. The Chromium candidate audit checks default-off, the opt-in dialog, local JSON export/reload/clear, and practice exclusion. Real iPhone verification and live service/cohort analytics are separate stages.
