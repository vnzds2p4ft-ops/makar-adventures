# Home UI V3 — approved homepage resources

- Installs after the AC.26 gameplay overlay; does not edit gameplay/board physics.
- Six chapter-specific background and foreground pairs, separate aquamarine HUD, five equal dock slots with independent active lens, and six approved avatars and six banners.
- Existing profile store remains authoritative. Existing valid banner choices survive; obsolete avatar IDs fall back to Makar. Both slots open the existing profile view, directly on the appropriate tab.
- Puzzle read-only state, region IDs, unlock and reward hooks are preserved; background piece capture uses the new scene. A compact counter opens the existing gallery. Island toggle shows chapter completion progress; island building/upgrade mechanics are not part of this change. Crystal balance remains available via the existing shop; not drawn in the approved compact home HUD.
- 44 WebP assets packed as checked chunks, decoded per current chapter. Legacy renderer remains as a fallback.

Validation: installed on recovered verified AC.19+ home/profile sources, seven viewport cases, 36 appearance combinations, six actual native Canvas scene renders, puzzle capture, alternate view and profile swap. Full hosted npm build and iPhone Safari check still pending. No deployment initiated.
