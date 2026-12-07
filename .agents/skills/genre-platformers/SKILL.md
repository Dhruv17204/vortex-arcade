---
name: genre-platformers
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Platformer & Runner games (PLA-001..PLA-020).
---

# Genre Standard: Platformer & Runner (`PLA-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Movement & Game Feel:** Tight gravity, variable jump height, **coyote time**, **jump buffering**, double-jump/dash where appropriate, and predictable AABB/platform collision.
- **Level Design & Hazards:** Moving platforms, crumbling ledges, spikes/lasers, patrolling enemies, mid-level **checkpoints**, and collectible coins/gems.
- **Progression (`this.level`):** Scale course length, gap spacing, hazard speed, and verticality across stages 1–30.

## Visual & Audio Standards
- **Parallax & Animation:** Multi-layer parallax backgrounds, squash-and-stretch / running limb animation, dust puffs on jump/land, and glowing goal portal/flag.
- **UI & Mobile:** Lives/HP, coin/checkpoint HUD, and responsive left/right/jump touch buttons on mobile.

## Acceptance Criteria
1. Reliable ground/platform collision, jumping, hazard damage, and checkpoint respawn.
2. `this.level` (1–30) produces progressively harder courses.
3. Goal reach (`finishStage`) and pit/HP fail (`failGame`) trigger cleanly.
4. Zero runtime errors, zero missing assets, smooth 60 FPS scrolling.
