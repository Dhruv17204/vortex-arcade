import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class RelicDashSunkenVault extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Run • Space: Dodge Roll (Evade Darts) • Step on Plates, Grab Gold Relic & Escape Boulder! • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.px = 140;
    this.py = 360;
    this.rollTimer = 0;
    this.boulderX = -110;
    this.started = false;
    this.relicGrabbed = false;
    this.gateOpen = false;
    this.plate = { x: 420 };
    this.relic = { x: 640 };
    this.exit = { x: 890 };
    this.darts = [{ x: 320, y: 120, vy: 220 }, { x: 540, y: 200, vy: 240 }];
  }

  update(dt) {
    this.time += dt;
    if (this.rollTimer > 0) this.rollTimer -= dt;
    if (this.input.consumePress('Space') && this.rollTimer <= 0) {
      this.rollTimer = 0.4;
      this.fx.burst(this.px, 382, { count: 10, colors: ['#38bdf8', '#d6b88c'], speed: 120 });
      if (this.sound?.jump) this.sound.jump();
    }

    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    if (move !== 0) this.started = true;
    const spd = this.rollTimer > 0 ? 310 : 210;
    this.px = Math.max(20, Math.min(this.W - 20, this.px + move * spd * dt));
    if (move !== 0 && Math.random() < 0.35) this.fx.trail(this.px, 382, { color: '#a8a29e', size: 3.5, life: 0.22 });

    if (!this.gateOpen && Math.abs(this.px - this.plate.x) < 28) {
      this.gateOpen = true;
      this.fx.burst(this.plate.x, 380, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
      this.fx.floatText(this.plate.x, 340, 'GATE OPEN! +200', '#4ade80', 16);
      this.reportScore(this.score + 200);
      if (this.sound?.click) this.sound.click();
    }

    if (!this.relicGrabbed && this.gateOpen && Math.abs(this.px - this.relic.x) < 28) {
      this.relicGrabbed = true;
      this.fx.burst(this.relic.x, 355, { count: 24, colors: ['#facc15', '#fef08a', '#fff'], speed: 200 });
      this.fx.floatText(this.relic.x, 315, 'GOLD RELIC +500!', '#facc15', 18);
      this.reportScore(this.score + 500);
      if (this.sound?.score) this.sound.score();
    }

    if (this.started) {
      this.boulderX += (78 + this.level * 5) * dt;
    }
    if (this.boulderX + 34 >= this.px - 10) {
      this.failGame();
      return;
    }

    for (const d of this.darts) {
      d.y += d.vy * dt;
      if (d.y > 410) d.y = 80;
      if (this.rollTimer <= 0 && Math.abs(d.x - this.px) < 18 && Math.abs(d.y - this.py) < 22) {
        this.failGame();
        return;
      }
    }

    if (this.relicGrabbed && this.px >= this.exit.x) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Ancient Temple Vault Backdrop with Torch Glows
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1c1917'); bg.addColorStop(1, '#292524');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    for (const tx of [180, 480, 780]) {
      const tg = ctx.createRadialGradient(tx, 165, 6, tx, 165, 95);
      tg.addColorStop(0, 'rgba(251, 146, 60, 0.34)'); tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(tx, 165, 95, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(tx, 165, 6 + Math.sin(this.time * 12 + tx) * 1.5, 0, Math.PI * 2); ctx.fill();
    }

    drawBevelBlock(ctx, 0, 385, w, h - 385, '#57534e', '#292524', 0, '#78716c');

    // Pressure plate
    drawBevelBlock(ctx, this.plate.x - 22, 378, 44, 10, this.gateOpen ? '#22c55e' : '#eab308', '#78350f', 3);

    // Stone Portcullis Gate
    if (!this.gateOpen) {
      drawBevelBlock(ctx, 510, 260, 16, 125, '#94a3b8', '#475569', 4, '#e2e8f0');
    }

    // Golden Relic Idol
    if (!this.relicGrabbed) {
      drawOrb(ctx, this.relic.x, 355 + Math.sin(this.time * 4) * 4, 14, '#fef08a', '#facc15', '#b45309');
    }

    // Exit Sun Portal
    drawBevelBlock(ctx, this.exit.x, 296, 36, 89, '#38bdf8', '#0284c7', 8, '#bae6fd');

    // Falling Dart Traps
    for (const d of this.darts) {
      ctx.fillStyle = '#ef4444'; ctx.fillRect(d.x - 4, d.y - 12, 8, 22);
      ctx.fillStyle = '#fef08a'; ctx.fillRect(d.x - 2, d.y + 8, 4, 6);
    }

    // Spinning Crushing Stone Boulder
    drawOrb(ctx, this.boulderX, 345, 42, '#a8a29e', '#57534e', '#292524');

    drawCharacterSprite(ctx, this.px, this.py, {
      scale: 1.05,
      bodyCol: this.rollTimer > 0 ? '#38bdf8' : '#f59e0b',
      trimCol: '#1e293b',
      squash: this.rollTimer > 0 ? 0.65 : 1,
      hat: 'helmet',
    });

    drawGlassHud(ctx, w, 'Relic Dash: Sunken Vault', [
      { text: this.gateOpen ? 'GATE OPEN' : 'STEP ON PLATE', color: this.gateOpen ? '#4ade80' : '#facc15' },
      { text: this.relicGrabbed ? 'RELIC OBTAINED!' : 'GRAB RELIC', color: '#38bdf8' },
    ], '[A/D] Run • [SPACE] Dodge Roll Darts & Boulder');
  }
}

export default RelicDashSunkenVault;
