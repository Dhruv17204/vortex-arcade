# VORTEX ARCADE — ARCHITECTURE & DESIGN DECISIONS LOG

## ADR-001: Preserve Existing Vite 6 + ES Modules + Three.js Stack for Phase 1
- **Date:** 2026-12-01
- **Context:** The master specification mentions React/TypeScript/Phaser/PostgreSQL as target platform stack, while Section 17 explicitly instructs: *"Inspect the existing project... Do not replace working project architecture without a clear technical reason. Keep the existing working games operational."*
- **Decision:** Keep the working Vite 6 + ES Modules + Three.js + HTML5 Canvas architecture operational during Phase 1 while organizing new platform modules cleanly under `src/registry/`, `src/runtime/`, and `src/shared/assets/`. Defer React/TypeScript shell migration, Phaser 3 integration, and PostgreSQL/WebSocket backend to dedicated later phases.
- **Consequences:** Zero regression on all 20 working games and all 6 existing test suites while establishing clean modular boundaries for 500-game scaling.

## ADR-002: Eliminate All Fake Telemetry, Player Counts & Ratings
- **Date:** 2026-12-01
- **Context:** The existing `index.html` and `src/games-data.js` displayed hardcoded placeholder numbers (`★ 4.98 RATING`, `142.5K ACTIVE DRIVERS`, `#412` leaderboard rank, `175.8K` plays).
- **Decision:** Remove all fabricated counts/ratings/leaderboard ranks. Display only real local telemetry (earned stars, unlocked stages, saved local high scores, and exact registry status counts).

## ADR-003: Honest Development Status & Launch Gating
- **Date:** 2026-12-01
- **Context:** 480 of the 500 games in `GAME_REGISTRY.json` are `PLANNED`.
- **Decision:** Only `PUBLISHED` and `PLAYABLE` games expose a Play button and launch `GameRuntime`. `PLANNED` games display their production brief modal and honest `PLANNED` badge.

## 2026-12-01 — Phase 2.2: Rename Game 401 to Bouncy Royale Arena
- **Decision:** Renamed `401` from `"Fall Guys Arena"` to `"Bouncy Royale Arena"` (`401-bouncy-royale-arena`, legacy ID `bouncy-royale-arena`) with an original spherical acrobat character (spring boots, glowing visor, crest antenna) and `onStageComplete` 30-stage progression.
- **Reason:** Eliminate any third-party brand imitation while keeping all 30 obstacle-course stages and physics gameplay intact.
