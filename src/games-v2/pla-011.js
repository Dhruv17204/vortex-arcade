import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ShadowTwin extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Move (Shadow Mirrors X) • W/Space: Jump Both • Collect Dual Crystals & Reach Portals • P: Pause';
  }
  setupWorld() {
    this.hero = { x: 180, y: 400, vx: 0, vy: 0, onGround: false };
    this.shadow = { x: 780, y: 400, vx: 0, vy: 0, onGround: false };
    this.stage = 1;
    this.score = 0;
    this.loadStage(1);
  }
  loadStage(n) {
    this.stage = n;
    this.hero = { x: 140, y: 420, vx: 0, vy: 0, onGround: false };
    this.shadow = { x: 820, y: 420, vx: 0, vy: 0, onGround: false };
    if (n === 1) {
      this.platforms = [
        { x: 40, y: 460, w: 380, h: 24 },
        { x: 540, y: 460, w: 380, h: 24 },
        { x: 220, y: 360, w: 140, h: 18 },
        { x: 600, y: 360, w: 140, h: 18 },
        { x: 320, y: 260, w: 120, h: 18 },
        { x: 520, y: 260, w: 120, h: 18 }
      ];
      this.crystals = [
        { x: 290, y: 325, side: 'L', got: false },
        { x: 670, y: 325, side: 'R', got: false }
      ];
      this.spikes = [
        { x: 240, y: 446, w: 36, h: 14 },
        { x: 684, y: 446, w: 36, h: 14 }
      ];
      this.portals = { lx: 380, ly: 215, rx: 580, ry: 215 };
    } else {
      this.platforms = [
        { x: 40, y: 460, w: 400, h: 24 },
        { x: 520, y: 460, w: 400, h: 24 },
        { x: 160, y: 370, w: 120, h: 18 },
        { x: 680, y: 370, w: 120, h: 18 },
        { x: 300, y: 280, w: 130, h: 18 },
        { x: 530, y: 280, w: 130, h: 18 },
        { x: 190, y: 190, w: 120, h: 18 },
        { x: 650, y: 190, w: 120, h: 18 }
      ];
      this.crystals = [
        { x: 220, y: 335, side: 'L', got: false },
        { x: 740, y: 335, side: 'R', got: false },
        { x: 365, y: 245, side: 'L', got: false },
        { x: 595, y: 245, side: 'R', got: false }
      ];
      this.spikes = [
        { x: 280, y: 446, w: 44, h: 14 },
        { x: 636, y: 446, w: 44, h: 14 }
      ];
      this.portals = { lx: 250, ly: 145, rx: 710, ry: 145 };
    }
  }
  stepBody(b, minX, maxX, dt) {
    b.x = Math.max(minX, Math.min(maxX, b.x + b.vx * dt));
    b.vy += 1100 * dt;
    const prevY = b.y;
    b.y += b.vy * dt;
    b.onGround = false;
    for (const p of this.platforms) {
      if (b.x + 12 > p.x && b.x - 12 < p.x + p.w && prevY <= p.y && b.y >= p.y && b.vy >= 0) {
        b.y = p.y;
        b.vy = 0;
        b.onGround = true;
      }
    }
    if (b.y > this.H + 40) {
      this.sound?.hit?.();
      this.loadStage(this.stage);
      return false;
    }
    for (const s of this.spikes) {
      if (b.x + 10 > s.x && b.x - 10 < s.x + s.w && b.y > s.y && b.y - 28 < s.y + s.h) {
        this.sound?.hit?.();
        this.loadStage(this.stage);
        return false;
      }
    }
    return true;
  }
  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.hero.vx = move * 240;
    this.shadow.vx = -move * 240;
    if (this.input.consumePress('Space') || this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) {
      if (this.hero.onGround) { this.hero.vy = -480; this.sound?.jump?.(); }
      if (this.shadow.onGround) { this.shadow.vy = -480; }
    }
    if (!this.stepBody(this.hero, 20, 464, dt)) return;
    if (!this.stepBody(this.shadow, 496, 940, dt)) return;

    for (const c of this.crystals) {
      if (c.got) continue;
      const b = c.side === 'L' ? this.hero : this.shadow;
      if (Math.hypot(b.x - c.x, (b.y - 16) - c.y) < 26) {
        c.got = true;
        this.score += 150;
        this.reportScore(this.score);
        this.sound?.collect?.();
      }
    }
    const allGot = this.crystals.every(c => c.got);
    const lReady = Math.hypot(this.hero.x - this.portals.lx, (this.hero.y - 16) - this.portals.ly) < 28;
    const rReady = Math.hypot(this.shadow.x - this.portals.rx, (this.shadow.y - 16) - this.portals.ry) < 28;
    if (allGot && lReady && rReady) {
      this.score += 300;
      this.reportScore(this.score);
      if (this.stage === 1) this.loadStage(2);
      else this.finishStage(3);
    }
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#111827'; ctx.fillRect(480, 0, 480, this.H);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(480, 0); ctx.lineTo(480, this.H); ctx.stroke();

    ctx.fillStyle = '#334155';
    for (const p of this.platforms) ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.fillStyle = '#ef4444';
    for (const s of this.spikes) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + s.h);
      ctx.lineTo(s.x + s.w / 2, s.y);
      ctx.lineTo(s.x + s.w, s.y + s.h);
      ctx.closePath(); ctx.fill();
    }

    for (const c of this.crystals) {
      if (c.got) continue;
      ctx.fillStyle = c.side === 'L' ? '#38bdf8' : '#c084fc';
      ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill();
    }

    const unlocked = this.crystals.every(c => c.got);
    ctx.strokeStyle = unlocked ? '#22c55e' : '#64748b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.portals.lx, this.portals.ly, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(this.portals.rx, this.portals.ry, 18, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.hero.x - 12, this.hero.y - 30, 24, 30);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(this.shadow.x - 12, this.shadow.y - 30, 24, 30);

    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SHADOW TWIN • STAGE ${this.stage}/2 • CRYSTALS: ${this.crystals.filter(c => c.got).length}/${this.crystals.length} • SCORE: ${this.score}`, 20, 30);
  }
}
export default ShadowTwin;
