---
name: genre-simulation
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Simulation & Management games (SIM-001..SIM-020).
---

# Genre Standard: Simulation & Management (`SIM-*`)

## Core Gameplay & Progression (Stages 1–30)
- **Functional Systems & Economy:** Real resource/production/demand simulation loops (income vs upkeep, capacity, queue/customer satisfaction, upgrades) with meaningful player tradeoffs.
- **Interactive Controls:** Direct placement/allocation/dispatch via pointer/touch + keyboard shortcuts, speed/pause controls, and clear feedback on every action.
- **Targets & Scaling (`this.level`):** Each stage sets concrete economic/operational targets (revenue, efficiency, throughput, or survival days) scaling from 1 to 30.

## Visual & Audio Standards
- **Clarity & World State:** Live animated entities (workers, customers, machines, vehicles), floating `+$$` / status indicators, and clear upgrade/build states.
- **UI & Mobile:** Clean resource bar, actionable build/upgrade buttons (`min 40px` tap targets), and zero overlapping HUD text on `390x844`.

## Acceptance Criteria
1. Underlying economic/system math runs deterministically and responds to player decisions.
2. `this.level` scales targets, demand, and constraints across stages 1–30.
3. Target achieved (`finishStage`) and bankruptcy/failure (`failGame`) both work.
4. Zero runtime errors, zero missing assets, smooth Desktop & Mobile interaction.
