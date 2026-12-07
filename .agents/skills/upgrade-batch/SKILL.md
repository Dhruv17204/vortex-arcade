---
name: upgrade-batch
description: Upgrade a batch of Vortex Arcade 2.0 games in a genre (e.g. /upgrade-batch racing 5) using isolated parallel workspace:"share" agents while forbidding concurrent shared-runtime edits.
---

# /upgrade-batch — Parallel Genre Batch Factory

## Usage
`/upgrade-batch <genre_or_prefix> <count>` (e.g., `/upgrade-batch puzzle 5`, `/upgrade-batch racing 3`)

## Execution Steps
1. Query `VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json` for up to `<count>` games matching `<genre_or_prefix>` whose `factoryStatus` is not `"Independently approved"`.
2. Verify all selected games target distinct `src/games-v2/*.js` files. **Strictly forbid** any edits to `src/shared/v2/` during parallel batch execution.
3. Run `scripts/factory/upgrade_game_workflow.py` in batch mode (`Args={"game_ids": [...], "mode": "batch"}`), which fans out `parallel()` across games using `workspace="share"` per game, then merges verified per-game commits sequentially.
4. Run `npm run build`, `node test-platform-foundation.mjs`, and `node test-portal-ui.mjs` after integrating the batch.
5. Regenerate `VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json` and `reports/factory/DASHBOARD.md` / `DASHBOARD.html`.
