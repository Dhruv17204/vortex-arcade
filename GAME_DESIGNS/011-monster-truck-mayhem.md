# #011 — Monster Truck Mayhem

- **Registry ID:** `011-monster-truck-mayhem`
- **Genre:** Racing & Driving (`racing`)
- **Difficulty:** BEGINNER
- **Engine:** Three.js / Canvas
- **Stages:** 30 Campaign Stages (with adaptive stage scaling & star rating)

## 1. Gameplay & Core Loop
Control giant monster trucks through destruction arenas, crushing obstacles and performing spectacular jumps. Engineered for Vortex Arcade with dedicated Racing & Driving art direction, responsive input, adaptive quality settings (LOW/MEDIUM/HIGH/ULTRA), and original audiovisual feedback.

Core loop:
1. Enter Stage `N/30` with distinct objective scaling (speed, target score, enemy/obstacle density, or time limit).
2. Execute genre-authentic mechanics using responsive keyboard/mouse input.
3. Earn score, combos, and objective progress while managing hazards/resources.
4. Complete the stage objective to unlock 1–3 stars and advance to the next stage, or retry cleanly on failure.

## 2. Visual Identity & Environment
- **Biome:** Racing & Driving Signature Biome
- **Lighting & Palette:** Hemisphere + Directional Key + Shadows + Tone Mapping
- **Camera:** Crisp top-down / side-view / isometric 2D viewport anchored at `960x540` with DPR scaling.
- **HUD:** Top-left stage/objective telemetry; zero overlap with playable action zone.

## 3. Characters, Vehicles & Entities
- **Spec:** Original stylized proportional character/vehicle design — zero placeholder cubes
- **Animations:** Idle, active movement, primary action/attack, collision/impact feedback, stage clear celebration.

## 4. Controls & Input Mapping
- **Primary Controls:** `WASD / Arrows + Space (Drift/Boost)`
- **Lifecycle Shortcuts:** `P` / `Escape` = Pause/Resume, `R` = Restart Stage.
- **Input Safety:** Keys cleared on window blur and modal close.

## 5. Audio & Feedback
- Procedural Web Audio cues via `SoundFX` (`coin`, `hit`, `impact`, `shoot`, `levelUp`, `gameOver`).
- Screen shake, particle bursts, and floating feedback text on key events.

## 6. Progression (30 Stages)
- Stage 1–10: Core mastery & onboarding pace.
- Stage 11–20: Escalating hazard/AI speed and tighter objective thresholds.
- Stage 21–30: Champion tier intensity with multi-hazard coordination.

## 7. Performance Targets & Acceptance Criteria
- 60 FPS target at 1280x800 desktop viewport, `< 2ms` frame update budget.
- Zero console errors, zero uncaught exceptions.
- Full lifecycle pass in Chrome 158: launch, input response, pause/resume, stage 1/15/30 selection, restart, close, and reopen.
