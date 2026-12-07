---
name: genre-adventure
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Action & Adventure games (ADV-001..ADV-020).
---

# Genre Standard: Action & Adventure (`ADV-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Exploration & Interaction:** Smooth 2D/3D character movement, camera follow, interactable objects (chests, switches, NPCs, portals), and environmental obstacles.
- **Combat & Hazards:** Attack/dash/shield or tool action with hit-stop, knockback, enemy patrol/chase AI, and readable telegraphs.
- **Mission & Level Scaling (`this.level`):** Scale map layout/seed, quest objectives (collectibles, keys, switches, boss/guardian encounters), enemy count, and time/HP pressure across stages 1–30.

## Visual & Audio Standards
- **Atmosphere & Depth:** Layered parallax/biome lighting, articulated hero/enemy silhouettes, animated idle/walk/attack states, particle bursts, and environmental storytelling props.
- **UI & Mobile:** Clear mission objective tracker, HP/stamina HUD, and touch D-pad/action buttons or pointer controls on mobile (`390x844`).

## Acceptance Criteria
1. Hero moves, interacts/attacks, and collides cleanly with terrain, hazards, and collectibles.
2. `this.level` scales objectives, layout, and challenge across stages 1–30.
3. Stage completion (`finishStage`) and defeat (`failGame`) trigger cleanly with score updates.
4. Zero runtime errors, zero missing assets, smooth FPS on Desktop and Mobile.
