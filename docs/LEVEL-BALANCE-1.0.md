# Level Balance 1.0

Baseline: Beta 6, Economy 1.0 (f11e34dfa779dc804dadef1aebd6434bccc3b67b).

## Scope

Fixed, individualized level profiles for IDs 1–200. Existing campaign geometry,
goals, obstacle identity, chapters, progression and economy are retained, except
for explicitly calibrated chip-goal quantities and two color-gated parrot
encounters (73 and 80). Levels 1–5 keep their move budgets. No player-dependent
difficulty, purchase requirement, or change to isolated obstacle previews.

The installer runs after the previous overlays and applies balance to the
resolved live level, including the 105 V2 encounter fields. Baseline guards
detect unexpected source drift. A custom level (ID 0) is not calibrated.
The historical campaign definition and earlier audit fixtures remain intact.

## Calibration and verification

- 200 explicit profiles, 168 adjusted move budgets (136 reduced, 32 increased),
  15 adjusted chip-goal quantities, and two targeted parrot-stage refinements.
- The offline probe uses the recovered campaign rules, real match utility and
  obstacle state/field logic, with simplified special activation and sequential
  effects. It is a deterministic seeded screening model, not a full browser
  gameplay simulation, and not a human win-rate measurement.
- Training and initial holdout: 3,200 + 3,200 trials. Follow-up: 224 flagged-level
  trials, 64 parrot refinement trials, and 80 independent final parrot trials.
- Final selected per-level holdout/refinement verification: 3,254 / 3,344
  completed within their configured moves; no capped/unresolved trials.
  These are model outcomes; the chosen per-level targets are engineering
  starting points requiring real playtesting.
- The local regression checks all 200 historical definition hashes, 105 V2 field
  inputs, exact goal identity and intended goal/obstacle adjustments, bounds,
  preview isolation, nonmutation, and the MakarLevel move/goal/outcome contract.
- Full project build, browser/device playtesting, and cloud replay integration
  remain unverified. This stage does not change the server replay service.

## Files

`calibration.json` is the editable fixed per-level plan;
`evidence.json` preserves baseline identities and per-level screening evidence.
`LevelBalanceV1.ts` is the generated runtime table.
`probe.cjs`, `calibrate.py`, and `generate.py` support offline screening and
regeneration from reconstructed baseline inputs and trial results. The
`install.mjs` overlay includes the regression in the prebuild chain.

No deployment is requested as part of this stage.
