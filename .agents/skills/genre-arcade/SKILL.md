---
name: genre-arcade
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Casual & Arcade games (CAS-001..CAS-020).
---

# Genre Standard: Casual & Arcade (`CAS-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Snappy Arcade Loop:** Immediate pick-up-and-play responsiveness, crisp physics/hit detection, **combo multipliers**, power-ups/special shots, and risk-reward scoring.
- **Level & Escalation (`this.level`):** Scale target counts, enemy/obstacle speed, patterns, and wave/shot/time limits across stages 1–30 (never hardcode a single static stage).
- **Juice & Feedback:** Hit-stop/screen shake, floating score popups, particle bursts, sound cues, and high replayability.

## Visual & Audio Standards
- **Vibrant Polish:** Layered atmospheric backgrounds, specular orbs/blocks, aiming/trajectory guides where appropriate, and clean HUD (`SCORE`, `COMBO`, `OBJECTIVE`, `LEVEL`).
- **Mobile & Pointer Support:** Support keyboard + direct pointer/touch drag/aim/tap controls on `390x844`.

## Acceptance Criteria
1. Responsive keyboard + pointer/touch controls with immediate visual & audio feedback.
2. `this.level` (1–30) meaningfully scales targets, patterns, and difficulty.
3. Stage clear (`finishStage` with 1–3 stars) and failure (`failGame`) trigger accurately.
4. Zero runtime errors, zero missing assets, locked 60 FPS on Desktop and Mobile.
