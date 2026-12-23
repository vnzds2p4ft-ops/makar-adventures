# AC.25.02: original solid match-3 chips
Four original modeled assets, based on the approved fruit/diamond/leaf shapes and colors. The original 224px field-art URLs now serve frontal renders from the same geometry. Offline pose pack contains 35 actual views per chip. Five Voronoi cuts per model are closed with material-specific caps, eight independent true 3D views per cut. The existing grid, swap, gravity timings and match rules are untouched, with only visual articulation and depth tumbling added.

Rebuild (Blender + Pillow):

```sh
blender -b -t 8 -P chip_models.py -- ./render all
blender -b -t 8 -P chip_models.py -- ./render preview
python pack_chips.py ./render ./field
```
The renderer saves editable .blend files and PNG views. Compact WebP packs are loaded at game asset preparation; optional pack failures restore independent static/legacy fallback. No runtime 3D meshes per cell.

## Playtest correction included
Two ordinary bombs keep their own bomb model upon merging; no synthetic TNT focal illustration. The combined blast radius is unchanged.

## Follow-up playtest notes (not implemented in this stage)
- Try four continuous complete rotations in bonus emergence, retaining smooth takeoff/landing and validating on iPhone before any further acceleration.
- AC.25.03 Phoenix hunting flight: warmer lighter coral to distinguish from strawberry; full sculpted bird unfolding and color pendant; one confident upward wingbeat, head scans left and right while body remains steady, second wingbeat for launch, another for attack, then contact. Fiery launch cross at the four valid cardinal neighbors, and small localized impact fire in the target cell; existing combo payload damage stays unchanged. Check visual distinction on new chips before finalizing coral color.
