# GAME DESIGN BRIEF — 154: TENNIS GRAND RALLY

- **Registry ID:** `154-tennis-grand-rally`
- **Genre:** Sports & Competition
- **Engine:** Canvas 2D Top-Down Court Tennis Engine

## 1. Gameplay Loop & Mechanics
Play competitive singles matches across Clay, Grass, and Hard-Court arenas over 30 tournament stages. Position your athlete (`WASD`/`Arrows`), time forehand/backhand/topspin returns (`Space`), and win set points against smart baseline/net-rushing AI.

## 2. Visual Identity, Characters & Environments
- **Athletes & Courts:** Proportional tennis players with racket swing arcs; crisp red clay, Wimbledon grass, and US blue hard-court lines with ball bounce shadow.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Scaling court surface bounce speed, AI reaction speed, and match point targets.
- **Controls:** `WASD/Arrows`: Move | `Space` / `Click`: Swing / Power Smash | `P`: Pause | `R`: Restart.
- **Audio:** `batHit()`, `bounce()`, `score()`, `levelUp()`.

## 4. UI, Progression, Performance & Acceptance
- Match Score (`PLAYER - RIVAL`), Surface Biome badge, Rally counter, 30-stage progression, 60 FPS target, and live Chrome 158 verification.
