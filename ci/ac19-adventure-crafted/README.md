# Adventure Crafted 1.0 — AC.19.1

This overlay contains the approved AC.01–AC.18 assets and code, reunited with the full BETA 6 game and its locked dependencies. It is not a standalone demo.

The existing Render build command stays unchanged: beta7-visual-polish.mjs invokes this mandatory installer LAST (after the legacy/QA scripts). Manifest checks verify every part, the reconstructed ZIP, and every extracted file. Missing or corrupt parts fail the build. No source images were regenerated.

The release marker is `/adventure-crafted/release.json`. The flag defaults to Adventure Crafted on the beta Render host and localhost. `?acHome=0` is an explicit session-only diagnostic rollback and `?acHome=1` restores Adventure Crafted. Neither touches progression.

AC.19.1 restores the piece flight and picture-complete effects against the new exact scene masks. Code-level and native Canvas tests cover the six worlds, 170 pieces, 200 levels, navigation, cleanup, and unchanged approved artwork. The output gate byte-verifies all emitted AC files and requires the AC runtime, default feature flag, and release identifier to be present in the final build. Tests run against local files and mocked browser/Pixi surfaces; do not claim physical iPhone/Safari testing until performed after deployment.

Render auto-deploy remains disabled; manual deployment is separate from pushing this prepared revision. After live, verify the release marker, fresh and existing-save Home, all five tabs, launch/return of a level, reward/puzzle, and safe areas on iPhone. No server/account data migration or deletion is required.
