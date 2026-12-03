import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SubwaySkateDash extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Switch 3 Lanes • W/Space: Jump • S/Down: Slide • Grab Magnets & Coins • P: Pause';
  }
  setupWorld() {
    this.lane = 1; // 0,1,2
    this.jump = 0; this.vy = 0; this.slide = 0; this.magnet = 0;
    this.dist = 0; this.coins = 0; this.hp = 3;
    this.items = [];
    for (let i = 1; i <= 20; i++) {
      const z = 500 + i * 210;
      const lane = i % 3;
      this.items.push({ z, lane, kind: i % 4 === 0 ? 'barrier' : (i % 7 === 0 ? 'magnet' : 'coin'), got: false });
    }
  }
  update(dt) {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) {
      this.lane = Math.max(0, this.lane - 1); this.sound?.click?.();
    }
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) {
      this.lane = Math.min(2, this.lane + 1); this.sound?.click?.();
    }
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.jump === 0) {
      this.vy = 480; this.sound?.jump?.();
    }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) {
      this.slide = 0.55;
    }
    if (this.slide > 0) this.slide -= dt;
    if (this.magnet > 0) this.magnet -= dt;
    if (this.jump > 0 || this.vy > 0) {
      this.jump += this.vy * dt;
      this.vy -= 1250 * dt;
      if (this.jump <= 0) { this.jump = 0; this.vy = 0; }
    }
    const speed = 360;
    this.dist += speed * dt;
    this.fx.trail(104, [220, 315, 410][this.lane] - this.jump + 16, { color: this.magnet > 0 ? 'rgba(244, 114, 182, 0.5)' : 'rgba(56, 189, 248, 0.4)', size: 5, life: 0.16 });
    for (const it of this.items) {
      it.z -= speed * dt;
      if (it.got) continue;
      if (it.kind === 'coin' && this.magnet > 0 && it.z < 240 && it.z > 60) {
        it.lane = this.lane;
      }
      if (Math.abs(it.z - 120) < 28 && it.lane === this.lane) {
        if (it.kind === 'coin') {
          it.got = true; this.coins += 1; this.sound?.collect?.();
          this.fx.burst(it.z, [220, 315, 410][it.lane], { count: 10, colors: ['#facc15', '#ffffff'], speed: 120 });
        } else if (it.kind === 'magnet') {
          it.got = true; this.magnet = 5; this.sound?.collect?.();
          this.fx.burst(it.z, [220, 315, 410][it.lane], { count: 16, colors: ['#ec4899', '#38bdf8'], speed: 150 });
        } else if (it.kind === 'barrier') {
          if (this.jump < 35 && this.slide <= 0) {
            it.got = true; this.hp--; this.sound?.hit?.();
            this.fx.burst(120, [220, 315, 410][this.lane], { count: 16, colors: ['#ef4444', '#facc15'], speed: 160 });
            if (this.hp <= 0) { this.failGame('Wiped out on the tracks!'); return; }
          }
        }
      }
    }
    this.reportScore(Math.round(this.dist * 0.1 + this.coins * 50));
    if (this.dist >= 4600) this.finishStage(this.hp >= 3 ? 3 : 2);
  }
  draw(ctx) {
    // Neon Midnight Subway Metro Station
    drawSky(ctx, this.W, this.H, '#020617', '#0b1120', '#1e1b4b', { stars: true });
    const laneY = [220, 315, 410];
    for (const y of laneY) {
      drawBevelBlock(ctx, 0, y - 36, this.W, 72, '#334155', '#1e293b', 0, '#475569');
      ctx.fillStyle = '#0f172a';
      for (let tx = -(this.dist % 48); tx < this.W; tx += 48) ctx.fillRect(tx, y - 34, 12, 68);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, y - 16, this.W, 3);
      ctx.fillRect(0, y + 14, this.W, 3);
    }

    for (const it of this.items) {
      if (it.got || it.z < -40 || it.z > this.W + 40) continue;
      const y = laneY[it.lane];
      if (it.kind === 'coin') {
        drawOrb(ctx, it.z, y, 12, '#fef9c3', '#facc15', '#b45309');
      } else if (it.kind === 'magnet') {
        drawBevelBlock(ctx, it.z - 12, y - 12, 24, 24, '#f472b6', '#be185d', 6, '#fbcfe8');
      } else {
        drawBevelBlock(ctx, it.z - 15, y - 24, 30, 48, '#ef4444', '#7f1d1d', 5, '#facc15');
      }
    }

    const py = laneY[this.lane] - this.jump;
    if (this.magnet > 0) {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.7)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(120, py, 28, 0, Math.PI * 2); ctx.stroke();
    }
    drawCharacterSprite(ctx, 120, py + 22, {
      scale: 1.25, bodyCol: this.magnet > 0 ? '#f472b6' : '#38bdf8', trimCol: '#facc15',
      facing: 1, walkPhase: this.dist * 0.08, squash: this.slide > 0 ? 0.55 : 1, hat: 'helmet', shadow: true
    });

    drawGlassHud(ctx, this.W, 'SUBWAY SKATE DASH', [
      { label: 'DIST', value: `${Math.round(this.dist)}/4600m`, color: '#38bdf8' },
      { label: 'COINS', value: `${this.coins}`, color: '#facc15' },
      { label: 'HP', value: `${this.hp}/3`, color: '#4ade80' }
    ], this.magnet > 0 ? 'MAGNET BOOST!' : `SCORE ${Math.round(this.dist * 0.1 + this.coins * 50)}`);
  }
}
export default SubwaySkateDash;
