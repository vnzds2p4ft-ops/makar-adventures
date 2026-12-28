# UI Experience 3.1 — Expedition Sapphire

**Design review only.** Based on Beta 6 commit `40c3cf16afceec3e8abcdc844efc5d5885bfab04`. This isolated prototype does not change the production interface, player account, puzzle progress, economy, campaign, or game logic. The branch is not the Render deployment branch. UI 3.2–3.7 remain future work.

## Shared visual grammar

- Existing authored art, characters, scenes, avatar/banner, icons, and Sapphire typeface are reused unchanged.
- Matte sapphire surface: one shallow bevel, close blue gradients, muted blue rim, controlled directional shadow. Teal indicates a primary action or current selection; antique sand is reserved for meaningful rank medals/rewards.
- Home: constrained HUD grid, fully contained avatar/banner, fixed level label, feedback on real stone-shaped actions. The text action plaques and lower-profile moving selection plate are proposal choices, not previously approved final placements.
- Map: current world is a prominent illustrated chapter card with real-range sample progress; unopened worlds retain recognizable imagery with subdued appearance and an explicit unlock level. No new route or change to progression. Locked details and level picker use local sample values.
- Rankings: original asymmetric leader feature with #2/#3 cards; pinned personal row; players/teams populated with synthetic names and scores, explicitly marked as demo data. Team and shop tabs are disabled because they are outside the three-screen 3.1 scope.
- Modal and press feedback: 90 ms press, 180 ms selection travel, 210–220 ms element/dialog entrance. No full-screen fade/scale or blocking navigation. Restricted small ambient waterfall accents are a demonstrator, not the final 3.2 environment animation.
- Production integration must retain the existing performance gates: only active visible effects, transform/opacity motion on small elements, no per-switch canvas encoding, no per-frame mask regeneration, no changes to storage/QA progression. Measure real iPhone FPS/latency in the final integration, not from a video.

## Local portable reviewer

From the repository root after building the current game:
```bash
node ci/ui-experience-v31/pack-review.mjs puzzling-potions/dist /tmp/UI_Experience_3.1_Preview.html
```

The packer reads the existing project's art and exact irregular home puzzle geometry from the build and produces a self-contained offline HTML file. Open it directly in a browser; no server, credentials, external network, or save access required. Real gameplay is never launched. Team/shop are not implemented in this review. This code is intentionally not imported by the game or the production installer.

## Checks

Run using Python Playwright with a local Chromium:
```bash
REVIEW_OUTPUT=/tmp/ui-experience-review python ci/ui-experience-v31/test-review.py /tmp/UI_Experience_3.1_Preview.html
# Optional: CHROMIUM_EXECUTABLE=/path/to/chromium
```

Verified locally: 80/80 checks across 320×568, 390×844, 430×932; image decoding, three screen bounds, anchored navigation, 30 rapid switches per size, synthetic player/team data, medal bounds, six chapters, locked levels, modal focus return, profile geometry, zero HTTP requests, zero JS errors, and reduced motion. This does not measure actual device FPS or fully validate the production game.
