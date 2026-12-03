import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawGlassHud, drawBevelBlock } from '../shared/v2/visual-fx.js';

export class KartTagArena extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.p1 = { x: 220, y: 270, vx: 0, vy: 0, ang: 0 };
    this.ai = { x: 700, y: 270, vx: 0, vy: 0, ang: Math.PI };
    this.tags = 0;
    this.cd = 0;
    this.skids = [];
    this.reportScore(0);
  }

  update(dt) {
    this.time += dt;
    this.cd = Math.max(0, this.cd - dt);

    const mx = (this.input.isDown('KeyD') ? 1 : 0) - (this.input.isDown('KeyA') ? 1 : 0);
    const my = (this.input.isDown('KeyS') ? 1 : 0) - (this.input.isDown('KeyW') ? 1 : 0);
    if (mx || my) {
      const m = Math.hypot(mx, my);
      this.p1.vx = (mx / m) * 290;
      this.p1.vy = (my / m) * 290;
      this.p1.ang = Math.atan2(this.p1.vy, this.p1.vx);
      this.fx.trail(this.p1.x - Math.cos(this.p1.ang) * 22, this.p1.y - Math.sin(this.p1.ang) * 22, { color: '#38bdf8', size: 4, life: 0.22 });
      if (this.skids.length > 70) this.skids.shift();
      this.skids.push({ x: this.p1.x, y: this.p1.y });
    } else {
      this.p1.vx *= Math.pow(0.05, dt);
      this.p1.vy *= Math.pow(0.05, dt);
    }

    this.p1.x = Math.max(84, Math.min(this.W - 84, this.p1.x + this.p1.vx * dt));
    this.p1.y = Math.max(96, Math.min(this.H - 66, this.p1.y + this.p1.vy * dt));

    // P2 manual override with arrows or smart evasive AI
    const p2x = (this.input.isDown('ArrowRight') ? 1 : 0) - (this.input.isDown('ArrowLeft') ? 1 : 0);
    const p2y = (this.input.isDown('ArrowDown') ? 1 : 0) - (this.input.isDown('ArrowUp') ? 1 : 0);
    if (p2x || p2y) {
      this.ai.vx = p2x * 260;
      this.ai.vy = p2y * 260;
    } else {
      const awayX = this.ai.x - this.p1.x;
      const awayY = this.ai.y - this.p1.y;
      const d = Math.hypot(awayX, awayY) || 1;
      const orbitX = Math.cos(this.time * 1.4) * 140;
      const orbitY = Math.sin(this.time * 1.9) * 140;
      this.ai.vx = (awayX / d) * 115 + orbitX * 0.6;
      this.ai.vy = (awayY / d) * 115 + orbitY * 0.6;
    }
    this.ai.ang = Math.atan2(this.ai.vy, this.ai.vx);
    this.ai.x = Math.max(84, Math.min(this.W - 84, this.ai.x + this.ai.vx * dt));
    this.ai.y = Math.max(96, Math.min(this.H - 66, this.ai.y + this.ai.vy * dt));
    this.fx.trail(this.ai.x - Math.cos(this.ai.ang) * 20, this.ai.y - Math.sin(this.ai.ang) * 20, { color: '#fb7185', size: 3.5, life: 0.18 });

    if (Math.hypot(this.p1.x - this.ai.x, this.p1.y - this.ai.y) < 46 && this.cd <= 0) {
      this.tags++;
      this.cd = 0.9;
      const mxHit = (this.p1.x + this.ai.x) * 0.5;
      const myHit = (this.p1.y + this.ai.y) * 0.5;
      this.fx.burst(mxHit, myHit, { count: 24, colors: ['#facc15', '#38bdf8', '#fb7185', '#ffffff'], speed: 220, size: 6 });
      this.fx.ring(mxHit, myHit, { color: '#facc15', maxRadius: 68 });
      this.fx.floatText(mxHit, myHit - 28, `TAG #${this.tags}!`, '#facc15', 20);
      this.fx.shake(7, 0.2);
      if (this.sound?.hit) this.sound.hit();
      this.ai.x = this.p1.x < 480 ? 780 : 180;
    }

    this.reportScore(this.tags * 350);
    if (this.tags >= 3) {
      this.fx.burst(480, 270, { count: 36, colors: ['#facc15', '#38bdf8', '#4ade80'], speed: 260 });
      this.finishStage(3);
    }
  }

  _drawKart(ctx, k, col, accent) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.ang);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.roundRect(-22, -13, 46, 30, 8); ctx.fill();
    // 4 rubber racing wheels
    ctx.fillStyle = '#090d16';
    [[-16, -18], [10, -18], [-16, 12], [10, 12]].forEach(([wx, wy]) => {
      ctx.beginPath(); ctx.roundRect(wx, wy, 12, 6, 2); ctx.fill();
    });
    // Kart chassis & spoiler
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(-22, -13, 44, 26, 8); ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-24, -14, 7, 28);
    // Driver helmet
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(2, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, -5, 5, 10);
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Arena outer turf & asphalt colosseum
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, w, h);
    drawBevelBlock(ctx, 56, 68, w - 112, h - 104, '#1e293b', '#0f172a', 26, '#ef4444');

    // Alternating red/white racing apex kerbs around colosseum border
    ctx.lineWidth = 8;
    ctx.setLineDash([22, 22]);
    ctx.strokeStyle = '#ef4444'; ctx.strokeRect(62, 74, w - 124, h - 116);
    ctx.lineDashOffset = 22;
    ctx.strokeStyle = '#f8fafc'; ctx.strokeRect(62, 74, w - 124, h - 116);
    ctx.setLineDash([]); ctx.lineDashOffset = 0;

    // Skid marks on tarmac
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    for (const s of this.skids) ctx.fillRect(s.x - 2, s.y - 2, 5, 5);

    // Center stadium crest & boost pads
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.52, 84, 0, Math.PI * 2); ctx.stroke();

    // Draw both top-down articulated Karts
    this._drawKart(ctx, this.p1, '#0ea5e9', '#fde047');
    this._drawKart(ctx, this.ai, '#f43f5e', '#facc15');

    drawGlassHud(ctx, w, 'Kart Tag Arena', [
      { text: `Tags: ${this.tags}/3`, color: '#facc15' },
      { text: 'P1 Blue vs AI/P2', color: '#38bdf8' },
    ], '[WASD] Drive & Tag • [Arrows] Optional P2');
  }
}

export default KartTagArena;
