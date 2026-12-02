# GAME DESIGN BRIEF — 103: GRAVITY SWITCH

- **Registry ID:** `103-gravity-switch`
- **Genre:** Puzzle & Brain
- **Engine:** Canvas 2D Gravity-Inversion Physics Puzzle

## 1. Gameplay Loop & Mechanics
Rotate/flip gravity (`W/A/S/D` or `Arrows` or `Space`) to guide a magnetized core sphere through laser gates, spike corridors, and energy cells into the Warp Receiver across 30 spatial puzzle chambers.

## 2. Visual Identity, Characters & Environments
- **Core Sphere & Chambers:** Glossy gyro-orb with directional gravity trail; clean orbital lab chambers with magnetic wall plates and cyan warp gates.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Scaling chamber layouts, spike hazards, energy cell pickups, and par-flip move targets.
- **Controls:** `WASD/Arrows`: Set Gravity Direction | `Space`: Invert Gravity | `P`: Pause | `R`: Restart.
- **Audio:** `bounce()`, `coin()`, `impact()`, `levelUp()`.

## 4. UI, Progression, Performance & Acceptance
- Flip Counter, Energy Cells, Stage indicator, 30-stage progression, 60 FPS target, and live Chrome 158 verification.
