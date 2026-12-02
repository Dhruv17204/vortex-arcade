# DEVELOPMENT ROADMAP — VORTEX ARCADE 2.0

## Stage 1 — Project Audit & Backup (COMPLETE)
- [x] Full inventory of platform infrastructure vs old game files.
- [x] Recoverable Git checkpoint `v1-500-checkpoint` (`ec1b1b4`).

## Stage 2 — 200-Game Catalogue (APPROVED BASELINE)
- [x] `GAME_CATALOGUE_200.json` created: `10` genres × `20` games (`40` Flagship, `80` Advanced, `80` Quick Play).
- [x] `0` exact title overlaps with v1 500-game catalogue.

## Stage 3 — Detailed Design & Technical Specifications (IN PROGRESS)
- [x] **Genre 1:** Racing & Driving (`RAC-001`–`RAC-020`) — `20` Design Docs + `20` Tech Specs (In Review).
- [ ] **Genre 2:** Action & Adventure (`ADV-001`–`ADV-020`)
- [ ] **Genre 3:** Puzzle & Brain (`PUZ-001`–`PUZ-020`)
- [ ] **Genre 4:** Sports & Competition (`SPO-001`–`SPO-020`)
- [ ] **Genre 5:** Shooting & Survival (`SUR-001`–`SUR-020`)
- [ ] **Genre 6:** Platformer & Runner (`PLA-001`–`PLA-020`)
- [ ] **Genre 7:** Simulation & Management (`SIM-001`–`SIM-020`)
- [ ] **Genre 8:** Strategy & Tower Defense (`STR-001`–`STR-020`)
- [ ] **Genre 9:** Multiplayer & Party (`MUL-001`–`MUL-020`)
- [ ] **Genre 10:** Casual & Arcade (`CAS-001`–`CAS-020`)

## Stage 4 — User Review & Sign-Off
- [ ] Final review of all 200 design & technical specifications.

## Stage 5 — Safe Replacement (Blocked until Stage 4 Approval)
- [ ] Verify `v1-500-checkpoint`, remove old v1 game files, wire dynamic loader + `GAME_REGISTRY.json` (`200` `Planned` entries), verify portal boot.

## Stage 6 — Batch Game Development (20 Batches × 10 Games)
- [ ] Develop, integrate, and Chrome-verify all 200 games in 10-game batches.

## Stage 7 — Final Quality Audit
- [ ] Verify exact `200` (`40/80/80`) counts, zero old games, full QA & `FINAL_ACCEPTANCE_REPORT.md`.
