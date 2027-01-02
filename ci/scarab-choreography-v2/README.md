# Scarab Choreography V2
Refines the original user's V8 flight models and V1 formation after visual review.

- Same-frame grouped scarabs begin together; the first 14/60 s are a separate lateral departure (left/right for a pair, diagonal fan for multiple rows). The actual original V8 unfold and side-facing poses 0–22 are used, mirrored for leftward travel and oriented in the direction of the flight.
- Only after the lateral destination is reached, actual native frames 22–36 turn toward the viewer, followed by the existing orbit and scan. Position is stable during this turn. No camera growth during the split.
- Camera scale is intentionally about 20% lower: solo 1.78→1.42 at hover and pair 1.62→1.30; larger groups 1.40→1.14. Small fields still use fitted scale. The height used for the shadow is also lower. Idle/on-board models and actual contact targets remain unchanged.
- To start visual departures together without moving the calculated hit deadlines, the existing departure stagger is retained as a target-lock hold before each attack. Reduced motion, legacy art fallback, reserved targets and combo counts are unchanged.
- Source/time, actual V8 alpha bounds, 640 formation layouts, synchronized first frames, side-facing and front-facing phase ordering, five-scarab board handoff, actual playback and disposal tested. Production output checked. Preview is sampled asset compositing, not live device capture; physical iPhone review remains pending.
