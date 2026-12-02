# GAME DESIGN BRIEF — 202: ZOMBIE OUTBREAK CITY

- **Registry ID:** `202-zombie-outbreak-city`
- **Legacy ID:** `zombie-survival`
- **Genre:** Shooting & Survival
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Top-Down Tactical Survival Shooter

## 1. Gameplay Loop
Survive infected quarantine zones across 30 city districts. Move tactically through street barricades, aim 360° with mouse/keyboard, switch between Pistol, Shotgun, and Assault Rifle, reload, collect ammo/medkits, and eliminate all outbreak waves to evacuate.

## 2. Visual Identity & Art Direction
Gritty urban quarantine aesthetic: cracked asphalt streets, abandoned vehicles, emergency flares, flashlight cone illumination, and high-contrast muzzle flashes.

## 3. Characters / Entities
- **Survivor:** Proportional top-down tactical operative with dual-arm weapon pose, muzzle kickback, and flashlight beam.
- **Infected:** Shamblers, Sprint Runners, Armored Brutes, and Toxic Spitters.

## 4. Environments & Lighting
- **4 Quarantine Districts (30 Stages):** Downtown Crosswalk, Metro Plaza, Hospital Courtyard, Harbor Extraction Dock.

## 5. Maps / Levels / Stages (30 Stages)
- 30 wave-survival stages scaling zombie archetypes, horde size, barricade layouts, and extraction timer/kill quotas.

## 6. Core Mechanics & Physics
- Line-of-sight bullet ray/projectile collision, weapon spread & knockback, magazine ammo + reload (`E`/`Shift`), medkit/ammo drops, and solid obstacle cover.

## 7. Controls
- `WASD` / `Arrows`: Move | `Mouse` / `Space`: Aim & Fire | `1/2/3`: Switch Weapon | `E`: Reload | `R`: Restart | `P`: Pause.

## 8. Animations & VFX
- Muzzle flash light cone, brass shell ejections, hit impact bursts, grenade/barrel explosions, and damage vignette.

## 9. Sound & Audio Design
- Distinct firearm reports (pistol/shotgun/rifle), reload click, zombie growl/hit, medkit pickup, and extraction horn.

## 10. UI & HUD
- Survivor HP bar, Active Weapon & Ammo (`MAG / RESERVE`), Wave / Remaining Infected counter, and Score.

## 11. Progression & Persistence
- 30 districts with 1–3 star survival ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D lighting cone & particle density scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS with 40+ active zombies and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying movement, firing & zombie elimination, player damage/game-over, wave clear/stage win, restart, and `destroy()`.
