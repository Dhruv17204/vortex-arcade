# GAME DESIGN BRIEF — 102: WATER SORT LABORATORY

- **Registry ID:** `102-water-sort-laboratory`
- **Legacy ID:** `water-sort`
- **Genre:** Puzzle & Brain
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Physics & Fluid Puzzle

## 1. Gameplay Loop
Sort brightly colored chemical reagents into matching glass test tubes across 30 laboratory stages using limited pours, undo steps, and bonus empty tubes.

## 2. Visual Identity & Art Direction
Clean modern alchemy/science laboratory: frosted glass tubes with specular meniscus highlights, vibrant translucent liquids, metallic rack clamps, and ambient lab bokeh.

## 3. Characters / Elements
- **Glass Vials:** Rounded borosilicate tubes with tilt-to-pour animation, liquid wave surface, and cork/glow seal when solved.

## 4. Environments & Lighting
- **4 Lab Wings (30 Stages):** Analytical Bench, Botanical Synthesis, Cryo-Chamber, Quantum Reagent Vault.

## 5. Maps / Levels / Stages (30 Stages)
- 30 solvable seeded puzzles scaling from 3 colors / 5 tubes up to 9 colors / 11 tubes with par move targets.

## 6. Core Mechanics & Physics
- Pour only into an empty tube or onto matching top liquid color with available capacity; undo stack (`Z`/`U`), deadlock detection, and par-move 3-star scoring.

## 7. Controls
- `Mouse / Touch`: Click source tube then destination tube | `1–9`: Select tube | `Z`: Undo | `R`: Restart | `P`: Pause.

## 8. Animations & VFX
- Smooth tube lift, tilt-pour liquid stream arc, rising bubbles inside newly filled layers, and golden cork seal burst on completed tube.

## 9. Sound & Audio Design
- Glass clink on select, liquid pour glug, harmonic chime on tube completion, and victory chord.

## 10. UI & HUD
- Stage indicator, Moves / Par counter, Undo button hint, and Score.

## 11. Progression & Persistence
- 30 stages unlocked sequentially with 1–3 stars saved in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D glass & fluid shaders/gradients scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS fluid animation, zero leaked pointer listeners.

## 14. Acceptance Tests
- Automated test verifying valid/invalid pours, undo, tube completion detection, stage win, restart, and `destroy()`.
