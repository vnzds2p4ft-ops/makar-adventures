# Parallel Gameplay 2.1 — guarded devices

- Static mode from 2.0 is unchanged. Guarded mode is opt-in per starting V2 field; unknown or linked/global devices remain exclusive.
- Up to three accepted manual actions per guarded batch. Before the first action the adapter snapshots conservative source, neighbor, movement and hazard footprints. Independent known impact plans can enter; intersecting or ambiguous plans wait for normal processing.
- Guarded primary/secondary impacts settle first, with global gravity exclusive. Then one environmental ticket per accepted paid move is drained in sequence, including all movement-created cascades and the egg phase before another ticket. This is a batch timeline, not a claim of identical intermediate states to strictly serial user play.
- Winning stops queued environmental actions; reset/finish clears stale tickets. Loss still drains accepted moves.
- Original V2 test formerly asserted boolean coalescing of two beginTurn calls; the new test instead asserts distinct environmental ticks and checkpoint continuation.
- Campaign first 200: 42 static + 26 guarded of 105 V2 encounters satisfy field-kind eligibility. Actual action admission remains dependent on the active footprint, legacy obstacles, moves and lifecycle.
- This overlay does not resize the existing 7-column × 9-row board or alter approved artwork. A 9×11 board requires separate level/mask and device-coordinate migration.
