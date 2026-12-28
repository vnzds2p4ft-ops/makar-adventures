# Gameplay Stress 1.0
Beta 6 source reconstructed using the ordinary production overlays. The deterministic
renderer-free harness tests the actual asynchronous queue, Match3Process methods,
LiveSwap reservations and impact planner and legacy obstacle state.

- 120 queue cancellation/restart cases, 100 concurrent reservation/level-epoch changes.
- Four controlled 24/48/72/96-wave cascades, plus one extra device-created wave per run;
  test single start/completion, single device start, no extra move events and a stable board.
- 192 ordered area-bonus pair/mask/origin scenarios, including overlapping mixed obstacle
  footprints and duplicate hits in one logical wave. Vines remain direct-only.
- Injected early refill failure: reproduced before the fix. Wait for all sibling tasks
  to settle on exceptional paths; disable further speculative cascades for the action,
  allow the primary bonus to complete and leave normal work to the ordinary checkpoint.
- Three obsolete fixture contracts updated to current direct-vine, Teleport and victory
  save-recovery behavior. No changes to balance, art, bonus recipes or timings.

Integrate the regression into prebuild and build-output checks. This is not a real-device
render benchmark: FPS, frame time, heap, thermal load and GPU require an iPhone profile.
