---
name: upgrade-game
description: Upgrade a single Vortex Arcade 2.0 game (e.g. /upgrade-game CAS-006) through the 6-role multi-agent factory pipeline with automated browser QA, independent review, tracker update, and report generation.
---

# /upgrade-game — Single-Game Factory Pipeline

## Usage
`/upgrade-game <GAME_ID>` (e.g., `/upgrade-game CAS-006`, `/upgrade-game RAC-002`)

## Execution Steps
1. Look up `<GAME_ID>` in `GAME_CATALOGUE_200.json` and `VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json` to confirm its module path, genre, and tier (`Standard` vs `Flagship`).
2. Ensure the production preview server (`http://127.0.0.1:4175/`) and Chrome CDP (`127.0.0.1:9222`) are running, or let the QA harness start/verify them.
3. Run the `run_workflow` orchestrator `scripts/factory/upgrade_game_workflow.py` with `Args={"game_id": "<GAME_ID>", "mode": "upgrade"}`.
   - **Phase 1 (Inspection & Genre Spec, parallel, `flash`):** Game Inspector + Genre Specialist (loads `.agents/skills/genre-<slug>/SKILL.md`).
   - **Phase 2 (Implementation, `inherit`):** Gameplay & Visual Engineer upgrades `src/games-v2/<file>.js` with real `this.level` progression, responsive desktop/mobile controls, and distinct genre visuals.
   - **Phase 3 (QA & Performance, `flash`):** QA Engineer runs `npm run build`, `test-platform-foundation.mjs`, `test-portal-ui.mjs`, and `scripts/factory/qa_runner.mjs <GAME_ID>` (20s Desktop + 15s Mobile for Standard; 3x60s Desktop + 1x60s Mobile + Edge for Flagship).
   - **Phase 4 (Independent Review & Repair Loop, `flash`):** Independent Reviewer audits `git diff`, screenshots, and QA JSON. If rejected, loops back to Phase 2 once before escalating.
4. Update `VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json` via `node scripts/factory/update_tracker.mjs` and regenerate `reports/factory/DASHBOARD.md`, `reports/factory/DASHBOARD.html`, and `reports/factory/<GAME_ID>.md`.
5. Commit verified changes with `feat(<id-lower>): upgrade gameplay, visuals & verified QA` (only if Independently Approved).
