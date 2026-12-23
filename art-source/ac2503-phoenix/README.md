# AC.25.03 — Phoenix Hunter
Original sculpted golden phoenix with 3D torso, tail, neck/head, hooked beak,
large feather fans with independent shoulder/elbow joints, and a real necklace.
The compact resting bird remains the same approved silhouette; its two solid enamel
materials have been recolored to warm peach-coral and deep aquamarine.
The Blender file is an editable model. The Python renderer controls all 80 unique
joint poses: 20 unfold/lift, 24 stationary head scan, 36 flight (two broad wingbeats)
and dive, separately rendered for both pendant colors. No composite flat wing
texture is used in the normal flight. The game uses compact pre-rendered WebP
atlases, not a per-cell real-time WebGL mesh; model-load failures preserve the
former illustration and reduced-motion mode preserves the simple icon.
Source and targets retain the existing logic and reserved landing positions.

Rebuild:
```sh
blender -b -t 8 -P hunter_models.py -- ./render flight
# The AC.25.01B render source has both original folded bird .blend models.
blender -b -t 8 -P recolor_orbs.py -- ../ac2501b-bonuses/render ./render
python pack_hunter.py ./render ./bonuses
```
The launch fire only covers the exact four valid cardinal neighbours and origin;
the contact fire is limited to the attacked tile, separate from combo payload damage.
Check iPhone frame pacing and visual size in the combined AC.25 release before promotion.
