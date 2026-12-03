import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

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
        this.fx.burst(c.x, c.y, { count: 14, colors: [c.side === 'L' ? '#38bdf8' : '#c084fc', '#ffffff'], speed: 140 });
        this.fx.floatText(c.x, c.y - 20, '+150', '#facc15', 15);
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
    // Dual Light / Shadow Mirrored Sanctuaries
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 480, this.H);
    ctx.fillStyle = '#150b24'; ctx.fillRect(480, 0, 480, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.14)', 0);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 0); ctx.lineTo(480, this.H); ctx.stroke();

    for (const p of this.platforms) {
      const rightSide = p.x >= 480;
      drawBevelBlock(ctx, p.x, p.y, p.w, p.h, rightSide ? '#6d28d9' : '#1d4ed8', '#1e293b', 4, rightSide ? '#c084fc' : '#38bdf8');
    }

    for (const s of this.spikes) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + s.h);
      ctx.lineTo(s.x + s.w / 2, s.y);
      ctx.lineTo(s.x + s.w, s.y + s.h);
      ctx.closePath(); ctx.fill();
    }

    for (const c of this.crystals) {
      if (c.got) continue;
      if (c.side === 'L') drawOrb(ctx, c.x, c.y, 10, '#ffffff', '#38bdf8', '#0284c7');
      else drawOrb(ctx, c.x, c.y, 10, '#ffffff', '#c084fc', '#6b21a8');
    }

    const unlocked = this.crystals.every(c => c.got);
    for (const [px, py, col] of [[this.portals.lx, this.portals.ly, '#38bdf8'], [this.portals.rx, this.portals.ry, '#c084fc']]) {
      ctx.strokeStyle = unlocked ? '#4ade80' : col; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.stroke();
      if (unlocked) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.25)'; ctx.fill();
      }
    }

    drawCharacterSprite(ctx, this.hero.x, this.hero.y, { scale: 1.05, bodyCol: '#38bdf8', trimCol: '#facc15', facing: 1, shadow: false });
    drawCharacterSprite(ctx, this.shadow.x, this.shadow.y, { scale: 1.05, bodyCol: '#c084fc', trimCol: '#f8fafc', facing: -1, shadow: false });

    drawGlassHud(ctx, this.W, 'SHADOW TWIN', [
      { label: 'STAGE', value: `${this.stage}/2`, color: '#c084fc' },
      { label: 'CRYSTALS', value: `${this.crystals.filter(c => c.got).length}/${this.crystals.length}`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default ShadowTwin;
