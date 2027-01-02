# Bonus FX 2.0 — bomb and TNT

Original Makar’s Adventures V4 effects using the existing approved art atlas.
There are separate visual profiles for bomb, TNT, bomb+bomb, bomb+TNT and
TNT+TNT. A compact hot core, rolling fire lobes, thin synchronized pressure
bands, bounded embers and faint smoke replace the large opaque overlay.
The pressure and fire are clipped to the actual target cells, including holes
and board edges. Nearby idle surviving pieces receive only a local visual
impulse. Overlapping detonations preserve their ignition and pressure while
degrading secondary particles; reduced motion has a quiet light and ring.
Damage zones, hit scheduling, logic and input locks are unchanged.

Install through ci/beta7-visual-polish.mjs. The regression exercises all five
profiles, exact masks, overlap budgets, cleanup, reduced motion, dispatch,
and neighbour responses. An offline canvas sampler using existing art was
used for visual tuning; live GPU and physical iPhone review are still needed.
Staging only; do not deploy.
