---
name: genre-multiplayer
description: Quality, gameplay, visual, and acceptance standards for Vortex Arcade 2.0 Multiplayer & Party games (MUL-001..MUL-020).
---

# Genre Standard: Multiplayer & Party (`MUL-*`)

## Critical Honesty Rule
- **NEVER claim online/networked multiplayer** unless real WebSocket/WebRTC networking is implemented and verified. Label local modes accurately as **Local 2P (Shared Keyboard/Touch)** or **VS AI Bots**.

## Core Gameplay & Progression (Stages 1–30)
- **Dual-Mode Support:** Support **1P vs Smart AI** (default so solo players & automated QA can play immediately) AND **Local 2P** toggle (e.g., WASD vs Arrow keys / split-screen touch zones).
- **Party Mechanics & Rounds:** Fast-paced competitive rounds, power-ups, tiebreakers, and smart AI bot scaling with `this.level` (1–30).

## Visual & Audio Standards
- **Player Distinction:** Distinct P1 vs P2/AI colors, nameplates/indicators, round-win banners, and celebratory FX.
- **UI & Mobile:** Clear P1 vs P2/AI scoreboard, round counter, mode toggle (`1P VS AI` / `2P LOCAL`), and responsive touch zones.

## Acceptance Criteria
1. Solo `1P vs AI` works out of the box, and `2P Local` controls work without key conflicts.
2. `this.level` scales AI difficulty and round/score targets across stages 1–30.
3. Match win (`finishStage`) and loss (`failGame`) trigger accurately with honest mode labeling.
4. Zero runtime errors, zero missing assets, smooth 60 FPS on Desktop and Mobile.
