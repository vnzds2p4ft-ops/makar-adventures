# Makar's Adventures — Level Onboarding 1.0

An optional, one-time campaign onboarding layer on the actual board. No campaign layouts, move allowances, goals, seeds, obstacle mechanics, economy, or art assets are changed.

- Ten basic lessons, including an explicit TNT lesson. Recipes use existing chip and bonus textures; the first swap has a small diagram.
- Eleven legacy cards cover twelve obstacle kinds; forty-seven cards cover the production V2 encounters. Cards are attached to the actual introductions, not to overwritten older level definitions.
- The level 54 combined lesson acknowledges both obstacles independently. Existing save keys remain compatible; completed levels and QA/practice boards do not show introductions.
- Color-dependent illustrations read the active field (including the three required altar colors). Obstacles use existing game art.
- First-move recipes are preferred only when a legal opportunity actually exists. The normal fallback remains legal; no forced rearrangement or automatic move. Skip disables the first-move guidance.

Regression: all 200 campaign definitions retained; 2,462 assertions, 144 verified legal on-board hints, including 65 cases where an available exact bonus recipe was selected. The build pipeline runs these checks before build and after output. Real-device visual/touch QA remains necessary.
