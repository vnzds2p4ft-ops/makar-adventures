# UI Experience 3.1H — articulated jigsaw navigation and profile layout

**Isolated design review only.** Based on Beta 6 commit `40c3cf16afceec3e8abcdc844efc5d5885bfab04`; implements the requested 3.1G follow-up visual changes in response to the user's feedback. It does not change the production interface, game logic, progression, account, saves, economy, or deployment.

## User-approved direction and review changes

- Preserve the existing blue/sapphire palette, matte surfaces, existing artwork, icons and general layout. Do not add visible labels to the three home actions (Tasks, Events, Play); accessible names remain.
- Introduce two closely related matte blue shades: sapphire foundation #315b73 and lighter enamel #8eb7c7. Use light blue for selected tabs, icon wells, count markers and primary actions; use dark text on these lighter surfaces. Preserve original character, icon and scene art. Use shallow, selectively applied rims, restrained contour accents and subtle dimensional shadows. No large bright gold borders or metallic glare.
- Refine the large plates with actual layered sculpted silhouettes, not repeated double rectangular borders. Use softly rolled shoulders, a gentle side waist, rounded card corners and a lighter restrained rim. Ranking rows have their own lighter compact form. The static decorative layers sit behind functional content, are pointer-transparent, and have polygon fallbacks for engines without proportional curves.
- Finish the visual hierarchy with differentiated header, hero, map and list profiles. Keep repeatable rows quieter with thinner rims, add localized diffuse enamel facets to the main plate faces and use a distinct light, sculpted badge shape for the header icons. The home toggle well and primary actions share the same treatment.
- Shape controls with original gently crowned and waisted profiles, softly tapered scope selectors, and a matte lower lip. The three main tabs now form original connected jigsaw pieces: the central Players tile has a rounded protrusion on both edges, Friends and Teams have matching concave sockets; clicks and active colors remain independent. The three World/Country/Week scope shapes remain unchanged. CSS proportional curves are progressively enhanced with polygon fallback. Selected tabs use the light blue enamel and dark text, retaining the 165 ms press/snap animation. No extra animated masks, new assets or heavy effects.
- Keep the user-approved 3.1C moving navigation lens dimensions and travel. Per the latest feedback, replace its crown with a rounded, shallow triangular top, straight sides and no visible lower edge (paint extends into safe area). Preserve the flat backing bar, icons, label, movement and hit targets. Its geometry matches the V3 game dock: width 22.5% of the game width, height 23.8%, flat bar height 18.5%, protrusion 5.3%. Preserve larger active original icon, selected label, and expanded hitbox. Use a shaped two-layer matte frame without gold or bright reflections. Keep the personal rank and map scroll end clear of the raised lens. These are the measured ratios from the prior built game source, not a measurement from a new live build.
- Rating review restores the category labels found in the built game: Friends, Players, Teams; the Players scope controls are World, Country, Week. Demo data is synthetic, clearly labeled, and local. No player or team records are queried.
- Puzzle/Island use a single shared tapered scope-style outline, two independently clickable icon halves, and the established light-blue and dark-blue selection tones. Island opens the existing demo information dialog, not a production island scene. The rating title plaque is softly tapered.
- The map review uses a stacked full-width chapter gallery rather than the earlier two-column proposal; it does not change campaign progression. Lock icons on unavailable chapters move to the center of each picture. Chapter and level details remain a local demonstration.
- Align the actual centers of the avatar, banner and wallet (previous centers differed by approximately 8.5 CSS pixels). Enlarge the portrait and banner proportionally, retain the 2.35:1 banner ratio and exterior HUD footprint, move coin and lives left, put Level 12 on its own slight protruding tab, and return settings to the right lower edge of the HUD. No clipping or overlap of artwork; the level and settings intentionally overlap the frame edge. Avatar and banner stay constrained within the home HUD. The home actions use authored artwork and retain accessible click targets.
- Smooth existing curved silhouettes and use a thinner unified matte rim. Clear the inherited independent selector shadows and old separate dark lip; use a continuous gradient and joined face rather than stacked visual plates. No increased border thickness.
- All motion is small and local; no full-screen transitions or extra canvas redraw introduced by the selector changes. Reduced-motion settings are respected. Team and shop outside the three-screen review are disabled.

Production integration after visual approval must preserve all actual positions and game behaviors. No production imports or deployment are made on this branch. Test the real application and device FPS before any release.

## Portable local reviewer

From the repository root after building the game:
```bash
node ci/ui-experience-v31/pack-review.mjs puzzling-potions/dist /tmp/UI_Experience_3.1H_Preview.html
```

The packer embeds original game assets, original font, and existing puzzle geometry. The reviewer is offline and contains no persistence, authentication, network or production game access.

```bash
REVIEW_OUTPUT=/tmp/ui-experience-review python ci/ui-experience-v31/test-review.py /tmp/UI_Experience_3.1H_Preview.html
# Optional: CHROMIUM_EXECUTABLE=/path/to/chromium
# Optional baseline comparison: REVIEW_BASELINE=/tmp/UI_Experience_3.1G_Preview.html
```

Verified locally with REVIEW_BASELINE set to the 3.1G portable preview: 242/242 checks at 320×568, 390×844, 430×932. Includes no horizontal overflow, anchored navigation, 30 rapid view changes per size, actual rating labels and scope behavior, synthetic data, chapter locks, modal focus return, HUD alignment, approved dock geometry and travel comparison against 3.1G (which retains 3.1C dimensions), unchanged main layout positions, aligned enlarged portrait/banner/wallet centerline, separate protruding level plaque, overlapping settings hitbox, coin/wallet fit, centered map locks, two-part world switch, interlocking puzzle-piece edges, straight bottom lens frame, selector shadows cleared, original two-tone selectors, three different category silhouettes, world and action decoration behind content, negative stacking of frame layers behind content at all three sizes, active icon sizing, viewport containment, personal rank clearance, accessible unlabeled home actions, zero HTTP requests, zero JS errors and reduced motion. This is not actual device FPS validation or production-game QA.
