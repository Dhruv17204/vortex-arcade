import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SkyhookExpress extends BaseCanvas2DGame {
  getControls() {
    return 'W/S or Up/Down: Switch Zip-Line Rail • Space: Duck Beam • Snag Supply Crates • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.rails = [160, 270, 380];
    this.railIdx = 1;
    this.px = 180;
    this.duckTimer = 0;
    this.dist = 0;
    this.targetDist = 2000 + this.level * 200;
    this.crates = [{ x: 480, rail: 1 }, { x: 760, rail: 0 }];
    this.beams = [{ x: 640, rail: 1 }];
    this.hp = 3;
  }

  update(dt) {
    this.time += dt;
    if (this.duckTimer > 0) this.duckTimer -= dt;
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) {
      this.railIdx = Math.max(0, this.railIdx - 1);
      this.fx.burst(this.px, this.rails[this.railIdx], { count: 8, colors: ['#38bdf8', '#facc15'], speed: 120 });
    }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) {
      this.railIdx = Math.min(2, this.railIdx + 1);
      this.fx.burst(this.px, this.rails[this.railIdx], { count: 8, colors: ['#38bdf8', '#facc15'], speed: 120 });
    }
    if (this.input.consumePress('Space')) {
      this.duckTimer = 0.55;
    }

    const spd = 280 + this.level * 12;
    this.dist += spd * dt * 0.4;
    if (Math.random() < 0.35) this.fx.trail(this.px - 10, this.rails[this.railIdx] - 12, { color: '#facc15', size: 3.5, life: 0.22, vx: -120 });

    for (const c of this.crates) {
      c.x -= spd * dt;
      if (c.x < -30) {
        c.x = 980 + Math.random() * 140;
        c.rail = Math.floor(Math.random() * 3);
      }
      if (c.rail === this.railIdx && Math.abs(c.x - this.px) < 28) {
        this.reportScore(this.score + 150);
        this.fx.burst(c.x, this.rails[c.rail], { count: 16, colors: ['#facc15', '#fff'], speed: 170 });
        this.fx.floatText(c.x, this.rails[c.rail] - 24, '+150 SUPPLY!', '#facc15', 15);
        c.x = 980 + Math.random() * 140;
        c.rail = Math.floor(Math.random() * 3);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const b of this.beams) {
      b.x -= spd * dt;
      if (b.x < -30) {
        b.x = 980 + Math.random() * 160;
        b.rail = Math.floor(Math.random() * 3);
      }
      if (b.rail === this.railIdx && Math.abs(b.x - this.px) < 24 && this.duckTimer <= 0) {
        this.hp--;
        b.x = 980 + Math.random() * 160;
        this.fx.burst(this.px, this.rails[this.railIdx], { count: 16, colors: ['#ef4444', '#facc15'], speed: 180 });
        this.fx.shake(6, 0.16);
        if (this.sound?.hit) this.sound.hit();
        if (this.hp <= 0) {
          this.failGame();
          return;
        }
      }
    }

    if (this.dist >= this.targetDist) {
      this.finishStage(this.hp === 3 ? 3 : 2);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#0284c7', '#7dd3fc', '#fde68a', { time: this.time, sun: { x: 800, y: 110, r: 44 }, clouds: 5 });
    drawParallaxHills(ctx, w, h, this.dist * 0.4, [
      { color: '#1e3a8a33', speed: 0.3, baseY: 380, amp: 45, freq: 0.005 },
      { color: '#b4530966', speed: 0.6, baseY: 440, amp: 28, freq: 0.009 },
    ]);

    // Triple Steel Aerial Zip-Lines
    for (const y of this.rails) {
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, y - 1); ctx.lineTo(w, y - 1); ctx.stroke();
    }

    for (const c of this.crates) {
      drawBevelBlock(ctx, c.x - 14, this.rails[c.rail] - 14, 28, 28, '#facc15', '#b45309', 6, '#fef08a');
    }

    for (const b of this.beams) {
      drawBevelBlock(ctx, b.x - 11, this.rails[b.rail] - 32, 22, 34, '#ef4444', '#7f1d1d', 5, '#fca5a5');
    }

    const py = this.rails[this.railIdx] + (this.duckTimer > 0 ? 18 : 0);
    // Brass skyhook wheel & slung adventurer sprite
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.px, this.rails[this.railIdx] - 2, 7, 0, Math.PI * 2); ctx.fill();
    drawCharacterSprite(ctx, this.px, py + 12, { scale: 1.0, bodyCol: '#38bdf8', trimCol: '#0f172a', hat: 'helmet', shadow: false });

    drawGlassHud(ctx, w, 'Skyhook Express', [
      { text: `${Math.round(this.dist)}/${this.targetDist}m`, color: '#38bdf8' },
      { text: `HP ${this.hp}/3`, color: this.hp >= 2 ? '#4ade80' : '#ef4444' },
    ], '[W/S] Switch Zip-Rail • [SPACE] Duck Warning Beams');
  }
}

export default SkyhookExpress;
