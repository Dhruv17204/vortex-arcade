---
name: genre-survival
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Shooting & Survival games (SUR-001..SUR-020).
---

# Genre Standard: Shooting & Survival (`SUR-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Combat & Controls:** Crisp movement + aim/fire + secondary ability (dash/reload/grenade/shield), responsive hitboxes, and clear projectile/muzzle feedback.
- **Enemy AI & Wave Variety:** Multiple enemy archetypes (rusher, ranged, armored/boss) with distinct silhouettes, telegraphed attacks, and wave pacing scaled by `this.level`.
- **Survival Economy:** Health/shield pickups, weapon upgrades/ammo, combo multipliers, and clear wave/boss completion (`finishStage`) or death (`failGame`).

## Visual & Audio Standards
- **Combat Juice:** Muzzle flashes, projectile trails, impact sparks, enemy hit flashes, destructible/cover props, and atmospheric lighting.
- **UI & Mobile:** HP/Shield/Ammo HUD, wave/kill progress bar, and dual-stick or auto-aim/tap-fire touch support on mobile.

## Acceptance Criteria
1. Player moves, aims, fires, takes damage, and defeats enemies cleanly.
2. Enemy waves and difficulty scale across `this.level` (1–30).
3. Wave/stage clear (`finishStage`) and player defeat (`failGame`) trigger accurately.
4. Zero runtime errors, zero missing assets, smooth FPS under heavy projectile/enemy counts.
