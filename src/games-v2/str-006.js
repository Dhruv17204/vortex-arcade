import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class FrostholdSiege extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Fire Ballista • E: Pour Boiling Oil at Gate • Hold Frosthold Gate • P: Pause';
  }
  setupWorld() {
    this.gateHp = 100; this.kills = 0; this.oilCd = 0; this.t = 0;
    this.bolts = []; this.oilSplash = 0;
    this.raiders = [
      { x: 100, hp: 30, dead: false },
      { x: 220, hp: 30, dead: false },
      { x: 340, hp: 30, dead: false },
      { x: 460, hp: 30, dead: false }
    ];
  }
  update(dt) {
    this.t += dt;
    if (this.oilCd > 0) this.oilCd -= dt;
    if (this.oilSplash > 0) this.oilSplash = Math.max(0, this.oilSplash - dt);
    this.bolts = this.bolts.filter(b => { b.life -= dt; return b.life > 0; });
    if (this.input.consumePress('Space')) {
      const r = this.raiders.find(x => !x.dead);
      if (r) {
        r.hp -= 15; this.sound?.score?.();
        this.bolts.push({ sx: 765, sy: 170, tx: r.x, ty: 268, life: 0.22 });
        this.fx.burst(r.x, 265, { count: 12, colors: ['#e0f2fe', '#f97316', '#facc15'], speed: 120 });
        this.fx.floatText(r.x, 232, '-15', '#38bdf8', 14);
        if (r.hp <= 0) {
          r.dead = true; this.kills++; this.sound?.collect?.();
          this.fx.burst(r.x, 270, { count: 18, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 150 });
        }
      }
    }
    if (this.input.consumePress('KeyE') && this.oilCd <= 0) {
      this.oilCd = 2.0; this.oilSplash = 0.7;
      this.fx.burst(720, 290, { count: 24, colors: ['#f97316', '#facc15', '#dc2626'], speed: 140, gravity: 220 });
      this.fx.shake(5, 0.2);
      for (const r of this.raiders) if (!r.dead && r.x > 620) {
        r.hp -= 30;
        this.fx.floatText(r.x, 235, 'BOILING OIL!', '#f97316', 14);
        if (r.hp <= 0) { r.dead = true; this.kills++; }
      }
      this.sound?.collect?.();
    }
    for (const r of this.raiders) {
      if (r.dead) continue;
      r.x += 55 * dt;
      if (r.x >= 760) {
        r.dead = true; this.gateHp -= 25; this.sound?.hit?.();
        this.fx.burst(760, 280, { count: 20, colors: ['#ef4444', '#94a3b8'], speed: 160 });
        this.fx.shake(7, 0.25);
        if (this.gateHp <= 0) { this.failGame('Frosthold Gate breached!'); return; }
      }
    }
    this.reportScore(this.kills * 200 + this.gateHp * 2);
    if (this.raiders.every(r => r.dead)) this.finishStage(this.gateHp >= 75 ? 3 : 2);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 330, '#071426', '#162d4c', '#3b5878', { time: this.t, stars: 35, clouds: 4 });
    drawParallaxHills(ctx, this.W, 330, this.t * 5, [
      { y: 230, amp: 32, freq: 0.008, color: '#1e3552' },
      { y: 275, amp: 20, freq: 0.014, color: '#2b4768' }
    ]);
    // Snowfield & icy rampart road
    const g = ctx.createLinearGradient(0, 310, 0, this.H);
    g.addColorStop(0, '#cbd5e1'); g.addColorStop(0.35, '#94a3b8'); g.addColorStop(1, '#334155');
    ctx.fillStyle = g; ctx.fillRect(0, 310, this.W, this.H - 310);
    ctx.fillStyle = '#475569'; ctx.fillRect(0, 312, 765, 24);
    // Snowfall specks
    ctx.fillStyle = 'rgba(248,250,252,0.55)';
    for (let i = 0; i < 28; i++) {
      const sx = (i * 97 + this.t * (30 + (i % 4) * 12)) % this.W;
      const sy = (i * 53 + this.t * 48) % this.H;
      ctx.fillRect(sx, sy, 2.5, 2.5);
    }
    // Frosthold stone fortress & wooden gate
    drawBevelBlock(ctx, 756, 128, 72, 290, '#64748b', '#334155', 6, '#94a3b8');
    for (let m = 0; m < 4; m++) drawBevelBlock(ctx, 752 + m * 20, 114, 15, 18, '#94a3b8', '#475569', 2);
    drawBevelBlock(ctx, 758, 224, 34, 88, '#78350f', '#451a03', 4, '#b45309');
    // Ballista turret + torch braziers
    drawBevelBlock(ctx, 768, 158, 28, 16, '#b45309', '#78350f', 3);
    const flicker = Math.sin(this.t * 14) * 3;
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(766, 146 + flicker * 0.3, 8, 0, Math.PI * 2); ctx.fill();
    if (this.oilSplash > 0) {
      ctx.fillStyle = `rgba(249,115,22,${Math.min(0.85, this.oilSplash)})`;
      ctx.fillRect(630, 296, 130, 18);
    }
    for (const b of this.bolts) {
      ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.sx, b.sy); ctx.lineTo(b.tx, b.ty); ctx.stroke();
    }
    for (const r of this.raiders) {
      if (r.dead) continue;
      drawCharacterSprite(ctx, r.x, 312, { scale: 1.05, bodyCol: '#b91c1c', trimCol: '#facc15', skinCol: '#fde68a', facing: 1, walkPhase: this.t * 8, hat: 'helmet' });
      ctx.fillStyle = '#0f172a'; ctx.fillRect(r.x - 16, 238, 32, 6);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(r.x - 15, 239, 30 * (r.hp / 30), 4);
    }
    drawGlassHud(ctx, this.W, 'FROSTHOLD SIEGE', [
      { label: 'GATE HP', value: `${this.gateHp}%`, color: this.gateHp > 45 ? '#22c55e' : '#ef4444' },
      { label: 'KILLS', value: `${this.kills}/4`, color: '#38bdf8' },
      { label: 'OIL', value: this.oilCd <= 0 ? 'READY (E)' : `${this.oilCd.toFixed(1)}S`, color: '#f97316' }
    ], 'SPACE: BALLISTA • E: OIL');
  }
}
export default FrostholdSiege;
