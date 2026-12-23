# AC.25.08 — foundation
23.12.2026.

Implemented: one shared rule table for the live legacy obstacle hits, movement, chip visibility and stages; a separate original V2 field model with solid, cover and ground slots, explicit event footprints, idempotent event IDs, transactional reset and mask validation. First models: crate (1–3 HP), ice (direct cell match/hit), magic water (positive coverage), moss (direct cell match/hit, 1–2 HP), ancient altar (3 charges, one artifact, reset to zero). Initial preview rules are deterministic.

Legacy campaign remains unchanged: only the rule registry is connected to the live legacy state. The V2 field model is not yet wired to the production board renderer, campaign or goal counter. Next: add explicit match/bonus footprint callbacks and corresponding state/goal adapter, QA field for V2, original material assets/in-game visual progress, then level migration. Do not turn on the experimental objects in the regular campaign before that. Existing honey is still negative spread, not replaced by positive water.

AC.25.06 installer: merged the two independent regression edits (Phoenix launch cross and spherical size) against the exact earlier installer output, preserving both checks. No gameplay change from that repair.

Future work after game field: convert every remaining move to flying bonus-creation energy with countdown to zero, activate both created and previously remaining bonuses, no additional auto-match or bonus creation after final explosion; full-screen joyful Makar and automatic return to Home. Later implement puzzles/Island switch on Home, 1–3 earned stars per level and star-priced original island construction tasks (shelter, campfire, survival upgrades, landscaping). These changes are not part of AC.25.08.
