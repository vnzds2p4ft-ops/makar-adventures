# UI Experience 3.1B — sculpted matte sapphire

**Isolated design review only.** Based on Beta 6 commit `40c3cf16afceec3e8abcdc844efc5d5885bfab04`; revises the 3.1 review in response to the user's feedback. It does not change the production interface, game logic, progression, account, saves, economy, or deployment.

## User-approved direction and review changes

- Preserve the existing blue/sapphire palette, matte surfaces, existing artwork, icons and general layout. Do not add visible labels to the three home actions (Tasks, Events, Play); accessible names remain.
- Use shallow, selectively applied rims, restrained contour accents and subtle dimensional shadows. No large bright gold borders or metallic glare.
- Shape controls using original rounded chamfers, tapered contours and a matte visible lower lip; primary rating tabs and region selectors have different outlines. Selected tabs use a restrained contrasting shade and a 165 ms press/snap animation.
- Rating review restores the category labels found in the built game: Friends, Players, Teams; the Players scope controls are World, Country, Week. Demo data is synthetic, clearly labeled, and local. No player or team records are queried.
- The map review uses a stacked full-width chapter gallery rather than the earlier two-column proposal; it does not change campaign progression. Chapter and level details remain a local demonstration.
- Avatar and banner stay constrained within the home HUD. The home actions use authored artwork and retain accessible click targets.
- All motion is small and local; no full-screen transitions or extra canvas redraw introduced by the selector changes. Reduced-motion settings are respected. Team and shop outside the three-screen review are disabled.

Production integration after visual approval must preserve all actual positions and game behaviors. No production imports or deployment are made on this branch. Test the real application and device FPS before any release.

## Portable local reviewer

From the repository root after building the game:
```bash
node ci/ui-experience-v31/pack-review.mjs puzzling-potions/dist /tmp/UI_Experience_3.1B_Preview.html
```

The packer embeds original game assets, original font, and existing puzzle geometry. The reviewer is offline and contains no persistence, authentication, network or production game access.

```bash
REVIEW_OUTPUT=/tmp/ui-experience-review python ci/ui-experience-v31/test-review.py /tmp/UI_Experience_3.1B_Preview.html
# Optional: CHROMIUM_EXECUTABLE=/path/to/chromium
```

Verified locally: 110/110 checks at 320×568, 390×844, 430×932. Includes no horizontal overflow, anchored navigation, 30 rapid view changes per size, actual rating labels and scope behavior, synthetic data, chapter locks, modal focus return, HUD alignment, accessible unlabeled home actions, zero HTTP requests, zero JS errors and reduced motion. This is not actual device FPS validation or production-game QA.
