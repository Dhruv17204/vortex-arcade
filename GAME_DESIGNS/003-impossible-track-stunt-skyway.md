# GAME DESIGN BRIEF — 003: IMPOSSIBLE TRACK: STUNT SKYWAY

- **Registry ID:** `003-impossible-track-stunt-skyway`
- **Legacy ID:** `impossible-track`
- **Genre:** Racing & Driving
- **Engine:** Canvas 2D Skyway Stunt Engine

## 1. Gameplay Loop & Mechanics
Drive an aero-stunt coupe across suspended skyway ribbons above the clouds, balancing throttle, mid-air pitch, ramp launches, and landing alignment across 30 altitude stages.

## 2. Visual Identity, Characters & Environments
- **Vehicle:** Sculpted stunt GT with rear aero wing, glowing exhaust, and suspension compression.
- **Environment:** Sunlit cloud-sea skyway with steel truss ramps, boost pads, and floating checkpoint rings.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Scaling gap distances, ramp angles, wind drift, and target distances.
- **Controls:** `W/Up`: Accelerate | `S/Down`: Brake | `A/D`: Steer / Air Tilt | `Space`: Nitro Boost | `P`: Pause | `R`: Restart.
- **Audio:** `launch()`, `turbo()`, `score()`, `impact()`.

## 4. UI, Progression, Performance & Acceptance
- Speedometer, altitude/distance progress, 30-stage `localStorage` unlock, 60 FPS target, and live Chrome 158 verification (0 errors, pause/resume/restart/close/reopen).
