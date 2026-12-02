# VORTEX ARCADE 2.0 — MASTER PLAN

- **Status:** Stage 3 — Detailed Specifications (Master Plan Corrections Applied; Genre 1/10 `RAC-001`–`RAC-020` In Review)
- **Target Catalogue:** `200` Original Browser Games (`10` Genres × `20` Games)
- **Tier Distribution:** `40` Flagship (`4`/genre) | `80` Advanced (`8`/genre) | `80` Quick Play (`8`/genre)
- **Core Stack:** Vanilla ES Modules + Vite (`^6.0.0`) + Three.js (`^0.187.0`) + HTML5 Canvas 2D + Web Audio API (`SoundFX`)

---

## 1. Architectural Strategy
1. **Preserve Platform Core:** Retain `index.html`, `src/main.js`, `src/style.css`, `src/registry/game-registry.js`, `src/runtime/game-runtime.js`, `src/shared/assets/asset-manager.js`, `src/audio.js`, and `src/level-system.js`.
2. **Dynamic Code-Splitting (Stage 5+):** Replace static imports of game modules with lazy `import()` loaders per game ID so the portal boots fast without loading unused engines.
3. **Shared Engine Toolkits:**
   - **3D Toolkit (`src/shared/three/`):** Standardized `ACESFilmicToneMapping`, Hemisphere + Directional shadow lighting, `InstancedMesh` world builders, chase/orbit cameras, WebGL context-loss handlers, and strict `dispose()` cleanup.
   - **2D Toolkit (`src/shared/canvas/`):** Fixed-timestep `dt` loop, bounded particle/skid pools, screen-shake, `960×540` logical DPR-capped scaling, and unified touch overlay hooks.
4. **Honest Multiplayer & Persistence:** Client-side `localStorage` persistence for campaign progress/unlocks until a backend database is added; all `MUL` titles are explicitly labeled `Local 2P / AI Bot Party` unless a real WebSocket server is deployed.

---

## 2. Performance Consistency & Quality Profile Budgets
At 60 FPS, the total browser frame window is `16.67 ms` (including browser compositing, input dispatch, and minor GC). At 45 FPS, the total window is `22.22 ms`. Budgets below specify **JS Update + Render CPU/GPU submission time** (`performance.now()`):

| Tier & Profile | Target FPS | JS Update + Render Budget | Max Draw Calls (3D) | Max Triangles (3D) | Shadow Map / DPR Cap |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Flagship 3D (`LOW`)** | 60 FPS (iGPU) | `<= 8.0 ms` | `<= 90` | `<= 70k` | Off / `1.0` |
| **Flagship 3D (`MEDIUM`)** | 60 FPS | `<= 10.0 ms` | `<= 130` | `<= 110k` | `512px` / `1.25` |
| **Flagship 3D (`HIGH`)** | **60 FPS** | **`<= 11.5 ms`** (leaves `>= 5.1 ms` headroom) | `<= 160` | `<= 150k` | `1024px` / `1.5` |
| **Flagship 3D (`ULTRA`)** | **45–60 FPS** | **`<= 16.0 ms`** (higher shadow/DPR/particles) | `<= 180` | `<= 180k` | `2048px` / `1.5` |
| **Advanced (`HIGH`)** | 60 FPS | `<= 8.0 ms` | `<= 100` (3D) | `<= 90k` (3D) | `1024px` / `1.5` |
| **Quick Play (`HIGH`)** | 60 FPS | `<= 4.0 ms` | N/A (Canvas 2D) | N/A | N/A / `2.0` |

---

## 3. Bundle Budgets & Dependency Deduplication
- **Initial Portal JS Bundle (excluding Three.js & game chunks):** `<= 95 KB` gzipped.
- **Initial Portal Loading Target:** `< 1.5 s` to interactive on broadband / `< 3.0 s` on Fast 3G at `1280×800`.
- **Shared Three.js Deduplication:** Configure Vite `build.rollupOptions.output.manualChunks` so `three` is emitted into a single shared, long-lived vendor chunk (`vendor-three-*.js`, loaded on demand when the first 3D game launches). Individual 3D game chunks import from `three` via this shared chunk and never inline duplicate Three.js code.
- **Per-Game Chunk Budgets (Gzipped):**
  - Quick Play (2D): `<= 15 KB`
  - Advanced (2D/3D): `<= 35 KB`
  - Flagship (3D/2D): `<= 65 KB`

---

## 4. Hardware Benchmarks & Browser Support
- **Minimum Desktop Hardware:** 4-core x64 CPU (e.g., Intel Core i3-10100 / AMD Ryzen 3 3200G), `8 GB` RAM, integrated GPU (Intel UHD 630 / Iris Xe / Radeon Vega 8), `1280×720` viewport. Expected: `60 FPS` on Quick Play/Advanced (`LOW`/`MEDIUM`) and `>= 45–60 FPS` on Flagship (`LOW`).
- **Reference Desktop Hardware:** 6-core CPU (Core i5-12400 / Ryzen 5 5600), `16 GB` RAM, entry discrete GPU (GTX 1650 / RX 6400) or Apple M-series / modern Iris Xe, `1280×800` or `1920×1080` viewport. Expected: locked `60 FPS` on `HIGH` across all 200 games.
- **Supported Browsers:** Chrome/Edge `120+`, Firefox `120+`, Safari `17+` (WebGL2 required for 3D titles; HTML5 Canvas 2D supported universally).

---

## 5. Memory Management & Leak Prevention
- **Limits:** `<= 220 MB` peak JS heap (Flagship 3D), `<= 140 MB` (Advanced), `<= 60 MB` (Quick Play).
- **Measurement Methodology:** Chrome DevTools Protocol (`Performance.getMetrics` `JSHeapUsedSize` + `renderer.info.memory`) measured across **10 consecutive launch -> 5s active play -> close -> switch game** cycles. Net heap growth after cycle 10 vs cycle 2 must remain `< 5%`.
- **Mandatory Cleanup Procedure (`destroy()`):**
  1. Cancel `requestAnimationFrame` and clear any timers.
  2. Detach all `window`, `document`, and `canvas` listeners (`keydown`, `keyup`, `blur`, pointer).
  3. Traverse Three.js scene graph: dispose every `geometry`, `material` (including nested textures/maps), and `WebGLRenderTarget`, then call `renderer.dispose()` and null scene/camera references.
  4. Verify `renderer.info.memory.geometries === 0` and `textures === 0` prior to nulling renderer.

---

## 6. Canvas Scaling, Aspect Ratio & Touch Mapping
- **Distortion-Free Scaling:** All 2D games use a fixed logical coordinate space (`960×540`, `16:9`) rendered into a container-fitted canvas (`aspect-ratio: 16/9`, CSS `max-width: 100%; max-height: 100%`) so hitboxes and physics never stretch. 3D games update `camera.aspect = width / height` and `camera.updateProjectionMatrix()` on resize.
- **DPR Clamping:** `dpr = Math.min(window.devicePixelRatio || 1, profileCap)` (`LOW: 1.0`, `MEDIUM: 1.25`, `HIGH: 1.5`, `ULTRA: 1.5` for 3D / `2.0` for 2D).
- **Resize Behavior:** `ResizeObserver` / debounced `resize` updates backing buffer dimensions without resetting game state or losing active input.
- **Touch Input Mapping:** Pointer events map to logical coordinates via `((clientX - rect.left) / rect.width) * logicalW`. Games marked mobile-compatible expose a responsive virtual D-pad / action-button overlay below `900px` viewport width.

---

## 7. Shared Engine Standards
- **Collision Detection:** Fixed-timestep (`dt` clamped `<= 0.05s`) AABB, OBB, circle, and spline-corridor solvers; swept segment checks for high-speed projectiles and vehicles to prevent tunneling.
- **Input Handling:** Centralized key-state map; `window.blur` and `document.visibilitychange` immediately clear all pressed keys to prevent stuck inputs.
- **Pause & Resume:** `GameRuntime.pause()` halts physics `update()` and audio loops while preserving exact state and rendering a high-contrast `PAUSED` overlay.
- **Error Recovery:** Three.js canvas attaches `webglcontextlost` (`e.preventDefault()` + pause + user notice) and `webglcontextrestored` handlers; `GameRuntime` wraps `init`/`update` in error boundaries offering clean restart or return-to-portal.
- **Disposal:** Every engine implements `destroy()` and is verified for zero dangling RAF loops or listeners.

---

## 8. Automated Validation & Acceptance Tests
1. **3600-Frame Headless Update Benchmark:** Physics/update loop executes 3,600 frames in `< 120 ms` (`< 0.034 ms/frame`) on reference hardware.
2. **10-Cycle Switch & Leak Test:** Automated Chrome CDP test launches, runs 5s, closes, and switches across 10 games (including 3D + 2D), asserting `0` console/page errors and `< 5%` net heap delta.
3. **Lifecycle & Input Test:** Verifies `init -> start -> input -> pause -> resume -> blur key-reset -> resize -> restart -> destroy -> reopen` for every engine.
4. **Bundle Budget Check:** Post-build script verifies initial portal chunk `<= 95 KB` gz, single shared Three.js vendor chunk, and per-game chunk limits.

---

## 9. Stage 3 Genre Specification Progress
- [x] **Genre 1 — Racing & Driving (`RAC-001`–`RAC-020`):** `20/20` Design Docs + `20/20` Technical Specs complete (In Review).
- [ ] **Genre 2 — Action & Adventure (`ADV-001`–`ADV-020`):** Pending review approval.
- [ ] **Genre 3 — Puzzle & Brain (`PUZ-001`–`PUZ-020`):** Pending.
- [ ] **Genre 4 — Sports & Competition (`SPO-001`–`SPO-020`):** Pending.
- [ ] **Genre 5 — Shooting & Survival (`SUR-001`–`SUR-020`):** Pending.
- [ ] **Genre 6 — Platformer & Runner (`PLA-001`–`PLA-020`):** Pending.
- [ ] **Genre 7 — Simulation & Management (`SIM-001`–`SIM-020`):** Pending.
- [ ] **Genre 8 — Strategy & Tower Defense (`STR-001`–`STR-020`):** Pending.
- [ ] **Genre 9 — Multiplayer & Party (`MUL-001`–`MUL-020`):** Pending.
- [ ] **Genre 10 — Casual & Arcade (`CAS-001`–`CAS-020`):** Pending.
