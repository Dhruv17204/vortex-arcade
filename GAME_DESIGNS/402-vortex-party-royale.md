# GAME DESIGN BRIEF — 402: VORTEX PARTY ROYALE

- **Registry ID:** `402-vortex-party-royale`
- **Genre:** Multiplayer & Party
- **Status:** `PLANNED` (Phase 2 Flagship Build Target -> `PUBLISHED`)
- **Engine:** Canvas 2D (Local AI + Local 2P Rotating Party Minigames)

## 1. Gameplay Loop
Compete in rotating fast-paced party minigames across 30 tournament stages (Hex-Tile Survival, Laser Dodge Arena, Crown Tag, Color Floor Dash) against smart AI rivals (with optional local 2P). Outlast rivals or hit target points each round to claim the Party Trophy.

## 2. Visual Identity & Art Direction
Vibrant game-show television stage: sunlit neon-trimmed hex tiles (clean readable contrast), spotlight beams, animated avatars, and upbeat scoreboard transitions.

## 3. Characters / Contenders
- **Party Champions:** Stylized chibi/bean competitors with crown/visor accessories, directional movement tilt, dash puff, and emote popups.

## 4. Environments & Lighting
- **4 Rotating Minigame Arenas (30 Stages):** Hex-Drop Grid, Laser Turntable, Color-Match Floor, Crown Dash Ring.

## 5. Maps / Levels / Stages (30 Stages)
- 30 tournament stages rotating minigame modes and scaling arena hazards, tile decay speed, and AI skill.

## 6. Core Mechanics & Physics
- Mode-aware rules: crumbling hex tiles under feet, rotating laser sweep jump/dodge, safe-color tile scramble, and dash-shove (`Space`).

## 7. Controls
- `WASD` / `Arrows`: Move | `Space`: Jump / Dash | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Tile crack & fall animation, laser warning sweep, dash star trail, and trophy confetti burst.

## 9. Sound & Audio Design
- Game-show countdown, tile pop, laser hum, dash whoosh, and round win jingle.

## 10. UI & HUD
- Active Minigame Mode Banner, Alive Counter (`ALIVE: X/8`), Round Timer, and Score.

## 11. Progression & Persistence
- 30 tournament stages with 1–3 stars persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D party arena scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS across all rotating minigame modes and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying minigame mode initialization, movement/dash, hazard/tile elimination, round win, restart, and `destroy()`.
