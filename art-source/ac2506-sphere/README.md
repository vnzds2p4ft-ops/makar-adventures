# AC.25.06 — galaxy sphere
Original Makar's Adventures model adapted from the existing AC.25.01B sphere.
The same studio, UV galaxy, and orbit geometry are preserved. The globe diameter
now has clearance for 202/156 uniform growth to the stationary gold ring.
The 96-view runtime atlas and five aligned 256px layers are rendered from this
model; the two hemispheres share the same centre and size, and the ring has
front/back geometry for correct occlusion. No live mesh rendering is required
on mobile.

Reproduce with Blender and Pillow:
```sh
blender -b sphere-2506.blend -t 8 -P render_sphere.py -- /tmp/sphere-render
python pack_sphere.py /tmp/sphere-render /tmp/sphere-art
```
The renderer re-saves the source model in its output directory. The packer checks
the actual alpha-defined diameters and writes a manifest with file hashes.
