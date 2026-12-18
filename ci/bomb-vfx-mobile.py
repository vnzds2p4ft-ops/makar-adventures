"""Create smaller runtime derivatives from the already installed approved bomb.
The installer and canonical PNG archive remain untouched. Keep all frame names,
positions, alpha channel, aspect ratios and sequence timing.
"""
from pathlib import Path
from PIL import Image
import sys

GROUPS = {
    "rotation": (8, 512, 256), "fuse": (8, 512, 256),
    "charge": (8, 512, 256), "explosion": (12, 512, 384),
    "shockwave": (8, 512, 384), "sparks": (6, 256, 128),
    "smoke": (8, 512, 384),
}
atlas = Path(sys.argv[1])
frames = [(atlas / f"bomb-{group}-{i:02d}.png", original, mobile)
          for group, (count, original, mobile) in GROUPS.items()
          for i in range(count)]
# Validate the complete sequence before writing; absent archive should not fail
# unmodified historical build variants.
if not any(f.exists() for f, _, _ in frames):
    print("Bomb mobile VFX: approved archive not installed; skipped.")
    sys.exit(0)
for f, orig, mobile in frames:
    if not f.is_file():
        raise RuntimeError(f"Incomplete bomb VFX sequence: {f.name}")
    with Image.open(f) as im:
        if im.mode != "RGBA" or im.size not in ((orig, orig), (mobile, mobile)):
            raise RuntimeError(f"Unexpected bomb frame: {f.name} {im.mode} {im.size}")
for f, orig, mobile in frames:
    with Image.open(f) as im:
        if im.size == (mobile, mobile):
            continue
        out = im.resize((mobile, mobile), Image.Resampling.LANCZOS)
        # Preserve straight RGBA and fixed canvas; do not crop or change anchors.
        assert out.mode == "RGBA" and out.size == (mobile, mobile)
        tmp = f.with_suffix(".mobile.tmp")
        out.save(tmp, format="PNG", optimize=True)
    tmp.replace(f)
original_bytes = sum(orig * orig * 4 for _, orig, _ in frames)
mobile_bytes = sum(mobile * mobile * 4 for _, _, mobile in frames)
print(f"Bomb mobile VFX: {len(frames)} frames, RGBA budget {original_bytes/1048576:.2f} -> {mobile_bytes/1048576:.2f} MiB; original artwork and timing unchanged.")
