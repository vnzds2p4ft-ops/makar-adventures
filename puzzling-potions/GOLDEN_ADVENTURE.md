# Golden Adventure 1.3 — actual PixiJS HomeScreen

The layout is based on the approved 864 × 1536 reference, not a flattened screenshot.
Header is top-anchored, the event/play/progress/nav stack is bottom-anchored, and portrait
background uses one cover transform. The five navigation hit targets follow their visual
positions; the active tile is 210 × 225 compared to 152 × 163 for inactive tiles.

Copy the approved asset bundle into `puzzling-potions/public/golden-adventure/` with
`assets/*.webp` and `puzzle/{manifest.json,outline.png,color.webp,pieces/*.png}`.
These assets are not embedded in this commit. Missing assets use existing atlas art
or code-rendered fallback panels; the new Atlantis art appears only with the bundle.
No screenshots are used as interactive UI.

The existing GameScreen and settings navigation remain connected. Events, teams, rankings,
shop, and map remain unavailable where the base branch has no implementation.
The old single test level is deliberately not counted as a campaign victory. Call
recordAtlantisVictory(chapterRelativeLevel) only from actual confirmed campaign completion.
The current art is the first chapter only; chapter switching requires subsequent art and
the real campaign. No fake resource or notification values were added.

## Single archive import
Upload `golden-adventure-1.3-assets.zip` to the `puzzling-potions/` directory. The importer extracts only the expected public resources, validates the 25 puzzle pieces and required textures, and runs automatically before start/build. The archive is optional for legacy development builds.
