# Makar's Adventures — Level Final QA 1.0

Scope: the live 200-level campaign after Level Onboarding 1.0, without changing any level definition, targets, move allowances, obstacle assets, or economy rules.

## Correction

The previous settled-turn gate allowed a final zero-move turn only for turtles and dinosaur eggs. This skipped other device phases, including vortex pulls and moving platforms/guardians, before the result/continue decision. Every accepted turn must now complete its V2 environmental step and any resulting cascade even when moves are zero. Once all goals are collected, do not start a new device step. The existing pending-turn and epoch guards are retained, including one advancement per valid move and no advancement for an invalid swap.

## Evidence and reproducible gates

- Actual GameScreen preparation path and Match3Board.setup with real field rules and renderer stand-ins: 32 independent initial boards per level, 6,400 boards; 381,952 active cells and 21,248 permanent/temporary voids; 448 vine and 96 treasure-region starts. No initial match, dead opening or invalid hint in this sample.
- The real recovery callback on 200 deliberately dead boards: unchanged goals, move count, held chips and gaps, correct logical/sprite positions after recovery. Recovery is not performed after a terminal outcome.
- V2 final-turn paths on all 105 V2 levels; a real magic-vortex pull and a controlled subsequent matching group exercise the final-move victory path. 95 legacy levels are also checked for configuration consistency.
- Actual counter, campaign and economy receipt path for 200 sequential victories, including chapter boundaries, one-time receipt settlement, practice isolation and restoration from a saved wallet.
- All 59 standalone V2 previews remain isolated from campaign tuning; one-time tutorial dismissal, skip and stale-attempt guard are exercised.
- New independent offline screen: 1,200 sessions (two seeds for each of three policies on each final level), 1,084 within the move allowance, 108 over budget but completed within 48 moves, 8 capped, zero unresolved/dead openings. 200 exact replays checked in the build gate. This is a heuristic model, not a human win rate. The sample alone is not sufficient to recalibrate any level.

## Priority real-device QA

Check levels 17, 20, 46, 73, 77, 80, 113, 134, 157, 188, 200 (previous priority list plus new capped/low outcomes); verify the actual iPhone controls, tutorials, all device animations, performance, last-move cascades and feel. High-priority manual review does not establish these levels are impossible. Full browser/GPU and human testing are still pending.

Build and output verification execute the new regression. No deployment is part of this stage.
