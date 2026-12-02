# GAME DESIGN BRIEF — 452: HELIX DROP INFINITY

- **Registry ID:** `452-helix-drop-infinity`
- **Legacy ID:** `helix-drop`
- **Genre:** Casual & Arcade
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D 3D-Projected Helix Tower Engine

## 1. Gameplay Loop
Rotate a towering multi-ring helix spire (`A`/`D` or `Mouse`) so a bouncing sphere drops cleanly through open platform gaps across 30 tower stages. Chain 3+ consecutive gap drops to ignite Fireball Smash Mode, shattering even hazard platforms on impact until reaching the Finish Pedestal.

## 2. Visual Identity & Art Direction
Glossy minimalist architectural tower: sunlit gradient sky, crisp shaded ring segments with 3D perspective depth, contrasting danger wedges, and vibrant paint-splat bounce trails.

## 3. Characters / Objects
- **Bouncing Sphere:** Glossy metallic/ceramic ball with squash-and-stretch bounce, Fireball aura trail when smashing through 3+ floors, and paint splash decals.

## 4. Environments & Lighting
- **4 Tower Palettes (30 Stages):** Coral Sky Tower, Cobalt Minimalist Spire, Sunset Gold Helix, Obsidian Core.

## 5. Maps / Levels / Stages (30 Stages)
- 30 towers scaling ring count (`15` to `45` floors), gap narrowness, moving hazard wedges, and bounce speed.

## 6. Core Mechanics & Physics
- Gravity & elastic bounce physics, smooth angular tower rotation (`A`/`D` or pointer drag), Fireball Smash streak (`combo >= 3`), hazard wedge shatter vs. game-over check, and floor progress tracking.

## 7. Controls
- `A` / `D` or `Left` / `Right` or `Mouse Drag`: Rotate Helix Tower | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Ball squash-and-stretch on impact, paint splash decals on rings, Fireball ember trail, and full-ring shatter explosion when smashing.

## 9. Sound & Audio Design
- Marimba-like bounce pop (pitch rises with combo), ring shatter crunch, hazard buzz, and finish chime.

## 10. UI & HUD
- Floor Progress bar (`FLOOR X / Y`), Fireball Streak meter, and Score.

## 11. Progression & Persistence
- 30 tower stages with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D perspective rings & shatter shards scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS smooth rotation & bounce physics with clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying tower rotation, gap drop progression, Fireball Smash mode, hazard collision game-over, finish pedestal win, restart, and `destroy()`.
