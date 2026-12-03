import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SunstoneCaravan extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Caravan Pace • A/D: Aim Crossbow • Space: Fire Bolt • E: Ration Water (Heal Wagon) • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.progress = 0;
    this.goal = 100;
    this.pace = 8;
    this.wagonHp = 100;
    this.water = 3;
    this.aimAngle = -0.3;
    this.bolts = [];
    this.bandits = [
      { x: 640, y: 340, hp: 2, alive: true },
      { x: 760, y: 260, hp: 2, alive: true },
      { x: 860, y: 360, hp: 2, alive: true }
    ];
    this.spawnTimer = 2.8;
  }

  update(dt) {
    this.time += dt;
    const paceIn = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    this.pace = Math.max(4, Math.min(14, this.pace + paceIn * 8 * dt));

    const aimIn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.aimAngle = Math.max(-1.1, Math.min(0.4, this.aimAngle + aimIn * 2.2 * dt));

    if (this.input.consumePress('KeyE') && this.water > 0 && this.wagonHp < 100) {
      this.water--;
      this.wagonHp = Math.min(100, this.wagonHp + 35);
      this.fx.burst(155, 360, { count: 16, colors: ['#38bdf8', '#bae6fd'], speed: 150 });
      this.fx.floatText(155, 315, 'REPAIRED +35', '#38bdf8', 16);
      if (this.sound?.score) this.sound.score();
    }

    if (this.input.consumePress('Space')) {
      this.bolts.push({ x: 185, y: 375, vx: Math.cos(this.aimAngle) * 520, vy: Math.sin(this.aimAngle) * 520, life: 1.6 });
      this.fx.burst(190, 375, { count: 6, colors: ['#fde047', '#fff'], speed: 90, size: 3 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const b of this.bolts) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const bd of this.bandits) {
        if (bd.alive && Math.hypot(bd.x - b.x, bd.y - b.y) < 26) {
          bd.hp--;
          b.life = 0;
          this.fx.burst(bd.x, bd.y, { count: 14, colors: ['#ef4444', '#facc15'], speed: 160 });
          if (bd.hp <= 0) {
            bd.alive = false;
            this.fx.floatText(bd.x, bd.y - 24, '+200', '#facc15', 16);
            this.reportScore(this.score + 200);
          }
        }
      }
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.progress < 90) {
      this.spawnTimer = Math.max(2.0, 3.6 - this.level * 0.2);
      this.bandits.push({ x: 920, y: 240 + Math.random() * 140, hp: 2, alive: true });
    }

    for (const bd of this.bandits) {
      if (!bd.alive) continue;
      bd.x -= (75 + this.level * 4) * dt;
      if (bd.x < 210) {
        this.wagonHp = Math.max(0, this.wagonHp - 18);
        bd.alive = false;
        this.fx.burst(205, 380, { count: 16, colors: ['#ef4444', '#78350f'], speed: 160 });
        this.fx.shake(6, 0.18);
        if (this.sound?.hit) this.sound.hit();
      }
    }

    this.progress = Math.min(this.goal, this.progress + this.pace * dt * 0.55);
    this.reportScore(this.score + this.pace * dt * 3);
    if (Math.random() < 0.3) this.fx.trail(112, 412, { color: '#d97706', size: 4, life: 0.3, vx: -60 });

    if (this.progress >= this.goal) {
      this.finishStage(this.wagonHp >= 70 ? 3 : 2);
    } else if (this.wagonHp <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, 370, '#31102f', '#c2410c', '#fbbf24', { time: this.time, sun: { x: 760, y: 120, r: 46 }, clouds: 4 });
    drawParallaxHills(ctx, w, h, this.progress * 18, [
      { color: '#b45309', speed: 0.3, baseY: 315, amp: 24, freq: 0.005 },
      { color: '#92400e', speed: 0.6, baseY: 355, amp: 14, freq: 0.009 },
    ]);

    // Sun-baked Desert Trail floor
    drawBevelBlock(ctx, 0, 360, w, h - 360, '#d97706', '#78350f', 0, '#fbbf24');

    // Covered Desert Merchant Wagon with spoked rotating wheels
    drawBevelBlock(ctx, 108, 360, 100, 44, '#92400e', '#451a03', 6, '#fbbf24');
    drawBevelBlock(ctx, 114, 326, 86, 36, '#fef3c7', '#d6b88c', 12, '#fde68a');
    for (const wx of [126, 190]) {
      ctx.fillStyle = '#451a03'; ctx.beginPath(); ctx.arc(wx, 408, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
    }

    // Dashed Crossbow aim guide
    ctx.strokeStyle = '#facc15aa'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(185, 375); ctx.lineTo(185 + Math.cos(this.aimAngle) * 105, 375 + Math.sin(this.aimAngle) * 105); ctx.stroke();
    ctx.setLineDash([]);

    for (const b of this.bolts) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.fillStyle = '#fef08a'; ctx.fillRect(-8, -2.5, 16, 5);
      ctx.restore();
    }

    for (const bd of this.bandits) {
      if (!bd.alive) continue;
      drawCharacterSprite(ctx, bd.x, bd.y, { scale: 1.05, bodyCol: '#ef4444', trimCol: '#450a0a', facing: -1, walkPhase: this.time * 10, hat: 'bandana' });
    }

    drawGlassHud(ctx, w, 'Sunstone Caravan', [
      { text: `Trail ${Math.round(this.progress)}%`, color: '#facc15' },
      { text: `Wagon ${Math.round(this.wagonHp)}%`, color: this.wagonHp > 40 ? '#4ade80' : '#ef4444' },
      { text: `Water: ${this.water}`, color: '#38bdf8' },
    ], '[W/S] Pace • [A/D] Aim • [SPACE] Bolt • [E] Heal');
  }
}

export default SunstoneCaravan;
