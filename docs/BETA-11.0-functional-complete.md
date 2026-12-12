# BETA 11.0 — Functional Complete
Working roadmap following the successful BETA 10.3.8 CI gate (commit 3d16af11419354d1524996900bdfc739c299249c). Test deploy initiated as dep-dcel2i59el5s73b46d40; actual device acceptance remains pending. Do not change approved graphics for the functional stage. Do not deploy main, App Store, TestFlight, paid infrastructure or public account APIs without applicable authorization.

## Proposed implementation order
1. 11.1 Campaign engine parity: audit actual browser move/bonus/obstacle/tool semantics against the existing server shadow bridge. Introduce deterministic test fixtures for ordinary moves, every supported bonus combination, masks, obstacles, refill, moves, win/lose and recovery. Keep unsupported server replay cases rejected; do not award verified credit before parity and security tests. Continuous gameplay requires atomic regional-lock semantics and differential testing; separate from cosmetic animation.
2. 11.2 Campaign expansion: validate existing 100 levels, tutorials, difficulty bands and simulation; expand toward the approved six chapters/180 levels as first target. Each painting must have 30 distinct approved regions; prototype illustrations are not final. Preserve first-clear and no duplicate reward rules.
3. 11.3 Unified economy: bind server-owned verified first clear, life debit, receipt and reward to one atomic lifecycle. Integrate shop and inventory only after consistent wallet rules, idempotency, migration/recovery and offline policy are verified. Existing local saves are untrusted for ranked credit and currency.
4. 11.4 Account/cloud: authenticated session, private backup/restore, conflict handling, account data lifecycle, durable hosting, exact origin, rate limits and abuse prevention. Isolated test deployment only after hosting configuration and approval as necessary.
5. 11.5 Real rankings: integrate verified campaign results, opt-in aliases, global/national/weekly/friend/team rankings, no fake scores or pilot league credit.
6. 11.6 Teams: actual level-20 eligibility, role/invite/chat moderation, life exchange, team statistics and rewards; no fake members.
7. 11.7 Events: six approved events, quests, achievements, timers, entry criteria and transactional rewards. Existing personal events and isolated pilot are foundations, not completed six-mode multiplayer.
8. 11.8 Functional integration: offline/reconnect, save recovery, security, long-play and device tests. Record pass/fail and actual deployment state. No claim of release readiness from CI alone.

## Deferred Release Polish
New painting/background artwork, exact visual refinement, typography/geometry device review, GPU profiling, and rainbow sphere + bomb animation: each target directly transforms into a bomb sequentially, no intermediate circles, detonate after distribution. Apply equivalent rules to other sphere combinations. Real billing and App Store submission are separate gates.

## Current audit
The 10.1.1–10.1.8 source documents establish an isolated server pilot, ordinary-move shadow replay, account wallet, save history, pilot ranking, life exchange, personal event prototype and security gate. They explicitly do not establish deployed backend, full campaign parity, campaign-linked server wallet, verified team eligibility or six live events. Current static test build does not prove these live. First task is parity audit and tests, not activating the prototypes as if production-ready. This roadmap does not itself implement any 11.x features.
