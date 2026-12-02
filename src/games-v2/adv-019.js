import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SkyhookExpress extends BaseCanvas2DGame {
  getControls() {
    return 'W/S or Up/Down: Switch Zip-Line Rail • Space: Duck Beam • Snag Supply Crates • P: Pause';
  }

  setupWorld() {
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
    if (this.duckTimer > 0) this.duckTimer -= dt;
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) {
      this.railIdx = Math.max(0, this.railIdx - 1);
    }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) {
      this.railIdx = Math.min(2, this.railIdx + 1);
    }
    if (this.input.consumePress('Space')) {
      this.duckTimer = 0.55;
    }

    const spd = 280 + this.level * 12;
    this.dist += spd * dt * 0.4;

    for (const c of this.crates) {
      c.x -= spd * dt;
      if (c.x < -30) {
        c.x = 980 + Math.random() * 140;
        c.rail = Math.floor(Math.random() * 3);
      }
      if (c.rail === this.railIdx && Math.abs(c.x - this.px) < 28) {
        this.reportScore(this.score + 150);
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
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    for (const y of this.rails) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.W, y);
      ctx.stroke();
    }

    for (const c of this.crates) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(c.x - 12, this.rails[c.rail] - 12, 24, 24);
    }

    for (const b of this.beams) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(b.x - 10, this.rails[b.rail] - 28, 20, 32);
    }

    const py = this.rails[this.railIdx] + (this.duckTimer > 0 ? 18 : 0);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.px - 14, py - 14, 28, 28);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`ZIP PROGRESS: ${Math.round(this.dist)}/${this.targetDist}m • HP: ${this.hp}/3 • SPACE: DUCK`, 20, 30);
  }
}

export default SkyhookExpress;
