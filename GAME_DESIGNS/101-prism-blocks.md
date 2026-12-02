# GAME DESIGN BRIEF — 101: PRISM BLOCKS

- **Registry ID:** `101-prism-blocks`
- **Genre:** Puzzle & Brain
- **Status:** `PLANNED` (Phase 2 Flagship Build Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Tactical Grid Puzzle

## 1. Gameplay Loop
Arrange luminous crystalline polyominoes onto an 8x8 (scaling to 10x10) prism board to clear full rows, columns, and color-resonance chains across 30 handcrafted puzzle stages with move limits, target scores, and locked crystal tiles.

## 2. Visual Identity & Art Direction
Clean architectural glass-prism aesthetic: deep slate board, faceted jewel blocks with specular highlights, crisp snapping guides, and prismatic shatter bursts.

## 3. Characters / Pieces
- **Prism Polyominoes:** Faceted sapphire, amber, emerald, ruby, and amethyst pieces with beveled edges and hover/ghost placement previews.

## 4. Environments & Lighting
- **5 Prism Chambers (30 Stages):** Crystal Atelier, Solar Conservatory, Cobalt Vault, Obsidian Matrix, Astral Prism Core.

## 5. Maps / Levels / Stages (30 Stages)
- 30 stages introducing pre-placed blocker stones, ice-locked cells (require 2 clears), target gem quotas, and tighter move budgets.

## 6. Core Mechanics & Physics
- Drag-and-drop or keyboard cursor placement, ghost validity highlight, multi-line simultaneous clear multiplier (`x2`, `x3`, `x4`), and game-over detection when no tray piece fits.

## 7. Controls
- `Mouse / Touch`: Select & place pieces | `Arrows / WASD`: Move cursor | `1`/`2`/`3`: Select tray piece | `Space / Enter`: Place | `R`: Restart.

## 8. Animations & VFX
- Elastic snap-in, row/column laser sweep on clear, faceted crystal shard particles, and combo banner popups.

## 9. Sound & Audio Design
- Glassy click on pickup, resonant chime on placement, harmonic chord on multi-line clear, and soft thud on invalid placement.

## 10. UI & HUD
- Target score / gem quota bar, remaining moves (where applicable), current combo, next 3-piece tray, and stage indicator.

## 11. Progression & Persistence
- 30-stage campaign with 1–3 star efficiency ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D beveled prism rendering with particle count scaling.

## 13. Performance Targets
- Instantaneous input response (<16ms frame time) and zero leaked mouse/keyboard listeners.

## 14. Acceptance Tests
- Automated test verifying valid/invalid piece placement, row & column clearing, combo scoring, deadlock detection, stage clear, restart, and `destroy()`.
