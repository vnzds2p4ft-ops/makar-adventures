# Obstacle Harmony 4.0

Approved original 2D visual direction. Integrates after Shell & Honey Production
without changing campaign layouts, hit acceptance, key collection, HP, or goal counts.

- Original archaeological crate frames use identical cell registration (192×192).
  The carrier is the actual existing board piece: hidden at 3 HP, visible at 2/1 HP,
  immovable and excluded from matching until HP reaches zero. The new art is
  deliberately transparent at broken openings. Both legacy and V2 crate layers
  use the same frames. Existing material impact effects remain intact.
- Four lock sprites: bronze, red, blue, green. The underlying piece is hidden so
  the open shackle and frame stay clean; the original key and gravity rules remain.
- Chains and vines are fitted to each approved frontal chip silhouette, at the
  same registered 224×224 coordinate space. Vines have three independent stages.
  Release fades/retracts the exact fitted texture and reveals the next stage;
  fast repeated hits, carrier replacement, reset and reduced motion resolve it
  without duplicate debris. Non-standard bonus carriers retain existing art.
- Ice, honey, shell, other obstacles, chips and bonuses are unchanged.
- Art loads only for active families. Missing art returns to prior visuals.
  The installer stores and validates 23 transparent WebP assets; 257,484 bytes.
  Goal art uses the same registry as the live board.

Source sheets: approved "Археологические ящики и древние замки.png",
"Спрайт-лист цепных и лозовых обвивок.png" and visual review
"Makar_Obstacle_Harmony_4_0_Field.png" (saved project artwork).
