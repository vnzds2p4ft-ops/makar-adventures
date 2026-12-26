# Level Balance 1.0 — device acceptance plan

The offline match/obstacle simulation is a screening aid only. Actual player
difficulty, perceived fairness, and play time cannot be inferred from its
completion fraction. Do not publish until the application build is verified
and these representative device cases have been exercised.

## First-pass checkpoints (iPhone, normal game rules)

| Levels | Reason |
| --- | --- |
| 1, 5, 6, 10 | Onboarding unchanged, first obstacle, low-margin ordinary field |
| 18, 20, 30, 31 | V2 first introduction and first chapter boundary |
| 40, 42, 46, 48, 51, 60 | Color-gated crystal, low-move legacy fields, mixed encounter and chapter end |
| 73, 80, 84, 85, 90 | Parrot stage relief, low-margin legacy field, longest mixed board and chapter end |
| 91, 110, 113, 120 | Later chapter admission, storm and independent heart rune goal |
| 121, 130, 145, 150, 151 | New chapter boundaries, targeted retests, extended chapter entry |
| 177, 179, 194, 199, 200 | Late combinations, V2 ice, final gate, level 200 endpoint |

All checkpoints use the normal QA level picker with the live level definition,
not the isolated obstacle preview. Disable proprietary analytics or external
network-dependent features for offline comparison. Start each run without
optional boosters, continues or extra moves.

## Record per attempt

- Level ID and device; baseline budget and visible goal counts must match
  `ci/level-balance-v1/calibration.json`.
- Clear, lose, or voluntarily leave; valid moves used; moves remaining;
  no-match/reshuffle events, unusual cascade, freezes, interruptions.
- Verify no move consumed by invalid swap, exact goal credit, correct final
  move behavior, successful continue (+5 for the published offer price) and
  exactly one life debit on a completed loss/voluntary exit.
- Check QA launches without changes to the real campaign, wallet or progress.
  For normal mode, use a clean test account and verify exactly one unlock and
  first-clear reward, no repeat base reward, and chapter transition only
  after the final valid level.

Prioritize 73/80/85 for duration and frustration, 10/42/48/51/84/110/113 for
low screening margins, and 200 for end-of-campaign completeness. Compare
three to five independent ordinary runs per checkpoint before further tuning;
this is a smoke test, not a statistical claim about human pass rates.
Difficulty labels, layouts, save schema and reward rules are unchanged
by the balance stage. Old hard labels should be reviewed separately against
human attempts and game-economy impact before any accepted change.
