# GAME DESIGN BRIEF — 301: RESTAURANT TYCOON

- **Registry ID:** `301-restaurant-tycoon`
- **Legacy ID:** `restaurant-tycoon`
- **Genre:** Simulation & Management
- **Status:** `PLAYABLE` (Phase 2 Upgrade Target -> `PUBLISHED`)
- **Engine:** Canvas 2D Time-Management & Interior Sim

## 1. Gameplay Loop
Run a bustling gourmet bistro across 30 service shifts. Seat arriving diners, take orders, cook dishes on grill/prep stations without burning them, serve plates before patience expires, collect tips, and purchase kitchen/staff upgrades to hit daily revenue targets.

## 2. Visual Identity & Art Direction
Warm sunlit bistro interior: checkered/wood flooring, polished copper cookware, sizzling stove stations, expressive diner avatars, and crisp floating order bubbles.

## 3. Characters / Entities
- **Chef / Host & Staff:** Animated chef with toque hat, walk cycle, tray-carrying pose, and upgradeable sous-chef/waiter helpers.
- **Diners:** Varied customer archetypes (Critics, Families, VIPs) with patience bars and mood icons.

## 4. Environments & Lighting
- **4 Bistro Tiers (30 Stages):** Street Corner Cafe, Coastal Seafood Bistro, Skyline Rooftop Dining, Michelin Grand Salon.

## 5. Maps / Levels / Stages (30 Stages)
- 30 service shifts scaling table count, menu complexity (Burgers, Pasta, Sushi, Desserts), VIP frequency, and revenue goals.

## 6. Core Mechanics & Physics
- Click/keyboard station dispatch, cooking progress timers (Raw -> Ready -> Burnt), combo tip multiplier for fast consecutive serves, and in-shift equipment upgrades (`1/2/3`).

## 7. Controls
- `Mouse / Touch`: Click stations/tables | `1/2/3/4`: Quick-cook / Upgrade | `Space`: Collect all tips / Boost | `P`: Pause | `R`: Restart.

## 8. Animations & VFX
- Sizzling steam particles, floating `+$45 TIP` callouts, happy heart bursts, and angry smoke on burnt/expired orders.

## 9. Sound & Audio Design
- Order bell ding, pan sizzle, cash register cha-ching, and shift complete chime.

## 10. UI & HUD
- Daily Revenue vs. Target bar, Shift Timer, Reputation Stars, Active Upgrades, and Score.

## 11. Progression & Persistence
- 30 shifts with 1–3 star ratings persisted in `localStorage`.

## 12. Assets & Quality Profiles
- Procedural Canvas 2D interior & particle effects scaled by `QUALITY_PROFILES`.

## 13. Performance Targets
- 60 FPS smooth simulation with zero leaked click/timer handlers.

## 14. Acceptance Tests
- Automated test verifying customer spawn, order cooking & serving, revenue accumulation, target shift win, restart, and `destroy()`.
