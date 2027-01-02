# Obstacle FX 2.0 — V4 field
Original cosmetic-only material response across the legacy and expanded obstacle layers.
- 72 unique obstacle identifiers (including retained legacy identifiers), 10 material families. No level, HP, matching, goal, reward, input or gravity changes.
- Synchronized to the actual damage result, with shorter/lower-strength partial contacts and a clear final break. Small directional edge glints; generic fallback fragments are material-shaped and compact. Authored ice, vines, chain wraps, organic fall, shell/honey, sand, crystal, amphora, crates, elemental textures, rewards and devices retain their bespoke effects.
- Contacts do not wait on promises, timers or animation completion. Per layer maximum 24 contacts, 10 detailed bursts, 6 fragments per final burst and 3 per partial burst; when saturated, recycle oldest contacts and omit optional debris. Reduced-motion mode uses a short stationary accent. All graphics recycled or destroyed on teardown.
- Test: `cd puzzling-potions && npm run test:obstacle-fx-v2`. Installer is appended to the existing visual-polish chain, idempotent.
- No deployment. Native-device visual and sustained frame-rate acceptance remain pending.
