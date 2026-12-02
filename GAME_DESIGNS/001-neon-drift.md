# GAME DESIGN BRIEF — 001: NEON DRIFT: APEX CIRCUIT

- **Registry ID:** `001-neon-drift-apex-circuit`
- **Legacy ID:** `neon-drift`
- **Genre:** Racing & Driving
- **Status:** `PUBLISHED`
- **Engine:** Three.js WebGL + 2D Canvas Telemetry HUD

## 1. Gameplay Loop
High-speed 3D arcade drift racing across 30 curated stages and 6 distinct racing worlds. Players accelerate, steer cleanly through sweeping corners, initiate intentional handbrake drifts (`Space`) to clip inner apex zones, weave past traffic and concrete chicane barriers, and cross the finish gantry within target thresholds to earn 1–3 stars and unlock subsequent stages.

## 2. Visual Identity & Art Direction
Cinematic, brightly lit motorsport environments (no dark/unreadable blackouts) using `ACESFilmicToneMapping` (`exposure = 1.75`), warm sodium/sky lighting, clean asphalt textures, crisp road shoulders, and high-contrast apex markers.

## 3. Characters / Vehicles
- **Apex GT-R Spec V2:** 46-part procedural PBR sports car with sculpted hood, wide-body rear haunches, tinted glass cockpit, side mirrors, carbon splitter/diffuser, quad exhausts with heat glow, GT rear wing, spinning wheels with brake calipers, dual projector SpotLight headlights, and LED taillight bar.
- **Traffic Vehicles:** Distinct procedural sedans/coupes with headlights, taillights, and bounding-box collision hulls.

## 4. Environments & Lighting
- **6 Distinct Worlds:** Tokyo Midnight Apex, Cyber Neon Highway, Industrial Docklands, Red Rock Canyon Pass, Alpine Frost Skyway, Volcanic Apex Championship.
- **Lighting:** Hemisphere + Ambient + Directional Key + Sodium fill lights scaled by quality profile (`LOW`, `MEDIUM`, `HIGH`, `ULTRA`).

## 5. Maps / Levels / Stages (30 Stages)
- 30 unique spline circuits (`1,200m` to `6,000m`), road widths (`17.5m` beginner down to `11.8m` champion), safe building clearance (`>= 5.0m`–`14.0m`), Armco safety barriers, raised curbs, concrete chicane obstacles, checkpoints, and 8-point automated track validation (`validateTrack()`).

## 6. Core Mechanics & Physics
- Progressive steering (`A`/`D`), momentum-preserving cornering, intentional handbrake drift (`Space`), drift combo multiplier, solid barrier restitution bounce, concrete obstacle deflection, and traffic collision slowdown.

## 7. Controls
- `W` / `Up`: Accelerate | `S` / `Down`: Brake / Reverse | `A` / `Left`: Steer Left | `D` / `Right`: Steer Right | `Space`: Handbrake Drift | `R`: Restart | `ESC`: Pause | Mobile touch buttons supported.

## 8. Animations & VFX
- Dynamic chase camera with speed FOV (`55°–68°`) and curve lead, chassis roll/pitch suspension response, volumetric tire smoke particle pool, persistent rubber skid-mark ribbons, and collision sparks + screen shake.

## 9. Sound & Audio Design
- Procedural Web Audio feedback for launch, drift/score ticks, collisions, stage completion, and mute toggle support.

## 10. UI & HUD
- Live 2D HUD overlay: speed (`KM/H`), stage progress bar, distance remaining, drift combo multiplier, live score, and pre-race Stage Preview briefing modal.

## 11. Progression & Persistence
- `localStorage` persistence for best overall score, per-stage best scores (`neon-drift_stage_N`), 1–3 star ratings, and stage unlock progression (`1–30`).

## 12. Assets & Quality Profiles
- Procedural Three.js geometry/materials + Canvas HUD scaled across `LOW`, `MEDIUM`, `HIGH`, and `ULTRA` via `AssetManager` / `setQuality()`.

## 13. Performance Targets
- 60 FPS desktop target, capped DPR per quality tier, pooled particles, clean `destroy()` releasing WebGL renderer, listeners, and animation frames.

## 14. Acceptance Tests
- `test-v4-collision-stages.mjs`, `test-3d-renderer.mjs`, `test-15-acceptance-audit.mjs`, `test-v2-physics-lighting.mjs`, `test-neon-drift.mjs`, and `test-portal-ui.mjs`.
