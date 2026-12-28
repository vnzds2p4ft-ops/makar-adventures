# UI Experience 3.1N — live integration

Approved matte two-tone sapphire UI, integrated late in the real Beta 6 build.
The existing dock routes, wallet, chapter access, ranking, team and shop logic
remain authoritative. No fixture records, purchases, or server changes.

The home HUD aligns and crops existing art rather than stretching it. The dock
retains its original moving raised lens geometry, with a new matte surface.
Map, ranking, team and shop reuse existing interactive dialogs and assets.
Current chapter appears first, then future chapters, then past chapters.
Team creation/join gates and disabled purchases are unchanged.

The installer is idempotent. The geometry/style regression runs in prebuild
and test:build-output. For a built local artifact:
```
node ci/ui-experience-31n-live/regression.mjs puzzling-potions/dist
QA_DIST=puzzling-potions/dist python ci/ui-experience-31n-live/qa_live.py
```
The latter requires Python Playwright and Chromium (optionally
CHROMIUM_EXECUTABLE points to a specific executable). It exercises real game
navigation at 320, 390 and 430 CSS px, without external service access.
Local fixture QA: 49 layout combinations, 110 live browser checks passed,
including zero local asset or application JS errors. A joined team account,
native iPhone performance, and external service behavior require separate QA.
