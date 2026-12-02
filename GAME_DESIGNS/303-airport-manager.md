# GAME DESIGN BRIEF — 303: AIRPORT MANAGER

- **Registry ID:** `303-airport-manager`
- **Genre:** Simulation & Management
- **Engine:** Canvas 2D Airfield & Gate Operations Sim

## 1. Gameplay Loop & Mechanics
Operate an international airport across 30 operational shifts. Assign incoming aircraft to open Runways (`1/2/3`), fuel & board passengers at Gates, clear departures before holding-pattern patience runs out, and hit daily flight revenue targets.

## 2. Visual Identity, Characters & Environments
- **Airfield & Fleet:** Crisp top-down sunlit tarmac, numbered runways, passenger terminal gates, animated commuter jets, wide-body airliners, and luggage/fuel carts.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Scaling arrival frequency, runway/gate capacity, storm delays, and revenue targets.
- **Controls:** `Mouse Click`: Assign Plane to Gate / Dispatch Takeoff | `1/2/3`: Quick-Assign Gate | `Space`: Fast Dispatch | `P`: Pause | `R`: Restart.
- **Audio:** `click()`, `coin()`, `impact()`, `levelUp()`.

## 4. UI, Progression, Performance & Acceptance
- Revenue vs. Target, Flights Cleared, Gate Status, Shift Timer, 30-stage progression, 60 FPS target, and live Chrome 158 verification.
