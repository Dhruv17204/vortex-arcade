# GAME DESIGN BRIEF — 302: CITY BUILDER MINI

- **Registry ID:** `302-city-builder-mini`
- **Legacy ID:** `city-builder-mini`
- **Genre:** Simulation & Management
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Grid City Simulation

## 1. Gameplay Loop
Design and grow a thriving miniature metropolis across 30 urban planning scenarios. Place Roads, Residential Houses, Commercial Shops, Parks, and Power/Solar Plants on a scenic grid, balance Power, Happiness, and Tax Income, and reach population & treasury targets.

## 2. Visual Identity & Art Direction
Crisp diorama/miniature tabletop aesthetic: sunlit green terrain, winding rivers, tiny moving cars on connected roads, glowing windows at dusk, and clean architectural silhouettes.

## 3. Characters / Structures
- **Buildings:** Cottages, Mid-Rise Apartments, Market Plazas, Solar Arrays, City Parks, and Landmarks with adjacency bonuses.

## 4. Environments & Lighting
- **4 Terrain Maps (30 Stages):** River Valley, Coastal Peninsula, Alpine Plateau, Metro Archipelago.

## 5. Maps / Levels / Stages (30 Stages)
- 30 planning challenges scaling grid obstacles, starting budget, population quotas, and minimum happiness % requirements.

## 6. Core Mechanics & Physics
- Grid zoning, road-connectivity & park-adjacency happiness bonuses, power supply vs. demand balance, periodic tax collection ticks, and bulldoze tool.

## 7. Controls
- `Mouse / Touch`: Select grid tile & place structure | `1–5`: Select Building Tool | `X`: Bulldoze | `R`: Restart | `P`: Pause.

## 8. Animations & VFX
- Pop-up building construction bounce, floating `+$` tax indicators, solar shimmer, and miniature road traffic dots.

## 9. Sound & Audio Design
- Crisp blueprint placement thud, coin chime on tax tick, power-up hum, and milestone fanfare.

## 10. UI & HUD
- Treasury (`$`), Population (`POP / TARGET`), Power (`MW`), Happiness (`%`), and Tool Palette (`1–5`).

## 11. Progression & Persistence
- 30 scenarios with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D diorama rendering scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS grid simulation with clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying building placement, budget deduction, population/power/happiness calculation, stage target win, restart, and `destroy()`.
