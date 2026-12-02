# GAME DESIGN BRIEF — 403: CHESS ONLINE ARENA

- **Registry ID:** `403-chess-online-arena`
- **Legacy ID:** `chess-online`
- **Genre:** Multiplayer & Party
- **Engine:** Canvas 2D Staunton Chess (Local 2P Pass & Play / AI)

## 1. Gameplay Loop & Mechanics
Play classic strategic chess on a handcrafted wooden Staunton board across 30 tactical difficulty/puzzle-match tiers. Supports legal move highlighting, castling/promotion rules, checkmate/stalemate detection, and local 2P pass-and-play or AI opponent (explicitly labeled Local 2P / AI until Phase 5 WebSockets).

## 2. Visual Identity, Characters & Environments
- **Board & Pieces:** Rich walnut & maple 8×8 board with sculpted Staunton piece silhouettes and golden legal-move indicators.

## 3. Stages (30), Controls & Audio
- **30 Stages:** Scaling AI search/tactical depth and opening scenarios.
- **Controls:** `Mouse Click`: Select Piece & Legal Target Square | `P`: Pause | `R`: Restart.
- **Audio:** `click()`, `score()`, `impact()`, `levelUp()`.

## 4. UI, Progression, Performance & Acceptance
- Active Turn indicator, Captured Pieces / Score, Stage level, 30-stage progression, 60 FPS target, and live Chrome 158 verification.
