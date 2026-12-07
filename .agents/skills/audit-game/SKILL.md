---
name: audit-game
description: Run a standalone deep verification and Independent Review audit on a Vortex Arcade 2.0 game (e.g. /audit-game RAC-001) without modifying gameplay unless defects are found.
---

# /audit-game — Deep QA & Independent Audit

## Usage
`/audit-game <GAME_ID>` (e.g., `/audit-game RAC-001`, `/audit-game CAS-006`)

## Execution Steps
1. Run `npm run build`, `node test-platform-foundation.mjs`, and `node test-portal-ui.mjs`.
2. Run `node scripts/factory/qa_runner.mjs <GAME_ID> --deep` (full Desktop + Mobile gameplay, progression, error/asset checks, and 60s performance benchmarks).
3. Launch an Independent Reviewer agent (`flash`) to inspect the QA telemetry, screenshots, and `src/games-v2/<file>.js` against the matching `.agents/skills/genre-*/SKILL.md` acceptance criteria.
4. Update `VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json` and write `reports/factory/<GAME_ID>.md` + regenerate `reports/factory/DASHBOARD.md`.
