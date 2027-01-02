# Scarab Formation V1
Fix: the active V8 Scarab renderer ignored the departure stations already calculated by the board, making simultaneous 3D scarabs take off, hover and scan in the same place.

- Same-frame launches now have dedicated fitted scarab lanes, independently of the old Phoenix fallback.
- Two scarabs fan left/right. Three to five use spaced staggered rows. Larger batches receive a bounded grid and greedy assignment.
- Scale adapts to field width/height and actual V8 silhouette; local scan remains inside each lane. Legacy single-scarab flight is bit-for-bit unchanged.
- The existing departure stagger, number of wing beats, target reservation, contact clock, exact target coordinates, damage and combo counts are retained, including five assigned flights for the existing double aqua combo.
- Reduced motion retains its original time with a small separated path for groups; trail and cargo ownership, epoch cancellation and cleanup remain intact.

Regression: 640 formation layouts across various field dimensions and edge origins, actual atlas alpha rectangles over the shared hover window, exact previous landing clock, actual board collection and primary renderer handoff, canceled flight cleanup, solo pose equality, and production bundle presence. Preview samples actual motion and V8 atlases; it is not a live capture. Device visual and latency QA remain to be done before publishing.
