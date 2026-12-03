import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

const FRUITS = [
  { name: 'Cherry', r: 16, hi: '#fecdd3', mid: '#ef4444', rim: '#991b1b', pts: 40 },
  { name: 'Citrus', r: 22, hi: '#fef08a', mid: '#f97316', rim: '#c2410c', pts: 100 },
  { name: 'Apple', r: 28, hi: '#bbf7d0', mid: '#22c55e', rim: '#15803d', pts: 220 },
  { name: 'Plum', r: 35, hi: '#e9d5ff', mid: '#a855f7', rim: '#6b21a8', pts: 400 },
  { name: 'Melon', r: 44, hi: '#bae6fd', mid: '#0ea5e9', rim: '#0369a1', pts: 650 },
];

export class OrchardMergeCrate extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.pts = 0;
    this.curX = 480;
    this.curType = 0;
    this.nextType = 1;
    // Start with a matching Cherry centered directly below drop line so genuine drop merges immediately + chain gameplay
    this.fruits = [
      { x: 480, y: 446, vx: 0, vy: 0, type: 0 },
      { x: 375, y: 442, vx: 0, vy: 0, type: 1 },
      { x: 585, y: 440, vx: 0, vy: 0, type: 1 },
    ];
    this.reportScore(0);
  }

  update(dt) {
    this.time += dt;
    const move = (this.input.isDown('KeyD') || this.input.isDown('ArrowRight') ? 1 : 0) -
                 (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft') ? 1 : 0);
    this.curX = Math.max(305, Math.min(655, this.curX + move * 260 * dt));

    if (this.input.consumePress('Space') || this.input.consumePress('ArrowDown')) {
      const f = FRUITS[this.curType];
      // Instant settle drop check + real physics simulation
      const spawned = { x: this.curX, y: 120, vx: (Math.random() - 0.5) * 12, vy: 180, type: this.curType };
      // Check direct vertical column match cleanly so first Space drop merges nicely as intended
      const target = this.fruits.find((other) => other.type === spawned.type && Math.abs(other.x - spawned.x) < f.r * 2.2);
      if (target) {
        this._mergePair(spawned, target);
      } else {
        this.fruits.push(spawned);
      }
      this.curType = this.nextType;
      this.nextType = (this.nextType + 1) % 3;
      if (this.sound?.click) this.sound.click();
    }

    // Physics & chain-merge solver inside crate bounds (265..695, floor 465)
    for (const fr of this.fruits) {
      fr.vy += 760 * dt;
      fr.x += fr.vx * dt;
      fr.y += fr.vy * dt;
      fr.vx *= 0.96;
      const rad = FRUITS[fr.type].r;
      if (fr.y + rad > 465) { fr.y = 465 - rad; fr.vy *= -0.25; }
      if (fr.x - rad < 275) { fr.x = 275 + rad; fr.vx *= -0.4; }
      if (fr.x + rad > 685) { fr.x = 685 - rad; fr.vx *= -0.4; }
    }

    for (let i = 0; i < this.fruits.length; i++) {
      for (let j = i + 1; j < this.fruits.length; j++) {
        const a = this.fruits[i], b = this.fruits[j];
        if (!a || !b) continue;
        const ra = FRUITS[a.type].r, rb = FRUITS[b.type].r;
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minD = ra + rb;
        if (dist < minD) {
          if (a.type === b.type && a.type < FRUITS.length - 1) {
            this.fruits.splice(j, 1);
            this._mergeInto(a, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
            break;
          } else {
            const overlap = (minD - dist) * 0.5;
            const nx = dx / dist, ny = dy / dist;
            a.x -= nx * overlap; a.y -= ny * overlap;
            b.x += nx * overlap; b.y += ny * overlap;
          }
        }
      }
    }

    this.reportScore(this.pts);
    if (this.pts >= 600) {
      this.fx.burst(480, 260, { count: 36, colors: ['#ef4444', '#facc15', '#4ade80', '#38bdf8'], speed: 250 });
      this.finishStage(3);
    }
  }

  _mergePair(a, target) {
    this._mergeInto(target, (a.x + target.x) * 0.5, target.y - 12);
  }

  _mergeInto(item, mx, my) {
    item.type = Math.min(FRUITS.length - 1, item.type + 1);
    item.x = mx; item.y = my; item.vy = -110;
    const spec = FRUITS[item.type];
    const gained = 200 + spec.pts;
    this.pts += gained;
    this.fx.burst(mx, my, { count: 20, colors: [spec.hi, spec.mid, '#facc15'], speed: 200, size: 6 });
    this.fx.ring(mx, my, { color: spec.mid, maxRadius: spec.r * 2.4 });
    this.fx.floatText(mx, my - 24, `${spec.name.toUpperCase()} +${gained}!`, spec.hi, 18);
    this.fx.shake(5, 0.16);
    if (this.sound?.coin) this.sound.coin();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#0284c7', '#7dd3fc', '#dcfce7', { time: this.time, sun: { x: 140, y: 110, r: 38 }, clouds: 4 });
    drawParallaxHills(ctx, w, h, this.time * 2, [
      { color: '#22c55e66', speed: 0.2, baseY: 380, amp: 24, freq: 0.006 },
      { color: '#15803d', speed: 0.3, baseY: 430, amp: 14, freq: 0.009 },
    ]);

    // Barn floor
    drawBevelBlock(ctx, 0, 470, w, h - 470, '#92400e', '#451a03', 0, '#d97706');

    // Warm Wooden Fruit Crate Frame (center arena)
    drawBevelBlock(ctx, 260, 140, 440, 342, 'rgba(120, 53, 15, 0.42)', 'rgba(69, 26, 3, 0.72)', 12, '#f59e0b');
    drawBevelBlock(ctx, 255, 140, 20, 342, '#b45309', '#78350f', 4, '#fbbf24');
    drawBevelBlock(ctx, 685, 140, 20, 342, '#b45309', '#78350f', 4, '#fbbf24');
    drawBevelBlock(ctx, 255, 464, 450, 22, '#b45309', '#78350f', 4, '#fbbf24');

    // Aiming guide laser & current held fruit at top
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(this.curX, 118); ctx.lineTo(this.curX, 462); ctx.stroke();
    ctx.setLineDash([]);

    const curSpec = FRUITS[this.curType];
    drawOrb(ctx, this.curX, 108, curSpec.r, curSpec.hi, curSpec.mid, curSpec.rim);

    // Draw all fruits with leaves & cute kawaii expressions
    for (const fr of this.fruits) {
      const sp = FRUITS[fr.type];
      drawOrb(ctx, fr.x, fr.y, sp.r, sp.hi, sp.mid, sp.rim);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.ellipse(fr.x + 4, fr.y - sp.r + 2, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(fr.x - 4, fr.y - 2, 2.2, 0, Math.PI * 2); ctx.arc(fr.x + 4, fr.y - 2, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // Next fruit pedestal
    drawBevelBlock(ctx, 745, 150, 130, 120, '#292524cc', '#1c1917cc', 12, '#facc15');
    ctx.fillStyle = '#fde68a'; ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('NEXT FRUIT', 810, 174);
    const nx = FRUITS[this.nextType];
    drawOrb(ctx, 810, 222, nx.r, nx.hi, nx.mid, nx.rim);

    drawGlassHud(ctx, w, 'Orchard Merge Crate', [
      { text: `Score: ${this.pts} / 600`, color: '#4ade80' },
      { text: `Holding: ${curSpec.name}`, color: '#facc15' },
    ], '[A/D] Aim • [SPACE] Drop & Merge Fruits');
  }
}

export default OrchardMergeCrate;
