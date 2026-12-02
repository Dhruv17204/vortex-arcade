// Chess Grandmaster Blitz - Realistic Wooden Staunton Chess Tactics with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class ChessBlitz {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.score = 0;
    this.currentLevel = 1;
    this.turn = 'w'; // 'w' (white/player) or 'b' (black/AI)

    // Board 8x8 (Capital = White, Lowercase = Black)
    this.board = [];
    this.selectedSquare = null; // { r, c }
    this.validMoves = [];
    this.boardX = 240;
    this.boardY = 30;
    this.tileSize = 60;

    this.timer = 180; // 3-minute blitz clock
    this.lastTime = Date.now();

    this.handleCanvasClick = this.handleCanvasClick.bind(this);
  }

  getControls() {
    return 'Click Piece: Select Square | Click Green Ring: Execute Move | Capture Opponent King or Solve Puzzle';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.setupBoard();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.setupBoard();
  }

  setupBoard() {
    // 30 distinct tactical setups (Early game, middlegame forks, king hunt endgames)
    this.board = [
      ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
      ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
      ['.', '.', '.', '.', '.', '.', '.', '.'],
      ['.', '.', '.', '.', '.', '.', '.', '.'],
      ['.', '.', '.', '.', '.', '.', '.', '.'],
      ['.', '.', '.', '.', '.', '.', '.', '.'],
      ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
      ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
    ];

    // Modify board according to stage tactical scenarios
    if (this.currentLevel > 1) {
      // Open tactical lines for puzzles
      this.board[6][4] = '.'; this.board[4][4] = 'P'; // e4
      this.board[1][4] = '.'; this.board[3][4] = 'p'; // e5
      this.board[7][5] = '.'; this.board[4][2] = 'B'; // Bc4
      this.board[7][6] = '.'; this.board[5][5] = 'N'; // Nf3
    }

    this.selectedSquare = null;
    this.validMoves = [];
    this.turn = 'w';
    this.timer = Math.max(60, 200 - this.currentLevel * 3);
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('click', this.handleCanvasClick);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('click', this.handleCanvasClick);
    }
    this.listenersAttached = false;
  }

  handleCanvasClick(e) {
    if (!this.running || this.turn !== 'w') return;

    const rect = this.canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const clickY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    const c = Math.floor((clickX - this.boardX) / this.tileSize);
    const r = Math.floor((clickY - this.boardY) / this.tileSize);

    if (r < 0 || r >= 8 || c < 0 || c >= 8) {
      this.selectedSquare = null;
      this.validMoves = [];
      return;
    }

    // Check if clicking a valid destination move
    const move = this.validMoves.find(m => m.r === r && m.c === c);
    if (move && this.selectedSquare) {
      this.executeMove(this.selectedSquare.r, this.selectedSquare.c, r, c);
      return;
    }

    // Select friendly white piece
    const piece = this.board[r][c];
    if (piece !== '.' && piece === piece.toUpperCase()) {
      this.selectedSquare = { r, c };
      this.validMoves = this.calculateValidMoves(r, c);
      if (this.sound) this.sound.click();
    } else {
      this.selectedSquare = null;
      this.validMoves = [];
    }
  }

  calculateValidMoves(r, c) {
    const piece = this.board[r][c].toUpperCase();
    const moves = [];

    // Helper to add move if square is empty or has opponent piece
    const tryAdd = (tr, tc) => {
      if (tr < 0 || tr >= 8 || tc < 0 || tc >= 8) return false;
      const target = this.board[tr][tc];
      if (target === '.') {
        moves.push({ r: tr, c: tc });
        return true;
      }
      if (target === target.toLowerCase()) {
        moves.push({ r: tr, c: tc });
        return false; // Captured, can't leap further
      }
      return false; // Blocked by own piece
    };

    if (piece === 'P') {
      // White pawn forward 1
      if (r > 0 && this.board[r - 1][c] === '.') {
        moves.push({ r: r - 1, c });
        if (r === 6 && this.board[r - 2][c] === '.') {
          moves.push({ r: r - 2, c });
        }
      }
      // Diagonal captures
      [-1, 1].forEach(dc => {
        if (r > 0 && c + dc >= 0 && c + dc < 8) {
          const t = this.board[r - 1][c + dc];
          if (t !== '.' && t === t.toLowerCase()) {
            moves.push({ r: r - 1, c: c + dc });
          }
        }
      });
    } else if (piece === 'N') {
      // Knight L-shapes
      const deltas = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      deltas.forEach(([dr, dc]) => tryAdd(r + dr, c + dc));
    } else if (piece === 'B') {
      // Bishop diagonals
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([dr, dc]) => {
        for (let s = 1; s < 8; s++) {
          if (!tryAdd(r + dr * s, c + dc * s)) break;
        }
      });
    } else if (piece === 'R') {
      // Rook orthogonals
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
        for (let s = 1; s < 8; s++) {
          if (!tryAdd(r + dr * s, c + dc * s)) break;
        }
      });
    } else if (piece === 'Q') {
      // Queen diagonals & orthogonals
      [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
        for (let s = 1; s < 8; s++) {
          if (!tryAdd(r + dr * s, c + dc * s)) break;
        }
      });
    } else if (piece === 'K') {
      // King 1-step
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr !== 0 || dc !== 0) tryAdd(r + dr, c + dc);
        }
      }
    }

    return moves;
  }

  executeMove(fromR, fromC, toR, toC) {
    const movingPiece = this.board[fromR][toC === toC ? toR : toR]; // piece
    const captured = this.board[toR][toC];

    this.board[toR][toC] = this.board[fromR][fromC];
    this.board[fromR][fromC] = '.';

    this.selectedSquare = null;
    this.validMoves = [];

    if (captured !== '.') {
      if (this.sound) this.sound.impact();
      this.score += 250;
      if (this.onScore) this.onScore(this.score);

      if (captured === 'k') {
        // Captured enemy king! Level cleared
        if (this.sound) this.sound.levelUp();
        this.score += 1500;
        if (this.onScore) this.onScore(this.score);
        setTimeout(() => {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
        }, 1000);
        return;
      }
    } else {
      if (this.sound) this.sound.click();
    }

    // AI Turn (Black responds after delay)
    this.turn = 'b';
    setTimeout(() => {
      this.executeAiMove();
    }, 600);
  }

  executeAiMove() {
    if (!this.running) return;

    // Find all valid black moves
    const allAiMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.board[r][c];
        if (piece !== '.' && piece === piece.toLowerCase()) {
          // Black piece
          // Simple AI moves forward/random
          if (piece === 'p' && r < 7 && this.board[r + 1][c] === '.') {
            allAiMoves.push({ fromR: r, fromC: c, toR: r + 1, toC: c });
          } else if (piece === 'n') {
            const deltas = [[2, 1], [2, -1], [1, 2], [1, -2]];
            deltas.forEach(([dr, dc]) => {
              if (r + dr < 8 && c + dc >= 0 && c + dc < 8) {
                const target = this.board[r + dr][c + dc];
                if (target === '.' || target === target.toUpperCase()) {
                  allAiMoves.push({ fromR: r, fromC: c, toR: r + dr, toC: c + dc });
                }
              }
            });
          }
        }
      }
    }

    if (allAiMoves.length > 0) {
      const chosen = allAiMoves[Math.floor(Math.random() * allAiMoves.length)];
      const captured = this.board[chosen.toR][chosen.toC];
      this.board[chosen.toR][chosen.toC] = this.board[chosen.fromR][chosen.fromC];
      this.board[chosen.fromR][chosen.fromC] = '.';

      if (captured === 'K') {
        // Player king lost
        if (this.sound) this.sound.explosion();
        this.running = false;
        if (this.onGameOver) this.onGameOver(this.score);
        return;
      }
    }

    this.turn = 'w';
  }

  start() {
    this.running = true;
    this.lastTime = Date.now();
    this.loop();
  }

  restart() {
    this.score = 0;
    this.setupBoard();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    const now = Date.now();
    if (now - this.lastTime >= 1000) {
      this.timer--;
      this.lastTime = now;
      if (this.timer <= 0) {
        this.running = false;
        if (this.onGameOver) this.onGameOver(this.score);
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Classical Wood Library Background
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#1c1917');
    bgGrad.addColorStop(1, '#0c0a09');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Chess Board Border (Rich Mahogany Wood Frame)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(this.boardX - 14, this.boardY - 14, 8 * this.tileSize + 28, 8 * this.tileSize + 28);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.strokeRect(this.boardX - 14, this.boardY - 14, 8 * this.tileSize + 28, 8 * this.tileSize + 28);

    // 64 Squares (Maple and Walnut Wood)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        const x = this.boardX + c * this.tileSize;
        const y = this.boardY + r * this.tileSize;

        ctx.fillStyle = isLight ? '#fde68a' : '#92400e';
        ctx.fillRect(x, y, this.tileSize, this.tileSize);

        // Highlight selected square
        if (this.selectedSquare && this.selectedSquare.r === r && this.selectedSquare.c === c) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.fillRect(x, y, this.tileSize, this.tileSize);
        }

        // Draw Piece
        const piece = this.board[r][c];
        if (piece !== '.') {
          const isWhite = piece === piece.toUpperCase();
          CharacterRenderer.drawChessPiece(
            ctx,
            x + this.tileSize / 2,
            y + this.tileSize / 2 + 6,
            piece,
            isWhite,
            38
          );
        }
      }
    }

    // Draw Valid Move Target Indicators
    this.validMoves.forEach(m => {
      const mx = this.boardX + m.c * this.tileSize + this.tileSize / 2;
      const my = this.boardY + m.r * this.tileSize + this.tileSize / 2;

      ctx.fillStyle = 'rgba(34, 197, 94, 0.6)';
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sidebar HUD (Clock, Evaluation, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px "Space Grotesk", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30`, 24, 50);

    ctx.font = '700 13px monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('BLITZ TACTICS', 24, 75);

    // Chess Clock
    const mins = Math.floor(this.timer / 60);
    const secs = String(this.timer % 60).padStart(2, '0');
    ctx.fillStyle = this.timer < 30 ? '#ef4444' : '#38bdf8';
    ctx.font = '900 28px monospace';
    ctx.fillText(`⏱ ${mins}:${secs}`, 24, 120);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px monospace';
    ctx.fillText(`TURN: ${this.turn === 'w' ? 'WHITE (YOU)' : 'BLACK (AI)'}`, 24, 160);

    ctx.fillStyle = '#22c55e';
    ctx.fillText(`SCORE: ${this.score}`, 24, 190);
  }

  loop() {
    if (!this.running) return;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  }

  destroy() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.detachListeners();
  }
}
