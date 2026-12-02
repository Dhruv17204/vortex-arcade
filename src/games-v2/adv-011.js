import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class EchoesOfAstris extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Move • E / Space: Sound-Wave Echo Pulse (Reveals Bridges & Stuns Beasts) • P: Pause';
  }

  setupWorld() {
    this.px = 80;
    this.py = 270;
    this.hp = 100;
    this.echoTimer = 0;
    this.echoCooldown = 0;
    this.chimes = [
      { x: 260, y: 150, lit: false },
      { x: 520, y: 390, lit: false },
      { x: 820, y: 270, lit: false }
    ];
    this.bridges = [
      { x: 180, y: 210, w: 120, h: 110, revealed: false },
      { x: 420, y: 230, w: 130, h: 160, revealed: false },
      { x: 670, y: 210, w: 130, h: 120, revealed: false }
    ];
    this.beasts = [
      { x: 340, y: 260, vx: 0, vy: 85, stun: 0 },
      { x: 610, y: 270, vx: 0, vy: -95, stun: 0 }
    ];
    this.chimesLit = 0;
  }

  update(dt) {
    if (this.echoCooldown > 0) this.echoCooldown -= dt;
    if (this.echoTimer > 0) this.echoTimer -= dt;

    if ((this.input.consumePress('KeyE') || this.input.consumePress('Space')) && this.echoCooldown <= 0) {
      this.echoTimer = 3.2;
      this.echoCooldown = 0.8;
      for (const b of this.bridges) {
        if (Math.hypot(b.x + b.w / 2 - this.px, b.y + b.h / 2 - this.py) < 260) {
          b.revealed = true;
        }
      }
      for (const beast of this.beasts) {
        if (Math.hypot(beast.x - this.px, beast.y - this.py) < 220) {
          beast.stun = 2.6;
          this.reportScore(this.score + 75);
        }
      }
      if (this.sound?.click) this.sound.click();
    }

    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    const nx = Math.max(30, Math.min(this.W - 30, this.px + mx * 210 * dt));
    const ny = Math.max(40, Math.min(this.H - 40, this.py + my * 210 * dt));

    // Check if stepping into unrevealed chasm band
    let blockedByChasm = false;
    for (const b of this.bridges) {
      if (!b.revealed && nx > b.x && nx < b.x + b.w && ny > b.y && ny < b.y + b.h) {
        blockedByChasm = true;
      }
    }
    if (!blockedByChasm) {
      this.px = nx;
      this.py = ny;
    }

    for (const c of this.chimes) {
      if (!c.lit && Math.hypot(c.x - this.px, c.y - this.py) < 34) {
        c.lit = true;
        this.chimesLit++;
        this.reportScore(this.score + 350);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const beast of this.beasts) {
      if (beast.stun > 0) {
        beast.stun -= dt;
        continue;
      }
      beast.y += beast.vy * dt;
      if (beast.y < 80 || beast.y > this.H - 80) beast.vy *= -1;
      if (Math.hypot(beast.x - this.px, beast.y - this.py) < 26) {
        this.hp = Math.max(0, this.hp - 35 * dt);
      }
    }

    if (this.chimesLit >= this.chimes.length) {
      this.finishStage(this.hp >= 70 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(0, 0, this.W, this.H);

    // Chasm bridges
    for (const b of this.bridges) {
      ctx.fillStyle = b.revealed ? 'rgba(56, 189, 248, 0.35)' : 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.revealed ? '#38bdf8' : '#334155';
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }

    // Echo ring
    if (this.echoTimer > 2.4) {
      const rad = (3.2 - this.echoTimer) * 280;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.px, this.py, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const c of this.chimes) {
      ctx.fillStyle = c.lit ? '#4ade80' : '#facc15';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const beast of this.beasts) {
      ctx.fillStyle = beast.stun > 0 ? '#64748b' : '#f43f5e';
      ctx.fillRect(beast.x - 14, beast.y - 14, 28, 28);
    }

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`CHIMES: ${this.chimesLit}/${this.chimes.length} • HP: ${Math.round(this.hp)}% • E/Space: Echo Pulse`, 20, 30);
  }
}

export default EchoesOfAstris;
