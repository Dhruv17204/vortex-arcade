import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PixelForgeTycoon extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.cash = 400;
    this.devs = 2;
    this.quality = 20;
    this.progress = 0;
    this.shipped = 0;
    this.codeParticleCd = 0;
    this.reportScore(400);
  }

  update(dt) {
    this.time += dt;
    this.codeParticleCd -= dt;

    if (this.input.consumePress('Digit1') && this.cash >= 150 && this.devs < 8) {
      this.cash -= 150;
      this.devs++;
      const slot = this.devs - 1;
      const sx = 175 + (slot % 4) * 185;
      const sy = slot < 4 ? 265 : 415;
      this.fx.burst(sx, sy, { count: 18, colors: ['#38bdf8', '#facc15', '#fff'], speed: 160 });
      this.fx.floatText(sx, sy - 35, '+1 DEV!', '#38bdf8', 16);
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('Digit2') && this.cash >= 120) {
      this.cash -= 120;
      this.quality += 18;
      this.fx.burst(795, 190, { count: 16, colors: ['#a855f7', '#f472b6', '#facc15'], speed: 170 });
      this.fx.floatText(795, 145, 'ENGINE +18', '#e879f9', 16);
      if (this.sound?.powerup) this.sound.powerup();
    }

    if (this.input.consumePress('Space')) {
      this.progress += 14 + this.devs * 3;
      this.fx.burst(480, 125, { count: 8, colors: ['#4ade80', '#38bdf8'], speed: 110, size: 3.5 });
      if (this.sound?.click) this.sound.click();
    }

    this.progress += dt * (9 + this.devs * 6);
    if (this.codeParticleCd <= 0) {
      this.codeParticleCd = 0.32;
      for (let i = 0; i < Math.min(4, this.devs); i++) {
        const sx = 175 + (i % 4) * 185;
        const sy = i < 4 ? 245 : 395;
        this.fx.trail(sx + 18, sy - 16, { color: i % 2 === 0 ? '#38bdf8' : '#4ade80', size: 3.5, life: 0.45, vy: -35 });
      }
    }

    if (this.progress >= 100) {
      this.progress = 0;
      const rev = 220 + this.quality * 5;
      this.cash += rev;
      this.shipped++;
      this.fx.burst(480, 280, { count: 32, colors: ['#facc15', '#4ade80', '#38bdf8', '#f472b6'], speed: 240, size: 6 });
      this.fx.floatText(480, 210, `GAME SHIPPED! +$${rev}`, '#4ade80', 22);
      this.fx.shake(6, 0.22);
      if (this.sound?.coin) this.sound.coin();
    }

    const totalScore = Math.round(this.cash + this.shipped * 200);
    this.reportScore(totalScore);
    if (this.shipped >= 3) this.finishStage(3);
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Cozy warm indie studio background
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#1e110c');
    wall.addColorStop(0.55, '#2b1912');
    wall.addColorStop(1, '#120a07');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Timber plank floor perspective
    ctx.fillStyle = '#3b2116';
    ctx.fillRect(0, 185, w, h - 185);
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = 2;
    for (let y = 215; y < h; y += 34) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Back studio window overlooking sunset neon skyline
    drawBevelBlock(ctx, 70, 62, 220, 95, '#1e1b4b', '#431407', 10, '#78350f');
    const winSky = ctx.createLinearGradient(0, 66, 0, 152);
    winSky.addColorStop(0, '#312e81'); winSky.addColorStop(1, '#f97316');
    ctx.fillStyle = winSky;
    ctx.beginPath(); ctx.roundRect(78, 70, 204, 79, 6); ctx.fill();
    for (let bx = 86; bx < 265; bx += 22) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, 112 + ((bx * 3) % 18), 16, 37 - ((bx * 3) % 18));
    }

    // Center Sprint Release Board
    drawBevelBlock(ctx, 320, 62, 340, 95, '#1e293b', '#0f172a', 12, '#38bdf8');
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SPRINT RELEASE #${this.shipped + 1} • QUALITY x${this.quality}`, 490, 88);
    ctx.fillStyle = '#090d16';
    ctx.beginPath(); ctx.roundRect(350, 102, 280, 26, 13); ctx.fill();
    const progW = Math.max(8, 274 * Math.min(1, this.progress / 100));
    const pg = ctx.createLinearGradient(353, 0, 627, 0);
    pg.addColorStop(0, '#38bdf8'); pg.addColorStop(1, '#4ade80');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.roundRect(353, 105, progW, 20, 10); ctx.fill();

    // Server / Engine Core Rack on Right
    drawBevelBlock(ctx, 700, 62, 190, 95, '#1e293b', '#0f172a', 12, '#a855f7');
    ctx.fillStyle = '#e879f9';
    ctx.font = '800 12px Inter, sans-serif';
    ctx.fillText('VORTEX ENGINE CORE', 795, 86);
    for (let i = 0; i < 6; i++) {
      const lit = (Math.floor(this.time * 6) + i) % 3 !== 0;
      ctx.fillStyle = lit ? '#a855f7' : '#334155';
      ctx.fillRect(722 + i * 24, 106, 14, 24);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(729 + i * 24, 138, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Workstations (up to 8 animated devs)
    for (let i = 0; i < 8; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const dx = 165 + col * 195;
      const dy = row === 0 ? 275 : 420;
      const active = i < this.devs;

      drawBevelBlock(ctx, dx - 68, dy - 14, 136, 52, active ? '#78350f' : '#292524', active ? '#451a03' : '#1c1917', 8, active ? '#d9770644' : null);

      // Glowing twin monitors on desk
      ctx.fillStyle = active ? '#0f172a' : '#1c1917';
      ctx.beginPath(); ctx.roundRect(dx - 38, dy - 42, 76, 32, 5); ctx.fill();
      if (active) {
        const lineScroll = (this.time * 18 + i * 7) % 16;
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(dx - 30, dy - 35 + lineScroll * 0.3, 36, 3);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(dx - 24, dy - 28, 44, 3);
        ctx.fillStyle = '#f472b6'; ctx.fillRect(dx - 30, dy - 21, 28, 3);
        // Animated programmer sprite in chair
        drawCharacterSprite(ctx, dx, dy + 22, {
          scale: 0.95,
          bodyCol: ['#38bdf8', '#a855f7', '#f97316', '#4ade80'][i % 4],
          trimCol: '#0f172a',
          walkPhase: this.time * 14 + i,
          hat: i === 0 ? 'bandana' : (i % 3 === 1 ? 'helmet' : 'none'),
          shadow: false,
        });
      } else {
        ctx.fillStyle = '#57534e';
        ctx.font = '700 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EMPTY DESK [1]', dx, dy + 16);
      }
    }

    drawGlassHud(ctx, w, 'Pixel Forge Tycoon', [
      { text: `$${this.cash}`, color: '#4ade80' },
      { text: `Devs: ${this.devs}/8`, color: '#38bdf8' },
      { text: `Shipped: ${this.shipped}/3`, color: '#facc15' },
    ], '[1] Hire $150 • [2] Engine $120 • [SPACE] Crunch');
  }
}

export default PixelForgeTycoon;
