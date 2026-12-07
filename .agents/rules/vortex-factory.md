---
description: Critical engineering guardrails for Vortex Arcade 2.0 Automated Game Development Factory
trigger: always_on
---

# Vortex Arcade 2.0 Factory Engineering Rules

1. **Preserve Catalogue & IDs:** Never rename, delete, or alter any of the 200 game IDs in `GAME_CATALOGUE_200.json`, `GAME_REGISTRY.json`, or `src/v2/catalogue-loader.js`.
2. **Shared Runtime Safety:** Preserve `src/shared/v2/` APIs (`BaseCanvas2DGame`, `BaseThreeGame`, `RacingHud`, `visual-fx.js`, etc.). During parallel `/upgrade-batch` runs, **DO NOT** edit `src/shared/v2/` — keep edits strictly scoped to `src/games-v2/<game-file>.js`. Any required shared-system change must be serialized and followed by `node test-platform-foundation.mjs` and `node test-portal-ui.mjs`.
3. **Honest Acceptance Gates:** Never mark a game complete from a build pass or code inspection alone. Every game must pass: Production Build, Launch/Close, Core Gameplay & Controls, Objectives & `this.level` (1–30) Progression, Visual Quality, Zero Runtime Errors/Missing Assets, Desktop & Mobile, Performance, Regression, and Independent Reviewer Approval.
4. **Honest Multiplayer:** Never claim online/networked multiplayer unless real WebSocket/WebRTC transport exists. Local pass-and-play or AI bots must be labeled accurately.
5. **Reversible Commits & Provenance:** Only use verified CC0/procedural assets documented in `ASSETS_AND_LICENSES.md`. Commit each verified game cleanly (`feat(<id>): ...`) and never auto-merge unverified work into `main`.
