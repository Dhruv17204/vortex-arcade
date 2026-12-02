# GAME DESIGN BRIEF — 151: FOOTBALL STARS ARENA

- **Registry ID:** `151-football-stars-arena`
- **Legacy ID:** `football-stars`
- **Genre:** Sports & Competition
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Arcade Football Engine

## 1. Gameplay Loop
Fast-paced 2v2 / 3v3 arcade stadium football across 30 tournament stages. Players dribble, pass, tackle, curve power-shots (`Space`), and outscore rival AI squads before the match clock expires.

## 2. Visual Identity & Art Direction
Vibrant floodlit stadium atmosphere: manicured striped turf, crisp white pitch markings, dynamic goal nets, animated crowd stands, and stadium light flares.

## 3. Characters / Athletes
- **Original Footballers:** Proportional top-down/2.5D athletes with team kits, jersey numbers, directional sprint lean, kick leg swing, and stamina ring.

## 4. Environments & Lighting
- **5 Stadiums (30 Stages):** Grassroots Pitch, Euro Floodlight Arena, Sunset Coastal Bowl, Rainy Derby Stadium, Champions Grand Final.

## 5. Maps / Levels / Stages (30 Stages)
- 30 tournament rounds scaling AI reaction speed, goalkeeper reflexes, match duration, and goal differential targets.

## 6. Core Mechanics & Physics
- Realistic ball friction & wall/post bounce, dribbling magnet control, charged power-shot, sprint burst (`Shift`), and smart teammate/goalkeeper AI.

## 7. Controls
- `WASD` / `Arrows`: Move | `Space`: Shoot / Tackle | `E` / `Q`: Pass / Switch | `Shift`: Sprint | `R`: Restart.

## 8. Animations & VFX
- Ball spin & shadow, net ripple physics on goals, grass turf kick puffs, power-shot comet trail, and Goal celebration banner.

## 9. Sound & Audio Design
- Referee whistle, crisp ball kick thump, crossbar clang, crowd roar on goals, and full-time whistle.

## 10. UI & HUD
- Broadcast scoreboard (`HOME vs AWAY`), match timer, stamina bar, and stage/tournament round indicator.

## 11. Progression & Persistence
- 30-stage cup progression with 1–3 star ratings based on win margin.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D pitch/crowd detail scaled by quality profile.

## 13. Performance Targets
- 60 FPS match simulation with responsive ball physics and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying movement, ball physics, goal scoring, AI movement, timer end / win condition, restart, and `destroy()`.
