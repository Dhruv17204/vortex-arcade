# GAME DESIGN BRIEF — 351: KINGDOM TOWER GUARDIANS

- **Registry ID:** `351-kingdom-tower-guardians`
- **Legacy ID:** `tower-defense-kingdom`
- **Genre:** Strategy & Tower Defense
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Tactical Tower Defense

## 1. Gameplay Loop
Defend the royal citadel across 30 winding campaign maps. Spend Gold to construct and upgrade Archer, Mage, Cannon, and Frost towers along strategic choke points, command a Hero Guardian ability, and repel all invading orc/goblin/dragon waves without losing Citadel Lives.

## 2. Visual Identity & Art Direction
Classic high-fantasy tabletop battleground: lush meadows, cobblestone road paths, stone battlements, distinct tower silhouettes, and crisp spell/cannon VFX.

## 3. Characters / Units
- **Towers:** Archer Watchtower (fast), Arcane Spire (magic pierce), Siege Mortar (splash), Frost Obelisk (slow).
- **Enemies:** Goblin Raiders, Armored Orcs, Shadow Wolves, Siege Trolls, and Dragon Bosses.

## 4. Environments & Lighting
- **5 Kingdom Regions (30 Stages):** Greenwald Road, Timber Bridge, Frostfang Pass, Ashwood Marsh, Royal Citadel Gate.

## 5. Maps / Levels / Stages (30 Stages)
- 30 unique waypoint paths scaling wave count, enemy armor/speed, split lanes, and starting gold.

## 6. Core Mechanics & Physics
- Tower range targeting (first/closest), projectile lead & splash radius, tower upgrades (Tier 1–3), Hero Meteor/Rally cooldown (`Space`), and wave early-call gold bonus.

## 7. Controls
- `Mouse / Touch`: Click build pad & choose tower/upgrade | `1–4`: Select Tower Type | `Space`: Hero Special | `F`: Fast-Forward (`2x`) | `R`: Restart.

## 8. Animations & VFX
- Arrow arcs, arcane beams, cannonball shockwaves, frost slow crystals, and enemy defeat gold pops.

## 9. Sound & Audio Design
- Bow twang, cannon boom, arcane zap, coin clink, and wave horn.

## 10. UI & HUD
- Gold, Citadel Lives, Wave Counter (`WAVE X/Y`), Hero Cooldown, Tower Palette, and Score.

## 11. Progression & Persistence
- 30 campaign maps with 1–3 stars based on Citadel Lives remaining.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D map & particle rendering scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS with 60+ active enemies/projectiles and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying tower placement, enemy pathing, tower targeting & damage, wave clear win, life loss game-over, restart, and `destroy()`.
