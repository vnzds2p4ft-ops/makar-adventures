# AC.25.01B: original rigid bonus models
Six independent solid models: horizontal and vertical golden spears, coral and aquamarine folded Phoenixes, purple galaxy sphere, and orange TNT barrel with extruded text and braided wick. Each rotates through 96 genuine camera views. The approved bomb model is unchanged.

Rebuild with Blender and Pillow:

```sh
blender -b -t 8 -P make_models.py -- ./render
python pack_models.py ./render ./bonuses
```
The renderer saves editable compressed .blend files and PNG frames for each model; the source generator is authoritative. The TNT font uses DejaVu Sans Bold. All materials, lighting, geometry and UV galaxy are original procedural/modelled artwork. Runtime packs are 112px RGBA, 12 columns by 8 rows, 2px gutters, no optical morph or frame blending. The existing flight and damage effects are unchanged.
