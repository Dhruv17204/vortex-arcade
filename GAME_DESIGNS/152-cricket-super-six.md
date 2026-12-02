# GAME DESIGN BRIEF — 152: CRICKET SUPER SIX

- **Registry ID:** `152-cricket-super-six`
- **Legacy ID:** `cricket-super-six`
- **Genre:** Sports & Competition
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Sports Timing & Ballistics Engine

## 1. Gameplay Loop
High-energy 6-over / target-chase cricket tournaments across 30 stages. Players read bowler pace/spin/swing, time lofted drives, sweeps, and straight sixes (`A`/`W`/`D`/`Space`), chase target runs before wickets or balls run out, and climb the championship ladder.

## 2. Visual Identity & Art Direction
Broadcast-grade sunlit and floodlit cricket oval: 22-yard pitch strip, boundary rope, sightscreen, animated fielders, and stadium stands.

## 3. Characters / Athletes
- **Batsman & Bowler:** Proportional animated cricketers with helmets, pads, bat swing follow-through, bowler run-up, and diving fielders.

## 4. Environments & Lighting
- **4 Venues (30 Stages):** Green Seamer Oval, Dusty Spin Track, Twilight Day-Night Stadium, World Cup Final Bowl.

## 5. Maps / Levels / Stages (30 Stages)
- 30 match challenges scaling target runs, overs/balls available, bowler variations (fast, yorker, googly, bouncer), and fielder speed.

## 6. Core Mechanics & Physics
- Timing meter (Early / Perfect / Late), directional shot selection (`A` leg, `W` straight, `D` off), pitch bounce physics, boundary (`4`/`6`) detection, caught/bowled/LBW wicket rules.

## 7. Controls
- `A` / `Left`: Leg-side Shot | `W` / `Up`: Straight Drive | `D` / `Right`: Off-side Shot | `Space`: Lofted Power Hit | `R`: Restart.

## 8. Animations & VFX
- Bowler run-up, pitch bounce ring, bat-ball impact flash, ball arc shadow over outfield, and `SIX! +6` / `FOUR! +4` stadium banners.

## 9. Sound & Audio Design
- Crisp willow-on-leather crack, stump rattle on bowled, crowd cheer on boundaries, and umpire signal chime.

## 10. UI & HUD
- Broadcast scorebug (`RUNS/WICKETS`, `OVERS`, `TARGET`, `NEED X FROM Y BALLS`), timing feedback badge, and stage indicator.

## 11. Progression & Persistence
- 30 tournament stages with 1–3 stars based on remaining wickets/balls.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D oval & crowd density scaled by quality profile.

## 13. Performance Targets
- 60 FPS deterministic ballistics and clean `destroy()`.

## 14. Acceptance Tests
- Automated test verifying bowler delivery, shot timing & run scoring, wicket loss, target chase win, restart, and `destroy()`.
