# GAME DESIGN BRIEF — 252: JUNGLE DASH LEGENDS

- **Registry ID:** `252-jungle-dash-legends`
- **Genre:** Platformer & Runner
- **Status:** `PLANNED` (Phase 2 Flagship Build Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Precision Action Platformer

## 1. Gameplay Loop
Traverse 30 dense rainforest & canyon ruin stages as a nimble treasure-hunter. Leap between canopy branches, swing/dash past thorn briars and swinging pendulum blades, collect Sun Artifacts, and reach the Sacred Totem before the timer runs out.

## 2. Visual Identity & Art Direction
Rich tropical daylight & twilight ruins: layered bamboo/fern silhouettes, waterfall mist, carved stone totems, and golden artifact glows.

## 3. Characters / Entities
- **Runner (Kael):** Articulated explorer with headband trail, wall-slide/ledge-vault pose, sprint cycle, and artifact magnet aura.
- **Hazards:** Thorn pits, swinging stone pendulums, collapsing log bridges, and jungle wasps.

## 4. Environments & Lighting
- **4 Rainforest Zones (30 Stages):** Bamboo Canopy, Waterfall Ravine, Sunken Idol Swamp, Jaguar Citadel.

## 5. Maps / Levels / Stages (30 Stages)
- 30 precision platformer stages scaling obstacle rhythm, verticality, artifact count, and par completion times.

## 6. Core Mechanics & Physics
- Horizontal run control (`A`/`D`), variable jump + double jump (`W`/`Space`), dash (`Shift`), wall/ledge recovery, and artifact combo multiplier.

## 7. Controls
- `A` / `D` or `Left` / `Right`: Run | `W` / `Up` / `Space`: Jump / Double Jump | `S` / `Down`: Slide / Fast Fall | `Shift`: Dash | `R`: Restart.

## 8. Animations & VFX
- Leaf scatter on sprint/land, waterfall spray, dash afterimage, and golden totem activation beam.

## 9. Sound & Audio Design
- Jungle drum beat accents, leaf-crunch footsteps, artifact chime, trap clang, and stage victory horn.

## 10. UI & HUD
- Hearts (`3`), Artifacts (`X/Y`), Stage distance/progress bar, Combo multiplier, and Score.

## 11. Progression & Persistence
- 30 stages with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D parallax foliage & particles scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS deterministic platforming and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying horizontal movement, jump, hazard collision, artifact scoring, goal completion, restart, and `destroy()`.
