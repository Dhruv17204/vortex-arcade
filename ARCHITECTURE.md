# VORTEX ARCADE — TECHNICAL ARCHITECTURE

## 1. Existing Stack Audit (Verified)
- **Build Tool:** Vite `^6.0.0` (`package.json`, `"type": "module"`)
- **Frontend:** Vanilla ES Modules + HTML5 + CSS (`src/main.js`, `index.html`, `src/style.css`)
- **3D Engine:** Three.js `^0.187.0` (`src/renderers/neon-drift-3d.js`)
- **2D Engine:** Custom HTML5 Canvas 2D engines (`src/games/*.js`, `src/character-renderer.js`, `src/artwork-engine.js`)
- **Audio:** Web Audio procedural synthesizer (`src/audio.js`)
- **Persistence:** `localStorage` (`LevelSystem` in `src/level-system.js`, high scores, favorites, quality profile)
- **Backend / Database:** None currently deployed (Phase 4/5 roadmap: REST API, PostgreSQL, WebSockets for online multiplayer, object storage for large assets).

## 2. Modular Platform Architecture (Phase 1 Foundation)
```text
vortex-arcade/
├── GAME_REGISTRY.json              # Single source of truth for all 500 games
├── GAME_DESIGNS/                   # Individual production briefs (e.g. 001-neon-drift.md)
├── src/
│   ├── registry/
│   │   └── game-registry.js        # Registry loader, search, genre/status/difficulty filters & sorting
│   ├── runtime/
│   │   └── game-runtime.js         # Standardized 10-step lifecycle wrapper for all game engines
│   ├── shared/
│   │   └── assets/
│   │       └── asset-manager.js    # Adaptive quality (LOW/MED/HIGH/ULTRA) & asset cache/cleanup
│   ├── games/                      # Isolated game implementations (e.g. neon-drift.js + neon-drift-stages.js)
│   ├── renderers/                  # Three.js 3D renderers (e.g. neon-drift-3d.js)
│   ├── main.js                     # Portal controller, hash routing (#genre/:id, #game/:id), 10-genre directory
│   └── style.css                   # Cinematic editorial theme + registry/genre/briefing UI
```

## 3. Game Lifecycle Contract (`GameRuntime`)
Every playable game executes through `GameRuntime`:
1. `initialize(container, canvas, callbacks)`
2. `loadAssets(assetManager)`
3. `showLoadingState(ctx)`
4. `start()`
5. `pause()`
6. `resume()`
7. `restart()`
8. `saveProgress(data)`
9. `complete(result)`
10. `dispose()`

## 4. Routing Architecture
- `#discover` — Editorial Homepage (Hero Spotlight, Trending Playable Games, 10-Genre Directory, Editor's Picks, Local/AI Arena, Player Telemetry)
- `#genre/<genreId>` — Functional Genre View showing all 50 concepts in that genre with status/difficulty/sort filters
- `#game/<gameId>` — Dedicated Game Launch / Production Brief Modal route
