# VORTEX ARCADE — PERMANENT GAME DESIGN BIBLE

Every game built for Vortex Arcade must satisfy these permanent visual, gameplay, and technical standards before moving from `IN DEVELOPMENT` to `PLAYABLE` or `PUBLISHED`.

## 1. Visual Quality Standard
- **No Placeholder Geometry:** Never ship colored cubes/circles as final characters or vehicles in `PUBLISHED` titles.
- **Original Character Design:** Proportional silhouettes, clothing/armor/livery details, idle/move/action/impact animations, and character-specific VFX.
- **Detailed Environments:** Genre-appropriate world dressing (tracks/skyscrapers/barriers/traffic for Racing; arenas/cover for Shooters; stadiums/crowds for Sports; rich boards/lighting for Puzzles).
- **Lighting & Visibility:** Combine Hemisphere + Directional Key + Shadows + Tone Mapping (`ACESFilmicToneMapping` in 3D). Never leave gameplay spaces pitch black.
- **Adaptive Quality Profiles:** Every game must respect `LOW`, `MEDIUM`, `HIGH`, and `ULTRA` via `AssetManager`.

## 2. Original Artwork Rule
- Every game requires unique cover artwork and discovery thumbnails.
- Promotional artwork must never be misrepresented as actual gameplay.
- Zero copyrighted third-party characters, logos, maps, or proprietary assets.

## 3. Gameplay & Control Standard
- Consistent lifecycle via `GameRuntime`: `initialize`, `loadAssets`, `showLoadingState`, `start`, `pause`, `resume`, `restart`, `saveProgress`, `complete`, `dispose`.
- Responsive keyboard, mouse, and mobile touch input with blur/focus safety.
- Deterministic delta-time (`dt`) physics updates and clean WebGL/Canvas teardown on exit.

## 4. Audio & UI Standard
- Procedural Web Audio SFX (engine/impact/UI/score/victory) with mute support.
- Crisp HUD contrasting cleanly over gameplay (`LIVE SCORE`, stage/wave progress, controls guide).
- Honest status indicators (`PUBLISHED`, `PLAYABLE`, `PLANNED`, `LOCAL 2P / AI` vs `ONLINE`).
