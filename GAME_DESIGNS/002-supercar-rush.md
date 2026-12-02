# GAME DESIGN BRIEF — 002: SUPERCAR RUSH: AUTOBAHN

- **Registry ID:** `002-supercar-rush-autobahn`
- **Legacy ID:** `supercar-rush`
- **Genre:** Racing & Driving
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D (Multi-Lane Perspective Highway Engine)

## 1. Gameplay Loop
High-speed European Autobahn traffic weaving across 30 progressive highway stages. Players weave between 4–6 lanes, chain near-miss overtakes for combo multipliers, trigger Nitro Boost (`W` / `Space`), and clear distance & score targets within the stage fuel/time window.

## 2. Visual Identity & Art Direction
Crisp European grand-touring highway palette: sunlit alpine asphalt, reflective lane dashes, overhead green/blue Autobahn gantries, warm brake lights, and dynamic speed-streak VFX.

## 3. Characters / Vehicles
- **Player Supercar:** Sculpted GT coupe silhouette with metallic paint, carbon rear wing, glass canopy, animated LED brake lights, twin nitro exhaust flames, and steering lean.
- **Traffic Fleet:** Distinct sedans, SUVs, haulage trucks, and sports coupes with lane-change indicators.

## 4. Environments & Lighting
- **5 Highway Biomes across 30 Stages:** Bavarian Sunlit Autobahn, Alpine Tunnel Approach, Sunset Riviera Viaduct, Rain-Slicked Night Express, Midnight Euro-Ring.

## 5. Maps / Levels / Stages (30 Stages)
- 30 stages scaling highway speed, lane count, traffic density, truck frequency, near-miss combo requirements, and target distance (`1,500m` to `6,500m`).

## 6. Core Mechanics & Physics
- Smooth lateral velocity steering, Nitro Boost energy bar (recharged by near-misses), slipstream draft speed bonus behind vehicles, and forgiving near-miss hitbox vs. crash hitbox.

## 7. Controls
- `A` / `D` or `Left` / `Right`: Steer | `W` / `Space`: Nitro Boost | `S` / `Down`: Brake | `P` / `ESC`: Pause | `R`: Restart.

## 8. Animations & VFX
- Wheel/body tilt on lane change, nitro afterburner trail, radial speed lines at >260 km/h, near-miss floating callouts (`NEAR MISS +150`), and impact sparks/shake.

## 9. Sound & Audio Design
- Web Audio cues for nitro ignition, near-miss whoosh, score ticks, crash thud, and stage victory chime.

## 10. UI & HUD
- Speedometer (`KM/H`), Nitro gauge, stage progress bar, near-miss combo counter, and live score.

## 11. Progression & Persistence
- 30-stage unlock progression with 1–3 star evaluation and `localStorage` high score persistence via `LevelSystem` & `GameRuntime`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D rendering honoring `LOW`–`ULTRA` particle/speed-line density.

## 13. Performance Targets
- 60 FPS continuous loop, zero leaked timers/listeners on `destroy()`.

## 14. Acceptance Tests
- Automated gameplay test verifying `init`, `start`, steering, nitro boost, near-miss/collision scoring, stage completion, `pause`/`resume`, `restart`, and `destroy`.
