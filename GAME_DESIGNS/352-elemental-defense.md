# GAME DESIGN BRIEF — 352: ELEMENTAL DEFENSE

- **Registry ID:** `352-elemental-defense`
- **Genre:** Strategy & Tower Defense
- **Status:** `PLANNED` (Phase 2 Flagship Build Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Elemental Synergy Tower Defense

## 1. Gameplay Loop
Combine Fire, Water/Frost, Earth, and Storm elemental spires across 30 tactical sanctuary maps to trigger elemental reactions (Vaporize, Shatter, Overload) against enemies with distinct elemental resistances.

## 2. Visual Identity & Art Direction
Vibrant elemental sanctuaries: crystal-clear waterways, glowing rune pedestals, crisp isometric/top-down terrain, and color-coded elemental aura rings.

## 3. Characters / Units
- **Elemental Spires:** Fire Brazier (burn DoT), Frost Prism (chill/slow), Storm Tesla (chain lightning), Earth Monolith (heavy stun/armor break).
- **Foes:** Magma Golems (Fire-resistant), Frost Wraiths (Ice-resistant), Storm Wisps (Fast), Obsidian Titans (Boss).

## 4. Environments & Lighting
- **4 Sanctuaries (30 Stages):** Verdant Basin, Magma Caldera, Glacier Ridge, Aether Nexus.

## 5. Maps / Levels / Stages (30 Stages)
- 30 winding maps scaling elemental resistance waves, dual-path entries, and spire upgrade caps.

## 6. Core Mechanics & Physics
- Elemental weakness multipliers (`1.5x` weak / `0.5x` resist), reaction combos (Fire + Frost = Thermal Shockwave; Storm + Frost = Superconduct), spire upgrades, and Essence economy.

## 7. Controls
- `Mouse / Touch`: Click pad to build/upgrade/sell | `1–4`: Select Element | `Space`: Elemental Surge | `F`: 2x Speed | `R`: Restart.

## 8. Animations & VFX
- Chain lightning arcs, fireball impacts, frost nova rings, and elemental reaction burst text.

## 9. Sound & Audio Design
- Flame whoosh, ice crystal shatter, electric crackle, rock slam, and wave clear chime.

## 10. UI & HUD
- Essence, Sanctuary HP, Wave progress, Element Legend/Resist indicator, and Score.

## 11. Progression & Persistence
- 30 stages with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D elemental VFX scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS with reaction VFX and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying elemental tower build, resistance & reaction damage, wave completion, game-over, restart, and `destroy()`.
