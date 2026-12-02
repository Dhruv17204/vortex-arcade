# GAME DESIGN BRIEF — 251: SKYBOUND RUNNER

- **Registry ID:** `251-skybound-runner`
- **Legacy ID:** `skybound-runner`
- **Genre:** Platformer & Runner
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Aerial Platformer

## 1. Gameplay Loop
Sprint across sunlit floating sky islands across 30 altitude stages. Time jumps, double-jumps, air dashes, and low slides across crumbling cloud bridges, wind turbines, and golden sky rings to reach the Citadel Portal.

## 2. Visual Identity & Art Direction
Bright Studio-Ghibli-inspired sky-island palette: alabaster clouds, emerald cliff-tops, ancient wind-stone ruins, golden sunbeams, and crisp character silhouettes.

## 3. Characters / Entities
- **Sky Runner (Aero):** Proportional parkour runner with billowing scarf, dynamic sprint/leap/slide poses, and wind-trail ribbons.

## 4. Environments & Lighting
- **4 Sky Layers (30 Stages):** Sunlit Cloud Archipelago, Windmill Terrace, Sunset Storm Front, Stratosphere Sanctuary.

## 5. Maps / Levels / Stages (30 Stages)
- 30 stages scaling island gap lengths, moving platforms, wind updrafts, spike crystals, and Sky Gem quotas.

## 6. Core Mechanics & Physics
- Coyote-time jump, double-jump, air-dash (`D` / `Shift`), low slide (`S` / `Down`), spring pads, and wind updrafts.

## 7. Controls
- `W` / `Up` / `Space`: Jump & Double-Jump | `S` / `Down`: Slide / Fast-Fall | `Shift` / `D`: Air Dash | `R`: Restart | `P`: Pause.

## 8. Animations & VFX
- Scarf physics trail, cloud puff bursts on double-jump, speed wind streaks on dash, and gem collection sparkles.

## 9. Sound & Audio Design
- Wind whoosh on jump/dash, crystal chime on gem pickup, stone landing thud, and portal clear fanfare.

## 10. UI & HUD
- Stage progress bar, Sky Gems collected, Dash charge indicator, Combo streak, and Score.

## 11. Progression & Persistence
- 30 sky stages with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D multi-layer cloud parallax scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS smooth platformer physics with zero input lag.

## 14. Acceptance Tests
- Automated test verifying jump, double-jump, slide, platform landing, fall game-over, stage goal win, restart, and `destroy()`.
