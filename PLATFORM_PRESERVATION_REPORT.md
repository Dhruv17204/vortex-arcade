# PLATFORM PRESERVATION REPORT — VORTEX ARCADE 2.0

- **Git Checkpoint:** `ec1b1b4` (`v1-500-checkpoint`)
- **Policy:** Zero deletions or destructive modifications during Stages 1–4.

## 1. Preserved Shared Platform Infrastructure
| File / Directory | Role | Preservation Action |
| :--- | :--- | :--- |
| `package.json` | Vite `^6.0.0`, Three.js `^0.187.0`, ESM scripts | Keep intact; no framework migration. |
| `index.html` | Portal layout, 10 genre filters, search, game modal, stage drawer | Keep structure; update filter counts in Stage 5. |
| `src/style.css` | Portal dark-cinema theme, responsive grid, modal & drawer UI | Keep intact. |
| `src/main.js` | `VortexArcade` app controller, `#game/<id>` routing, launch/teardown | Keep intact; swap static game lookup for lazy loader in Stage 5. |
| `src/registry/game-registry.js` | Registry query, filter, `isLaunchable()`, `getStatusSummary()` | Keep intact; extend for `tier` & `format` filters in Stage 5. |
| `src/runtime/game-runtime.js` | Unified `GameRuntime` (`start`, `pause`, `resume`, `restart`, `setQuality`, `dispose`) | Keep intact. |
| `src/shared/assets/asset-manager.js` | `LOW`/`MEDIUM`/`HIGH`/`ULTRA` quality profiles | Keep intact. |
| `src/audio.js` | Procedural Web Audio `SoundFX` + mute toggle | Keep intact; extend with genre synth presets as needed. |
| `src/level-system.js` | Stage unlock & star persistence (`localStorage`) | Keep intact. |
| `src/artwork-engine.js` & `src/character-renderer.js` | Shared Canvas cover & vector sprite utilities | Keep shared helpers; decouple old cover keys in Stage 5. |

## 2. Old Game-Specific Content (Deferred to Stage 5 Replacement)
- `src/games/` (`211` v1 game files) — **Untouched** until Stage 5.
- `src/renderers/neon-drift-3d.js` — **Untouched** until Stage 5.
- `src/games-data.js` (v1 `GAMES` array) — **Untouched** until Stage 5.
- `GAME_REGISTRY.json` (`500` v1 entries) & `GAME_DESIGNS/` (`190` v1 briefs) — **Untouched** until Stage 5.
- `scripts/generate-registry.mjs` & v1 `test-*.mjs` suites — **Untouched** until Stage 5.
