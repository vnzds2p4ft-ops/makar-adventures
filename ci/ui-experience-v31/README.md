# UI Experience 3.1E — sculpted two-tone atlas plaques

**Isolated design review only.** Based on Beta 6 commit `40c3cf16afceec3e8abcdc844efc5d5885bfab04`; refines the approved 3.1D two-tone direction in response to the user's feedback. It does not change the production interface, game logic, progression, account, saves, economy, or deployment.

## User-approved direction and review changes

- Preserve the existing blue/sapphire palette, matte surfaces, existing artwork, icons and general layout. Do not add visible labels to the three home actions (Tasks, Events, Play); accessible names remain.
- Introduce two closely related matte blue shades: sapphire foundation #315b73 and lighter enamel #8eb7c7. Use light blue for selected tabs, icon wells, count markers and primary actions; use dark text on these lighter surfaces. Preserve original character, icon and scene art. Use shallow, selectively applied rims, restrained contour accents and subtle dimensional shadows. No large bright gold borders or metallic glare.
- Refine the large plates with actual layered sculpted silhouettes, not repeated double rectangular borders. Use softly rolled shoulders, a gentle side waist, rounded card corners and a lighter restrained rim. Ranking rows have their own lighter compact form. The static decorative layers sit behind functional content, are pointer-transparent, and have polygon fallbacks for engines without proportional curves.
- Shape controls with original gently crowned and waisted profiles, softly tapered scope selectors, and a matte lower lip. CSS proportional curves are progressively enhanced with polygon fallback. Selected tabs use the light blue enamel and dark text, retaining the 165 ms press/snap animation. No extra animated masks, new assets or heavy effects.
- Keep the user-approved 3.1C moving navigation lens unchanged. Its geometry matches the V3 game dock: width 22.5% of the game width, height 23.8%, flat bar height 18.5%, protrusion 5.3%. Preserve larger active original icon, selected label, and expanded hitbox. Use a shaped two-layer matte frame without gold or bright reflections. Keep the personal rank and map scroll end clear of the raised lens. These are the measured ratios from the prior built game source, not a measurement from a new live build.
- Rating review restores the category labels found in the built game: Friends, Players, Teams; the Players scope controls are World, Country, Week. Demo data is synthetic, clearly labeled, and local. No player or team records are queried.
- The map review uses a stacked full-width chapter gallery rather than the earlier two-column proposal; it does not change campaign progression. Chapter and level details remain a local demonstration.
- Avatar and banner stay constrained within the home HUD. The home actions use authored artwork and retain accessible click targets.
- All motion is small and local; no full-screen transitions or extra canvas redraw introduced by the selector changes. Reduced-motion settings are respected. Team and shop outside the three-screen review are disabled.

Production integration after visual approval must preserve all actual positions and game behaviors. No production imports or deployment are made on this branch. Test the real application and device FPS before any release.

## Portable local reviewer

From the repository root after building the game:
```bash
node ci/ui-experience-v31/pack-review.mjs puzzling-potions/dist /tmp/UI_Experience_3.1E_Preview.html
```

The packer embeds original game assets, original font, and existing puzzle geometry. The reviewer is offline and contains no persistence, authentication, network or production game access.

```bash
REVIEW_OUTPUT=/tmp/ui-experience-review python ci/ui-experience-v31/test-review.py /tmp/UI_Experience_3.1E_Preview.html
# Optional: CHROMIUM_EXECUTABLE=/path/to/chromium
# Optional baseline comparison: REVIEW_BASELINE=/tmp/UI_Experience_3.1D_Preview.html
```

Verified locally with REVIEW_BASELINE set to the 3.1D portable preview: 194/194 checks at 320×568, 390×844, 430×932. Includes no horizontal overflow, anchored navigation, 30 rapid view changes per size, actual rating labels and scope behavior, synthetic data, chapter locks, modal focus return, HUD alignment, approved dock geometry and appearance comparison against 3.1D (which retains 3.1C dock), unchanged main layout positions, original two-tone selectors, negative stacking of frame layers behind content at all three sizes, active icon sizing, viewport containment, personal rank clearance, accessible unlabeled home actions, zero HTTP requests, zero JS errors and reduced motion. This is not actual device FPS validation or production-game QA.
