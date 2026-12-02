# GAME DESIGN BRIEF — 201: STARFALL COMMAND

- **Registry ID:** `201-starfall-command`
- **Genre:** Shooting & Survival
- **Status:** `PLANNED` (Phase 2 Flagship Build Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Tactical Twin-Stick Space Defense

## 1. Gameplay Loop
Defend an orbital mining colony against escalating alien waves across 30 campaign sectors. Pilot a responsive starfighter/gunship, aim and fire primary pulse cannons, deploy orbital shields/EMP blasts, collect Scrap Cores from destroyed raiders, and upgrade weapon tiers mid-run.

## 2. Visual Identity & Art Direction
Deep-space cinematic sci-fi: sunlit nebula horizons, metallic colony domes, glowing plasma bolts, hull sparks, and crisp tactical HUD reticles.

## 3. Characters / Craft
- **Vanguard Interceptor:** Sculpted twin-wing starfighter with thruster plumes, wingtip cannons, directional bank tilt, and shield bubble.
- **Alien Raiders:** Scout Drones, Shielded Bombers, Plasma Lancers, and Dreadnought Bosses every 5th stage.

## 4. Environments & Lighting
- **5 Orbital Sectors (30 Stages):** Kepler Belt, Crimson Nebula, Ice Asteroid Ring, Solar Flare Perimeter, Omega Rift.

## 5. Maps / Levels / Stages (30 Stages)
- 30 wave-based defense stages scaling enemy formation patterns, asteroid hazards, colony HP, and boss encounters.

## 6. Core Mechanics & Physics
- 360-degree mouse or auto-target aiming, twin-stick movement, rapid-fire pulse + rechargeable EMP Nova (`Space`), scrap-core pickups for weapon spread/fire-rate upgrades, and colony integrity protection.

## 7. Controls
- `WASD` / `Arrows`: Thruster Move | `Mouse` / `J`: Aim & Fire | `Space`: EMP Shockwave | `1/2/3`: Upgrade Weapon | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Thruster exhaust trails, muzzle flashes, plasma bolt impacts, multi-stage hull explosions, and EMP shockwave rings.

## 9. Sound & Audio Design
- Crisp laser pulse, heavy plasma explosion, shield impact, EMP bass drop, and wave clear chime.

## 10. UI & HUD
- Ship Hull & Shield bars, Colony Integrity %, Wave progress (`WAVE X/Y`), Scrap Cores, and Weapon Tier badge.

## 11. Progression & Persistence
- 30 sector stages with 1–3 stars based on Colony Integrity remaining.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D starfield parallax & particle pools scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS with 50+ simultaneous projectiles/enemies and zero leaked listeners.

## 14. Acceptance Tests
- Automated test verifying ship movement, projectile firing & enemy destruction, wave progression, colony damage/game-over, stage completion, restart, and `destroy()`.
