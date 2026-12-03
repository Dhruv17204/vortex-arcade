import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawNeonGrid, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MagnetBootsOrbit extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.px = 140;
    this.py = 385;
    this.ceiling = false;
    this.hazards = [
      { x: 380, top: true, phase: 0 },
      { x: 580, top: false, phase: 1.5 },
      { x: 760, top: true, phase: 3.1 },
    ];
    this.reportScore(140);
  }

  update(dt) {
    this.time += dt;
    this.px += 185 * dt * (this.input.isDown('KeyD') || this.input.isDown('ArrowRight') ? 1.25 : 0.85);

    if (this.input.consumePress('KeyE') || this.input.consumePress('Space')) {
      this.ceiling = !this.ceiling;
      const oldY = this.py;
      this.py = this.ceiling ? 115 : 385;
      for (let sy = Math.min(oldY, this.py); sy <= Math.max(oldY, this.py); sy += 26) {
        this.fx.trail(this.px, sy, { color: this.ceiling ? '#f472b6' : '#38bdf8', size: 5, life: 0.25 });
      }
      this.fx.burst(this.px, this.py, { count: 16, colors: [this.ceiling ? '#f472b6' : '#38bdf8', '#facc15'], speed: 170 });
      this.fx.ring(this.px, this.py, { color: this.ceiling ? '#f472b6' : '#38bdf8', maxRadius: 54 });
      this.fx.shake(4, 0.14);
      if (this.sound?.click) this.sound.click();
    }

    this.fx.trail(this.px - 10, this.py + (this.ceiling ? -16 : 16), { color: this.ceiling ? '#f472b6' : '#38bdf8', size: 4, life: 0.22 });

    this.reportScore(Math.round(this.px));
    if (this.px >= 870) {
      this.fx.burst(this.px, this.py, { count: 32, colors: ['#4ade80', '#38bdf8', '#f472b6'], speed: 240 });
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#020617', '#0f172a', '#1e1b4b', { time: this.time, stars: 45 });
    drawNeonGrid(ctx, w, h, 270, 'rgba(56, 189, 248, 0.18)', this.px * 0.015);

    // Top & Bottom Electromagnetic Orbital Rails
    drawBevelBlock(ctx, 0, 0, w, 92, '#1e1b4b', '#0f172a', 0, '#f472b6');
    drawBevelBlock(ctx, 0, 412, w, h - 412, '#1e293b', '#020617', 0, '#38bdf8');
    ctx.fillStyle = '#f472b6'; ctx.fillRect(0, 88, w, 4);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 412, w, 4);

    // Plasma Coil Pillars along backdrop
    for (let x = 80; x < w; x += 180) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, 92, 24, 320);
      ctx.strokeStyle = this.ceiling ? 'rgba(244,114,182,0.35)' : 'rgba(56,189,248,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 92, 24, 320);
    }

    // Arc Drone Barriers
    for (const hz of this.hazards) {
      const y = hz.top ? 118 : 386;
      const pulse = 14 + Math.sin(this.time * 8 + hz.phase) * 3;
      ctx.fillStyle = 'rgba(239,68,68,0.28)';
      ctx.beginPath(); ctx.arc(hz.x, y, pulse + 6, 0, Math.PI * 2); ctx.fill();
      drawBevelBlock(ctx, hz.x - 16, y - 16, 32, 32, '#ef4444', '#7f1d1d', 8, '#fca5a5');
    }

    // Extract airlock beacon
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(866, 92, 12, 320);

    // Astronaut sprite flipped cleanly based on magnetic polarity
    ctx.save();
    ctx.translate(this.px, this.py);
    if (this.ceiling) ctx.scale(1, -1);
    drawCharacterSprite(ctx, 0, 0, {
      scale: 1.15,
      bodyCol: this.ceiling ? '#f472b6' : '#38bdf8',
      trimCol: '#1e293b',
      facing: 1,
      walkPhase: this.time * 14,
      hat: 'helmet',
      shadow: false,
    });
    ctx.restore();

    drawGlassHud(ctx, w, 'Magnet Boots Orbit', [
      { text: `${Math.round(this.px)} / 870m`, color: '#38bdf8' },
      { text: this.ceiling ? 'POLARITY: NORTH (UP)' : 'POLARITY: SOUTH (DOWN)', color: this.ceiling ? '#f472b6' : '#38bdf8' },
    ], '[E / SPACE] Flip Magnetic Polarity');
  }
}

export default MagnetBootsOrbit;
