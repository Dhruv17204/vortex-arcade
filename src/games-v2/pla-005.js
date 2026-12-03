import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class NeonParkourOverdrive extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.px = 95;
    this.py = 380;
    this.vy = 0;
    this.slide = 0;
    this.obstacles = [
      { x: 340, type: 'barrier', h: 36, cleared: false },
      { x: 560, type: 'ac', h: 52, cleared: false },
      { x: 760, type: 'billboard', h: 34, cleared: false },
    ];
    this.reportScore(95);
  }

  update(dt) {
    this.time += dt;
    const speed = 225 + (this.slide > 0 ? 75 : 0);
    this.px += speed * dt * (this.input.isDown('KeyD') || this.input.isDown('ArrowRight') ? 1.18 : 0.72);

    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) {
      this.slide = 0.55;
      this.fx.burst(this.px, this.py + 12, { count: 10, colors: ['#38bdf8', '#facc15'], speed: 120, size: 3.5 });
      if (this.sound?.click) this.sound.click();
    }

    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.py >= 379) {
      this.vy = -465;
      this.fx.burst(this.px, 396, { count: 12, colors: ['#f472b6', '#38bdf8', '#fff'], speed: 150, size: 4 });
      if (this.sound?.jump) this.sound.jump();
    }

    this.vy += 1180 * dt;
    this.py += this.vy * dt;
    if (this.py >= 380) {
      if (this.vy > 280) {
        this.fx.burst(this.px, 398, { count: 8, colors: ['#cbd5e1', '#38bdf8'], speed: 110, size: 3 });
      }
      this.py = 380;
      this.vy = 0;
    }

    if (this.slide > 0) {
      this.slide = Math.max(0, this.slide - dt * 0.25);
      this.fx.trail(this.px - 14, this.py + 14, { color: '#38bdf8', size: 4, life: 0.22 });
    } else {
      this.fx.trail(this.px - 10, this.py - 12, { color: '#f43f5e', size: 3.5, life: 0.2 });
    }

    for (const o of this.obstacles) {
      if (!o.cleared && this.px > o.x + 28) {
        o.cleared = true;
        this.fx.floatText(this.px, this.py - 46, 'VAULT +50', '#4ade80', 14);
      }
    }

    const bonus = this.obstacles.filter((o) => o.cleared).length * 50;
    const pts = Math.round(this.px + bonus);
    this.reportScore(pts);
    if (this.px >= 900) {
      this.fx.burst(this.px, this.py, { count: 32, colors: ['#facc15', '#38bdf8', '#f472b6'], speed: 240 });
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#090d26', '#311042', '#be185d', { time: this.time, stars: 36, sun: { x: 760, y: 120, r: 42, disc: '#fb7185', glow: 'rgba(244,63,94,0.4)' } });

    // Distant twilight skyscraper skyline with lit windows
    ctx.fillStyle = '#0f172a';
    for (let x = -40; x < w + 60; x += 64) {
      const ox = x - (this.px * 0.15) % 64;
      const bh = 160 + ((x * 29) % 130);
      ctx.fillStyle = '#111827';
      ctx.fillRect(ox, 402 - bh, 52, bh);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
      for (let wy = 402 - bh + 14; wy < 385; wy += 20) {
        ctx.fillRect(ox + 10, wy, 10, 8);
        ctx.fillRect(ox + 28, wy, 10, 8);
      }
    }

    // Foreground architectural rooftop
    drawBevelBlock(ctx, 0, 398, w, h - 398, '#334155', '#0f172a', 0, '#38bdf8');
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 398, w, 4);

    // Obstacles (Neon AC units / rooftop barriers / billboards)
    for (const o of this.obstacles) {
      drawBevelBlock(ctx, o.x, 398 - o.h, 38, o.h, '#475569', '#1e293b', 6, '#fb7185');
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(o.x + 6, 398 - o.h + 8, 26, 6);
    }

    // Extract Finish Beacon
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(900, 398); ctx.lineTo(900, 265); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(900, 260, 12 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2); ctx.fill();

    // Articulated Parkour Runner with slide squash
    const sliding = this.slide > 0;
    drawCharacterSprite(ctx, this.px, this.py, {
      scale: 1.1,
      bodyCol: '#0ea5e9',
      trimCol: '#090d16',
      facing: 1,
      walkPhase: sliding ? 0 : this.time * 16,
      squash: sliding ? 0.58 : 1,
      hat: 'bandana',
    });

    drawGlassHud(ctx, w, 'Neon Parkour Overdrive', [
      { text: `${Math.round(this.px)} / 900m`, color: '#38bdf8' },
      { text: sliding ? 'SLIDE BOOST!' : 'RUN', color: sliding ? '#4ade80' : '#facc15' },
    ], '[SPACE/W] Vault • [S] Power Slide • [D] Sprint');
  }
}

export default NeonParkourOverdrive;
