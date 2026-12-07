---
name: genre-racing
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Racing & Driving games (RAC-001..RAC-020).
---

# Genre Standard: Racing & Driving (`RAC-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Handling & Physics:** Responsive steering, throttle/brake, drift/handbrake with slip angle & skidmarks, and nitrous/boost with drafting or near-miss recharge.
- **Competitive Opponents & Traffic:** Active AI rivals with corner braking, overtaking, and rubber-banding; distinct traffic classes; boss duels on every 5th stage (`5, 10, 15, 20, 25, 30`).
- **Stage Variety (`this.level`):** Scale track length, curve complexity, rival speed, traffic density, and stage objectives (Sprint, Drift Trial, Near-Miss Rush, Time Attack, Survival, Boss Duel).

## Visual & Audio Standards
- **3D / 2.5D Craft:** Distinct vehicle silhouettes (`createSculptedRacingCar` or custom rig) with separate body paint, tinted glass, rubber tyres, alloy rims, headlights/taillights, and exhaust boost FX.
- **Environment:** Distinct district/biome identity, non-repetitive asphalt with lane markings & wear, roadside landmarks, atmospheric sky/fog, and multiple cameras (including Cockpit/Chase).
- **HUD & Mobile:** Speedometer, gear/RPM, lap/progress bar, position/gap, nitrous bar, and responsive on-screen touch controls (`GAS`, `BRK`, `LEFT`, `RIGHT`, `DRIFT`, `NITRO`).

## Acceptance Criteria
1. `this.level` (1–30) changes track/difficulty/objectives meaningfully.
2. Core driving (`W/A/S/D`, `Space`, `Shift`, `C`) and touch controls move, steer, drift, and boost reliably.
3. Finish line, win (`finishStage`), and fail (`failGame`) conditions trigger accurately.
4. `>= 55 FPS` average on Desktop & Mobile with `0` runtime errors and `0` missing CC0 assets.
