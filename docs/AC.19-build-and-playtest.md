# AC.19 — full-build verification and iPhone playtest

Baseline: `beta-6-test`, `c513ce4b1c10ea5bc6e100f091ba9eec0cee2e8f` (development level selector). Render auto-deploy is off. The last live deployment at the start of this audit was `599ff5994adf4bdcf11571dfd2e12052d7f7cbaa`. Never use that deployment as proof of the current revision.

## Build gate

- Extract the three existing beta archives and apply `ci/beta7-regression-fix.mjs`, then `ci/beta7-visual-polish.mjs` from a fresh checkout.
- Run `npm ci`, `npm run test:build-assets`, every CJS/MJS regression and `python3 -m unittest discover -s server -p 'test_*.py'` with `PYTHONPATH=server` from `puzzling-potions`.
- Run `npm run format`, normalize `src/ui/AtlantisLiveHome.ts`, then `npm run build` and `npm run test:build-output`.
- AC.19 updates nine stale regression harnesses for the existing playtest imports, current chapter art and win flow. It does not remove assertions or change gameplay or approved artwork. The real selector is covered separately by `playtest-522-regression.cjs`.
- Do not publish until the gate is green and the intended commit is selected. GitHub CI does not publish from a beta branch push.

## Manual acceptance on iPhone Safari after explicit beta deployment

Use a fresh tab and record build commit, iOS version, level, steps, expected/actual result, screenshot or screen recording and severity (blocking / major / cosmetic).

| ID | Scenario | Acceptance |
| --- | --- | --- |
| AC19-01 | Cold start; reopen; switch apps and return | Loading completes; no blank page, crash, duplicated audio or stuck input. |
| AC19-02 | All five tabs, settings, profile, events | Correct view; active dock label only, panels fit safe area, text visible, no frozen screen. |
| AC19-03 | Settings → test mode → levels 1, 17, 30, 31, 60, 61, 90, 91, 100, 101, 150, 151, 200 | Correct chapter/level and prototype label for >100; start returns to the intended test level; exit restores normal progress. |
| AC19-04 | Valid/invalid swap, cascades, simultaneous effects, ice/vines | Input stays responsive; no lost tiles or stuck board; objectives and moves remain consistent. |
| AC19-05 | Bomb, spear, sphere, both phoenixes, pairs | All effects hit intended cells; no out-of-bounds sphere, missing textures, sequential same-type delays or crashes. |
| AC19-06 | Normal win, defeat, voluntary exit, extra moves | Win/entry do not debit a life; final loss/abandon debit exactly once; no duplicate reward. Test attempts do not alter real wallet/progress. |
| AC19-07 | Win → Home/puzzle, chapter boundary 25/30 and 45/50 | Correct piece reveal, completion art and transition; no duplicate payout. Check on-device timing and accepted UX. |
| AC19-08 | Repeated level loading, 10+ wins or retries, fast bonus use | No Safari reload or white screen; game remains responsive after repeated navigation. |
| AC19-09 | Reload after normal progress; enter/exit test mode | Real wallet and progress persist; choosing prototypes never unlocks normal levels nor contributes to social results. |

Only 100 authored campaign boards exist; addresses 101–200 intentionally reuse templates and are NOT finished production levels. Rendering, haptics, memory behavior and subjective visual quality require actual iPhone acceptance. Server tests use local fixtures and are not proof of production backend availability.

## Local audit results

- Archive extraction and integration installers completed successfully.
- Source asset audit: 967 assertions passed.
- Regression suite: 139/139 scripts passed, including the nine repaired legacy checks and the dedicated selector test.
- Server model/API fixture suite: 122/122 tests passed.
- Actual device acceptance and Render deployment remain pending.
- Production build: success, strict formatting, lint, TypeScript and generated asset pack passed.
- Post-build verification: 371 output asset assertions plus all subsequent author integration/output gates passed.
- Build warning: main JS chunk ~1.05 MB minified (~334 KB gzip); measure startup and resource use on the actual phone before attempting code splitting.

- Browser smoke test remained unverified: local Chromium executable was missing and the browser download was denied (HTTP 403); no deployment was triggered to work around it.
