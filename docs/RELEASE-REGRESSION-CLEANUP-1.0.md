# Release Regression Cleanup 1.0

Scope: the five remaining failed historical regression scripts in the dedicated
Makar AC.19.1 CI workflow. No deployment, no obstacle redesign or gameplay balance
change. Existing production art and approved UI remain in use.

## Findings and changes

1. **Economy Reliability integration prerequisite** — previous build stopped
   before tests because the historical navigation abandonment anchor changed.
   Recovery cleanup now anchors at the actual GameScreen.hide method and cancels
   only a pending victorious ticket; ordinary exit behavior remains untouched.
   Dedicated CI 51997497438 confirms installer, full Economy Reliability gate,
   integrated 200-level final audit, TypeScript, lint, server tests, format, build
   and bundled audit; the five prior independent fixture errors were unchanged.
2. **gameplay-vfx-23** — Sapphire stability adds restoration of the prior screen
   after disposing the loading overlay in finally. The test now requires both
   the cleanup and recovery, retaining Phoenix overlap and road seam assertions.
3. **premium658** — approved Sapphire Popups replaces dark-brown text with
   cream body ink (0xfff0d5), dark-blue heading outline (0x193c53) and Sapphire
   font. The old colors were wrong in this test, not in the current popup.
   Keep text-fitting, emphasis, normal weight, reduced-motion, lifecycle and
   failed-popup recovery assertions.
4. **adventure-crafted-064-live** — native map entry deliberately uses the new
   chapter gallery instead of the old road. Keep the complete native-canvas
   legacy route and fallback checks. Test the real home entry for six chapter
   cards, correct current chapter, locked future chapter, level 31 launch,
   level 32 lock, rewards/gallery action routing, abort cleanup, no extra
   document or wallet writes. This reflects the approved map design.
5. **phoenix-v80** — the historical mock lacked the current modelPreviewReady
   cache, causing an incidental fallback for every model. The new fixture
   exercises the actual current loader with its dependency, checks current and
   old V80 atlas bytes/hashes in source and dist, 2,880 exact frame rectangles,
   correct color aliases, isolated V80 fallback, original fallback and
   non-Phoenix legacy paths. It neither changes nor substitutes the models.
6. **premium649** — installed name intentionally changed to ASCII apostrophe
   "Makar's Adventures" in Sapphire launch V6. Assert exact manifest name and
   short name, browser title and both iOS/application title metadata; keep old
   icon size/hash/RGB, relative deployment and manifest target assertions.

## Verification

The revised final installer applies twice idempotently to the actual historical
fixtures captured from dedicated CI; all five scripts pass JavaScript syntax
checks. Locally verified loading cleanup against actual source excerpts, exact
current body style and title contract, actual gallery rendering and inline
actions against controlled campaign state, and the actual current rigid-loader
body against mocked cache in five failure modes. The local loader-only run did
not perform binary comparisons; the installed full test always validates real
files. Full native-canvas legacy road, Pixi lifecycle, all real binary assets,
and the complete dedicated CI require the fresh workflow on this commit. No test
was disabled, bypassed, or removed. Real iPhone visual playtesting remains a
separate release gate.
