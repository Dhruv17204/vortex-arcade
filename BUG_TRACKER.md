# VORTEX ARCADE — BUG TRACKER

## Active / Open Issues
| ID | Area | Severity | Description | Status |
| :--- | :--- | :--- | :--- | :--- |
| `BUG-005` | Browser QA | Low | Live Chrome DevTools connection (`DevToolsActivePort`) unavailable on host for automated visual screenshot pass. | `OPEN` |
| `BUG-006` | Build Size | Low | Vite bundle chunk (`index-*.js`) exceeds 500 KB due to bundled Three.js; consider dynamic `import()` code-splitting in Phase 2. | `OPEN` |
| `BUG-007` | Multiplayer | Medium | `403 Chess Online Arena` and `401 Bouncy Royale Arena` only support Local 2P / AI until WebSocket backend is built in Phase 5; labeled honestly as Local 2P / AI. | `TRACKED` |

## Resolved Issues
| ID | Area | Severity | Description | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| `BUG-001` | Neon Drift 3D | Critical | Car passed through buildings on curves due to negative inner-edge offset and un-offset roadside meshes in `updateCurvedRoad()`. | `RESOLVED (V4)` |
| `BUG-002` | Neon Drift 3D | High | 3D screen-space X axis mirrored relative to camera looking `+Z`, causing `KeyA` to translate car right while nose pointed left. | `RESOLVED (V4)` |
| `BUG-003` | Portal UI | Medium | Hardcoded fake ratings (`4.98`), fake player counts (`142.5K`), and fake rank (`#412`) in homepage and cards. | `RESOLVED (Phase 1)` |
| `BUG-004` | Neon Drift Controls | Medium | Missing steering release stabilization and unbounded drift `lateralVelocity`. | `RESOLVED (V4)` |

## Benchmark History — `test-15-acceptance-audit.mjs` (TEST 14: 3600-Frame Update)
- **Historical Contested Result (2026-12-01):** `239.7ms` / `242.5ms` (`FAIL` vs `< 200ms` threshold) while Vite dev server daemon (`5173`) and live Chrome 158 CDP workload were running concurrently.
- **Reproducible Clean Benchmark Conditions:** Stop background Vite dev server daemon and close Chrome CDP workloads before running `node test-15-acceptance-audit.mjs`.
- **3-Run Verification (Clean Conditions):**
  - Run 1: `131.5ms` (`27,369 updates/sec`) — **PASS** (`16/16`)
  - Run 2: `100.8ms` (`35,714 updates/sec`) — **PASS** (`16/16`)
  - Run 3: `101.2ms` (`35,573 updates/sec`) — **PASS** (`16/16`)
  - **Median:** `101.2ms` (`< 200ms`) — **Conclusion:** Environmental CPU contention, not an engine bottleneck.
- **Batch 4 Clean Benchmark (2026-12-02, Vite daemon stopped):**
  - Run 1: `162.6ms` (`22,141 updates/sec`) — **PASS** (`16/16`)
  - Run 2: `132.3ms` (`27,217 updates/sec`) — **PASS** (`16/16`)
  - Run 3: `139.5ms` (`25,809 updates/sec`) — **PASS** (`16/16`)
  - **Median:** `139.5ms` (`< 200ms`)
