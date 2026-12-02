# GAME DESIGN BRIEF — 401: BOUNCY ROYALE ARENA

- **Registry ID:** `401-bouncy-royale-arena`
- **Legacy ID:** `bouncy-royale-arena`
- **Genre:** Multiplayer & Party
- **Status:** `PUBLISHED`
- **Engine:** Canvas 2D (Original Obstacle Royale)

## 1. Gameplay Loop
Compete across 30 high-energy obstacle-course stages as an original Bouncy Royale Acrobat. Sprint, steer around rotating sweeper beams, spring-leap (`Space`) over hazards, and cross the Qualify Line (`2,800m–8,020m`) to earn 3 stars and advance.

## 2. Visual Identity & Art Direction
Original Vortex game-show deck aesthetic: vivid indigo/cyan/teal obstacle decks, amber safety bumpers, crimson rotating sweepers, and clean high-contrast silhouettes—no third-party bean branding.

## 3. Characters / Contenders
- **Bouncy Royale Acrobat:** Original spherical acrobat with spring-coil boots, glowing visor headband, and crest antenna.

## 4. Environments & Lighting
- **4 Arena Decks (30 Stages):** Indigo Gauntlet, Skyway Deck, Violet Carousel, Emerald Finale.

## 5. Maps / Levels / Stages (30 Stages)
- 30 stages scaling course distance (`2,800m` to `8,020m`), forward pace, sweeper density, and sweeper rotation speed.

## 6. Core Mechanics & Physics
- 4-way maneuvering (`WASD`/`Arrows`), gravity + spring-leap (`Space`), rotating sweeper collision, and distance qualification.

## 7. Controls
- `W/A/S/D` / `Arrows`: Maneuver Acrobat | `Space`: Spring Leap | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Rotating sweeper beams, drop shadow under jumping acrobat, and deck color transitions.

## 9. Sound & Audio Design
- `jump()`, `impact()`, and `levelUp()` Web Audio FX.

## 10. UI & HUD
- Stage indicator (`STAGE X / 30: BOUNCY ROYALE ARENA`) and `QUALIFY LINE` countdown in meters.

## 11. Progression & Persistence
- 30 stages with `onStageComplete` 3-star progression persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D rendering scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS continuous loop and clean `destroy()`.

## 14. Acceptance Tests
- Automated + live Chrome 158 verification of movement, jump, sweeper collision, stage completion, pause/resume, restart, and teardown.
