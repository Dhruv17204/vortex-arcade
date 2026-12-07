---
name: genre-strategy
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Strategy & Tower Defense games (STR-001..STR-020).
---

# Genre Standard: Strategy & Tower Defense (`STR-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Tactical Depth:** Multiple unit/tower types with distinct roles (e.g., rapid, splash, slow/pierce), upgrade/sell mechanics, range/targeting previews, and resource economy.
- **Enemy Logic & Waves:** Pathfinding or multi-lane waves, varied enemy resistances/speeds, boss waves, and wave countdown/fast-forward.
- **Map & Wave Scaling (`this.level`):** Scale wave count, enemy HP/speed, starting gold, and map paths across stages 1–30.

## Visual & Audio Standards
- **Battlefield Readability:** Crisp grid/lane markers, range circles on hover/select, turret rotation/recoil, projectile beams/explosions, and enemy HP bars.
- **UI & Mobile:** Resource/Lives/Wave HUD and touch-friendly tower/unit palette (`min 40px` tap targets).

## Acceptance Criteria
1. Placement, upgrading, targeting, wave spawning, and base-HP damage all function accurately.
2. `this.level` (1–30) scales waves, enemy stats, and tactical challenge.
3. All waves cleared (`finishStage`) and base destroyed (`failGame`) trigger cleanly.
4. Zero runtime errors, zero missing assets, smooth FPS during peak waves.
