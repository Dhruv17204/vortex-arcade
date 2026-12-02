# GAME DESIGN BRIEF — 451: FRUIT SLICE LEGENDS

- **Registry ID:** `451-fruit-slice-legends`
- **Legacy ID:** `fruit-slice`
- **Genre:** Casual & Arcade
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Physics & Blade-Swipe Engine

## 1. Gameplay Loop
Slice parabolic waves of juicy fruits with crisp mouse/touch blade swipes (or keyboard sweep) across 30 dojo stages, chaining 3+ fruit combos for bonus points while avoiding explosive Bombs and meeting stage score quotas.

## 2. Visual Identity & Art Direction
Warm handcrafted bamboo dojo backdrop: natural wood planks, paper lanterns, vibrant detailed fruits (watermelon, pineapple, mango, pomegranate, dragonfruit) with realistic juice splashes.

## 3. Characters / Objects
- **Blade & Fruit:** Tapered glowing katana ribbon trail, halved fruit physics bodies with seeds/rind detail, and fuse-sparking iron bombs.

## 4. Environments & Lighting
- **4 Dojo Themes (30 Stages):** Bamboo Courtyard, Sakura Blossom Garden, Sunset Dojo, Grand Master Lantern Hall.

## 5. Maps / Levels / Stages (30 Stages)
- 30 stages scaling wave speed, simultaneous fruit arcs, bomb frequency, and target score thresholds.

## 6. Core Mechanics & Physics
- Gravity-arc projectile spawning, line-segment vs. circle slice intersection, multi-fruit single-swipe combo detection, Frenzy/Freeze special fruits, and 3-miss / bomb-hit rules.

## 7. Controls
- `Mouse / Touch Drag`: Slice Blade | `Arrow Keys / Space`: Keyboard Blade Sweep | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Split fruit halves spinning apart, directional juice splatter droplets, blade spark trail, and `COMBO x4!` callouts.

## 9. Sound & Audio Design
- Crisp blade whoosh, juicy slice splat, combo bell chime, and bomb explosion boom.

## 10. UI & HUD
- Target Score progress bar, Strikes (`X X X`), Combo Multiplier, and Stage indicator.

## 11. Progression & Persistence
- 30 dojo stages with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D juice droplets & blade trail scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS responsive swipe tracking with zero leaked pointer listeners.

## 14. Acceptance Tests
- Automated test verifying fruit spawn, slice hit & split, combo scoring, bomb/miss game-over, stage win, restart, and `destroy()`.
