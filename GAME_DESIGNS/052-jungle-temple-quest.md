# GAME DESIGN BRIEF — 052: JUNGLE TEMPLE QUEST

- **Registry ID:** `052-jungle-temple-quest`
- **Legacy ID:** `jungle-runner`
- **Genre:** Action & Adventure
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Side-Scrolling Action-Adventure

## 1. Gameplay Loop
Guide an expedition archaeologist through dense jungle ruins and ancient temples across 30 stages, leaping over spike pits, sliding beneath dart traps, defeating temple guardians, and collecting Golden Idols to reach the exit portal.

## 2. Visual Identity & Art Direction
Lush emerald canopy, golden sunbeams, carved Mayan/Aztec temple masonry, glowing jade relics, and torchlit subterranean chambers.

## 3. Characters / Entities
- **Explorer:** Proportional adventurer with fedora/pack, running limb cycle, jump/slide poses, and whip/torch action.
- **Hazards & Foes:** Rolling boulders, dart totems, temple panthers, and collapsing stone bridges.

## 4. Environments & Lighting
- **4 Jungle Biomes (30 Stages):** Emerald Canopy, Mossy Courtyard, Torchlit Catacombs, Golden Sun Vault.

## 5. Maps / Levels / Stages (30 Stages)
- 30 progressive stages scaling gap widths, trap rhythms, idol placements, and target distance/idol quotas.

## 6. Core Mechanics & Physics
- Variable-height jump, double-jump / vine-leap, low slide, hazard collision with heart/shield protection, and idol combo streaks.

## 7. Controls
- `W` / `Up` / `Space`: Jump | `S` / `Down`: Slide | `A`/`D`: Air/Lane micro-control | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Parallax jungle foliage, dust puffs on landing, sparkling idol pickups, and stone crumble debris.

## 9. Sound & Audio Design
- Jump spring, slide rustle, idol chime, trap warning, and victory fanfare.

## 10. UI & HUD
- Hearts/Shields, Idols collected, Stage progress bar, Combo multiplier, and Score.

## 11. Progression & Persistence
- 30 stages with 1–3 stars and `localStorage` best score persistence.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D parallax layers and particle density scaled by quality profile.

## 13. Performance Targets
- Smooth 60 FPS scrolling with deterministic frame-delta physics.

## 14. Acceptance Tests
- Automated test verifying jump, slide, obstacle collision, idol scoring, stage completion, pause/resume, restart, and `destroy()`.
