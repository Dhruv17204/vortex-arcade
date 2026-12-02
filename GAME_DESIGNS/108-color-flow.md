# GAME DESIGN BRIEF — 108: COLOR FLOW

- **Registry ID:** `108-color-flow`
- **Genre:** Puzzle & Brain
- **Engine:** Canvas 2D (Puzzle & Brain Engine)

## 1. Gameplay Loop & Mechanics
Connect matching colored points without crossing other paths. Features 30 progressive stages with distinct pacing, targets, and 1-3 star completion.

## 2. Visual Identity, Characters & Environments
- **Characters / Entities:** Color Endpoints & Pipes (original Vortex procedural art, zero copyrighted branding).
- **Environment:** 6x6 Logic Grid.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Progressive scaling of targets, hazards, and AI speed across stages 1-30.
- **Controls:** Mouse Drag / Arrows+Space: Connect Pairs | `P`: Pause | `R`: Restart.
- **Audio:** Web Audio FX (click/score/levelUp).

## 4. UI, Progression, Performance & Acceptance
- Live HUD, 30-stage `localStorage` unlock, `setQuality()`, `togglePause()`, `restart()`, `destroy()`, and live Chrome 158 verification (0 console errors).