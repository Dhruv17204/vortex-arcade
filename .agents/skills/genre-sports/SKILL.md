---
name: genre-sports
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Sports & Competition games (SPO-001..SPO-020).
---

# Genre Standard: Sports & Competition (`SPO-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Authentic Rules & Physics:** Accurate ball/puck/projectile physics (spin, bounce, friction, wind/gravity), valid scoring zones/fouls, and responsive player/aim/power controls.
- **Competitive Opponents:** Smart AI opponent/goalie/defender scaling with `this.level` (reaction speed, positioning, shot selection).
- **Match Structure (`this.level`):** Clear match clock or point target (e.g., first to N points, best-of sets, target score) with overtime/tiebreak or win/loss (`finishStage` / `failGame`).

## Visual & Audio Standards
- **Arena Craft:** Crisp court/pitch/stadium markings, dynamic shadows, trail/impact FX, crowd/stadium lighting, and subtle camera shake on goals/scores.
- **UI & Mobile:** Broadcast-style scoreboard (Player vs AI, Clock/Round), power/aim meter, and responsive pointer/touch controls.

## Acceptance Criteria
1. Realistic sport rules, scoring, and match completion (win & loss paths).
2. AI opponent competes actively and scales with `this.level` (1–30).
3. Desktop keyboard/mouse and mobile touch controls both work reliably.
4. Zero runtime errors, zero missing assets, smooth 60 FPS gameplay.
