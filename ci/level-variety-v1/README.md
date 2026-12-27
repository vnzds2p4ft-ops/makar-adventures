# Level Variety 1.0 — campaign layout expansion

Original campaign silhouettes and obstacle formations. Installed after Level Design 1.0 in the existing build pipeline. No asset, economy, goal, tutorial, or approved obstacle-rule redesign.

- 200 levels audited; 67 proposals, 60 selected and 7 rejected.
- 46 selected new nonrectangular layouts; 33 selected obstacle formations (19 overlap with the silhouette changes).
- Full rectangle: 172 → 126. Nonrectangular: 28 → 74. Distinct nonrectangular masks: 5 → 19. Longest consecutive full-field run: 83 → 7.
- Preserve all 47 V2 introduction encounters, ordinary vine levels (14), first ten levels, prior masks, goal counts and obstacle properties. Move allowances increased on 18 selected levels by 1–4 moves, capped at 48.
- The adapter uses the same playable mask as the real board; spreading effects, field rays and device targets honor gaps. Default unmasked QA behavior preserved.
- Seeded offline rules model, with two decision policies. 24 paired tuning and 32 separate paired validation trials per layout, per original/candidate (7,504 model runs). Held-out selected layouts: 1,841 → 1,844 wins out of 1,920; rejected layouts remain baseline. This is not real-player win-rate data and cannot establish device usability or exact live difficulty.
- Static guard verifies previous moves, hard flag, goals, obstacles, mask, and entire encounter definition. Custom/stale definitions cannot accidentally adopt a patch.

Reproduce from the installed game / repository root: `VARIETY_SCREEN=/tmp/variety-screen.json node ci/level-variety-v1/screen.cjs`, followed by `node ci/level-variety-v1/prepare.cjs /tmp/variety-screen.json`. The permanent regression checks all 200 before/after definitions, mask and goal behavior, preserved introductions and vines, all frozen acceptance decisions, and 268 paired model replays. Actual device playtest remains pending.
