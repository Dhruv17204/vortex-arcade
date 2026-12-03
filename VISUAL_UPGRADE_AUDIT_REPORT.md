# Vortex Arcade 2.0 — Visual Quality Audit & Prioritized Upgrade Plan

## 1. Repository & Architecture Inspection Summary
- **Platform:** Vortex Arcade 2.0 (`index.html`, `src/main.js`, `src/style.css`, `src/ui/v2-artwork.js`).
- **Games Audited:** All **200** modular games in `src/games-v2/` (`51` 3D WebGL via `BaseThreeGame` + `three-kit.js`, `149` 2D Canvas via `BaseCanvas2DGame` + `canvas2d-base.js`).
- **Test Browsers Verified on Host:**
  - Desktop Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`)
  - Desktop Microsoft Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`)
  - Mobile Chrome Viewport/Touch/DPR Emulation via CDP (`390×844` / `412×915`)
  - *Unavailable on Host:* Mozilla Firefox, physical Android device, and iOS/macOS Safari (not claimed or simulated).

## 2. Priority 1 Findings — Duplicated & Generic Thumbnails
In `src/ui/v2-artwork.js`, `drawV2Cover()` previously routed all 200 games through **only 10 shared genre branches** (with `PLA-001` & `ADV-001` sharing `drawDailySkyIslandsCover`). Consequently:
- Every Racing game drew the same highway car silhouette;
- Every Puzzle game drew 6 identical rounded squares;
- Every Sports game drew a single sphere over a white line;
- Thumbnails failed to reflect game-specific mechanics (pinball tables, knife wheels, sushi belts, railway tracks, solar habitats, ant colonies, tug of war, kart tag, paper origami knights, slime wall-slings, etc.).

**Resolution (Priority 1):** Replace the 10 generic templates with per-game motif descriptors mapped across all 200 entries in `GAME_CATALOGUE_200.json`, giving every single game unique biome lighting, hero focal geometry/sprites, and gameplay props matching its actual implementation.

## 3. Code & Visual Richness Audit by Genre (Before Upgrades)
| Genre | Total | 3D WebGL | 2D Canvas | Lacking Particles/Gradient FX | Avg Lines |
|---|---:|---:|---:|---:|---:|
| Racing & Driving | 20 | 12 | 8 | 13 / 20 | 134 |
| Action & Adventure | 20 | 7 | 13 | 13 / 20 | 131 |
| Puzzle & Brain | 20 | 2 | 18 | 18 / 20 | 114 |
| Sports & Competition | 20 | 8 | 12 | 20 / 20 | 106 |
| Shooting & Survival | 20 | 6 | 14 | 16 / 20 | 72 |
| Platformer & Runner | 20 | 2 | 18 | 18 / 20 | 63 |
| Simulation & Management | 20 | 4 | 16 | 17 / 20 | 52 |
| Strategy & Tower Defense | 20 | 2 | 18 | 19 / 20 | 49 |
| Multiplayer & Party | 20 | 4 | 16 | 19 / 20 | 46 |
| Casual & Arcade | 20 | 4 | 16 | 17 / 20 | 43 |
| **Total** | **200** | **51** | **149** | **170 / 200** | — |

## 4. Priority 2 — 10 Most Visually Weak Games Selected as Upgrade Benchmark
1. **`MUL-013` — Tug of War: Giants** (`2D`, 30 lines): Two flat rectangles on an untextured dark grey canvas pulling a straight line; needs colosseum stadium crowd/lights, animated pulling titans with straining arms/dust clouds, braided rope tension glow, mud pit gauge, and sand particles.
2. **`SIM-011` — Pixel Forge Tycoon** (`2D`, 31 lines): Single dark grey box with purple progress rectangle; needs sunlit indie studio office interior, animated desks/monitors/developers typing, arcade cabinets, floating `$` / hype particles, and glossy release celebration effects.
3. **`MUL-010` — Castle Builders Duel** (`2D`, 31 lines): Stacked flat cyan/red rectangles against solid `#090d16`; needs medieval twilight valley parallax backdrop, crenellated stone masonry blocks with mortar/windows/banners, floating build crane/magic aura, and crumble/spark FX on sabotage.
4. **`PLA-005` — Neon Parkour: Overdrive** (`2D`, 33 lines): Static purple/cyan boxes on flat grey ground; needs scrolling cyberpunk skyline parallax, animated sprinting/sliding runner with scarf/afterimage trail, neon vault barriers, laser finish arch, and speed particles.
5. **`PLA-010` — Slime Bounce Odyssey** (`2D`, 33 lines): Green circle stuck on flat walls inside solid `#0f291e`; needs subterranean bioluminescent cavern parallax, crystalline platforms, squash-and-stretch glossy slime with eyes & drip particles, dotted aim trajectory arc, and golden crown shrine goal.
6. **`CAS-009` — Pinata Smash** (`2D`, 33 lines): Pink square hanging on straight grey line; needs festive fiesta bunting sky & park lanterns, colourful fringed donkey/star pinata sprite, sweeping wooden bat arc with hitstop shake, and multicolor candy/confetti burst particles.
7. **`PLA-009` — Magnet Boots: Orbit** (`2D`, 34 lines): Cyan square teleporting between flat floor/ceiling bars; needs deep-space starfield nebula + sci-fi station corridor panels, magnetized astronaut sprite with glowing polarity boots, animated plasma saws/hazards, polarity field lightning bolts, and green airlock portal.
8. **`CAS-011` — Orchard Merge Crate** (`2D`, 34 lines): Solid purple background + outline box + red/yellow circles; needs sunlit wooden orchard barn backdrop, slatted timber crate with hay, detailed multi-tier illustrated fruits (cherry, orange, apple, melon, golden pineapple) with faces/leaves, aim guide, and juicy splash merges.
9. **`PLA-008` — Paper Knight** (`2D`, 35 lines): Solid beige rectangle sliding under 2 brown rectangles; needs origami parchment sketchbook world (textured paper grain, hand-drawn hills/castles), articulated folded knight sprite with cape/creases & origami flatten morph, wind draft ribbons, and ink/confetti effects.
10. **`MUL-009` — Kart Tag Arena** (`2D`, 35 lines): Two flat `32×24` rectangles on plain `#0f172a`; needs textured go-kart speedway asphalt with kerbs & tire stacks, rotating/steered go-kart sprites with wheels/driver helmets & crown indicator for target/tagger, speed boost flames, and bumper spark explosions.

## 5. Priority 3 — Visual Quality Standards per Genre
Shared foundations:
- **2D Engine Standard (`src/shared/v2/visual-fx.js` + `canvas2d-base.js`):** Procedural particle bursts/trails, floating score/impact text, screen shake, multi-layer parallax skies/biomes, glossy glass HUD bar (`drawGlassHud`), bevel/metal/wood/stone primitives, articulated characters & sprites.
- **3D Engine Standard (`src/shared/v2/three-kit.js` + `racing-base.js`):** Procedural `CanvasTexture` surfaces (tarmac, turf, stone, sci-fi paneling, water, parquet, brushed metal), detailed multi-part vehicles (rotating wheels, headlights, spoilers, brake strips), animated character/unit/ship/building kits, multi-light warm/cool rim lighting, contact shadows, and 3D particle pools — with full GPU disposal on exit.
