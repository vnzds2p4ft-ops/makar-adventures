# AC.25.10 — Obstacle System 2.1
Four original new obstacle families on isolated QA boards. No campaign changes, no deployment.
- Gem chest: three sockets show charge progress. Adjacent group of the indicated chip color or direct bonus impact fills one socket, one per event. Opens on third hit and counts one goal.
- Sealed amphora: 1–3 visible clay seals. Adjacent group of any color or direct bonus removes a seal, then the vessel.
- Magic crystal: three charge sockets; only adjacent groups of the indicated color charge it. Direct bonus impacts do not charge it, and the phoenix does not prioritize it. Third valid charge collects one crystal.
- Sand: 1–2 visually distinct ground layers below the real chip; same-cell match or bonus clears one layer, never blocks movement.
Color badges use the actual live chip art, including its silhouette; wrong color does not progress and the badge pulses without consuming another goal. The final chest and crystal stages fade after opening/collection.
QA modes: chest, amphora, crystal, sand, mixed2 (existing modes remain).
Original Blender source and 37 registered stages, one transparent 1568×980 WebP atlas; loaded only on new test boards. No new assets loaded during hits. Reduced-effects mode keeps state and goal credits without extra transitions.
AC.25.09 lint remediation: unused cell helper removed. Existing regression extended, not replaced in scope.
Real-device acceptance still required before adding objects to actual campaign levels.
