# GAME DESIGN BRIEF — 453: PIANO TILES SYMPHONY

- **Registry ID:** `453-piano-tiles-symphony`
- **Legacy ID:** `piano-tiles`
- **Genre:** Casual & Arcade
- **Engine:** Canvas 2D Rhythm Key Tapper

## 1. Gameplay Loop & Mechanics
Tap descending obsidian piano tiles across 4 harmonic lanes (`D`, `F`, `J`, `K` or mouse/touch) in sync with Web Audio piano notes across 30 escalating tempo stages without missing a tile or hitting white lanes.

## 2. Visual Identity, Characters & Environments
- **Keys & Stage:** Crisp 4-column concert grand keyboard with golden hit-flash lanes and combo streak banners.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Scaling BPM scroll speed and target note counts.
- **Controls:** `D`, `F`, `J`, `K` or `Mouse Click`: Tap Active Tile | `P`: Pause | `R`: Restart.
- **Audio:** `piano()`, `score()`, `impact()`, `levelUp()`.

## 4. UI, Progression, Performance & Acceptance
- Note Progress, Combo Streak, BPM/Stage indicator, 30-stage progression, 60 FPS target, and live Chrome 158 verification.
