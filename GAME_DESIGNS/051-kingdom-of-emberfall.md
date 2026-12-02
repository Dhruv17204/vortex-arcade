# GAME DESIGN BRIEF — 051: KINGDOM OF EMBERFALL

- **Registry ID:** `051-kingdom-of-emberfall`
- **Genre:** Action & Adventure
- **Status:** `PLANNED` (Phase 2 Flagship Build Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Action RPG Engine

## 1. Gameplay Loop
Top-down / 2.5D action-adventure across 30 stages of the fallen Emberfall realm. Players control a royal knight-errant wielding a blade and ember dash, battling corrupted golems, shadow archers, and dungeon bosses while collecting Sun Relics and unlocking portal gates.

## 2. Visual Identity & Art Direction
Rich storybook fantasy palette: mossy stone citadels, glowing amber braziers, sunlit forest clearings, and volcanic obsidian keeps—distinct from neon arcade aesthetics.

## 3. Characters / Entities
- **Hero (Sir Caelan):** Articulated knight with cape sway, shield, sword swing arc, dash afterimage, and hit flash.
- **Enemies:** Ember Slimes, Iron Sentinels, Shadow Crossbowmen, and Stage Bosses (Ash Wyrm, Obsidian Warden).

## 4. Environments & Lighting
- **5 Realms (30 Stages):** Sunlit Courtyard, Sunken Ruins, Whispering Woods, Frostspire Keep, Emberfall Citadel.

## 5. Maps / Levels / Stages (30 Stages)
- 30 handcrafted/seeded arena-dungeon stages with destructible crates, spike traps, healing shrines, relic chests, and boss encounters every 5th stage.

## 6. Core Mechanics & Physics
- 8-directional movement, directional melee combo slash, invulnerability-frame (`i-frame`) Ember Dash, stamina/cooldown management, knockback physics, and enemy telegraphed attacks.

## 7. Controls
- `WASD` / `Arrows`: Move | `Space` / `Left Click`: Sword Attack | `Shift` / `Right Click`: Ember Dash | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Weapon slash arcs, directional knockback, floating damage numbers, relic pickup bursts, and boss phase shockwaves.

## 9. Sound & Audio Design
- Sword whoosh, metallic hit impact, dash burst, relic chime, and stage clear fanfare via Web Audio.

## 10. UI & HUD
- Health hearts/bar, Dash cooldown pip, Relics collected (`X/Y`), Stage number, and Score.

## 11. Progression & Persistence
- 30-stage progression with 1–3 stars based on clear HP & relic completion.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D character/tile rendering scaled by `QUALITY_PROFILES` particle counts.

## 13. Performance Targets
- 60 FPS with >= 25 active entities and zero memory leaks on `destroy()`.

## 14. Acceptance Tests
- Automated test verifying movement, attack hit detection, enemy AI damage, relic collection, stage completion, pause/resume, restart, and cleanup.
