# Makar’s Adventures — Author Map 1.0
Original map resources for the approved Atlantis concept (built-in image generation). Not yet connected to the runtime or deployed.

- `atlantis/atlantis-01.jpg`: winding sandstone lagoon bridge (levels 1–10).
- `atlantis/atlantis-02.jpg`: waterfall terraces and columns (levels 11–20).
- `atlantis/atlantis-03.jpg`: approach to the Atlantis temple (levels 21–30).
- `ui/*.webp`: 12 individually isolated, lossless transparent UI sprites; all numbers, earned stars, difficulty and lock overlays are runtime state, not embedded artwork.
- `manifest.json`: original-resolution dimensions, SHA-256 checksums, and 30 normalized road registrations. Render segments in reverse order in a vertical scroller, starting at the unlocked level; use a deliberate transition between sections until the seams are fitted in the real layout. Existing save/state/route logic must remain authoritative.

Art brief: cinematic, sunny richly detailed original 3D fantasy Atlantis consistent with the approved splash/Home; warm sandstone, turquoise lagoon, tropical vegetation; continuous broad winding road, annotations as separate elements. The UI atlas includes three difficulty medallions, locked medallion, current ring and pointer, full and empty stars, lock and compass/reward/diary buttons. No baked-in numbers or text. Full-size opaque environments are high-quality 4:4:4 JPEG (PSNR over 40 dB); sprite WebP alpha is lossless after removing isolated low-alpha atlas noise.
