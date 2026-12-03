import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class EchoesOfAstris extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Move • E / Space: Sound-Wave Echo Pulse (Reveals Bridges & Stuns Beasts) • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.px = 80;
    this.py = 270;
    this.hp = 100;
    this.echoTimer = 0;
    this.echoCooldown = 0;
    this.chimes = [
      { x: 260, y: 150, lit: false },
      { x: 520, y: 390, lit: false },
      { x: 820, y: 270, lit: false }
    ];
    this.bridges = [
      { x: 180, y: 210, w: 120, h: 110, revealed: false },
      { x: 420, y: 230, w: 130, h: 160, revealed: false },
      { x: 670, y: 210, w: 130, h: 120, revealed: false }
    ];
    this.beasts = [
      { x: 340, y: 260, vx: 0, vy: 85, stun: 0 },
      { x: 610, y: 270, vx: 0, vy: -95, stun: 0 }
    ];
    this.chimesLit = 0;
  }

  update(dt) {
    this.time += dt;
    if (this.echoCooldown > 0) this.echoCooldown -= dt;
    if (this.echoTimer > 0) this.echoTimer -= dt;

    if ((this.input.consumePress('KeyE') || this.input.consumePress('Space')) && this.echoCooldown <= 0) {
      this.echoTimer = 3.2;
      this.echoCooldown = 0.8;
      this.fx.ring(this.px, this.py, { color: '#22d3ee', maxRadius: 240, life: 0.55, lineWidth: 4 });
      this.fx.burst(this.px, this.py, { count: 18, colors: ['#22d3ee', '#a5f3fc', '#fff'], speed: 170 });
      for (const b of this.bridges) {
        if (Math.hypot(b.x + b.w / 2 - this.px, b.y + b.h / 2 - this.py) < 260) {
          if (!b.revealed) this.fx.burst(b.x + b.w / 2, b.y + b.h / 2, { count: 14, colors: ['#38bdf8', '#e0f2fe'], speed: 120 });
          b.revealed = true;
        }
      }
      for (const beast of this.beasts) {
        if (Math.hypot(beast.x - this.px, beast.y - this.py) < 220) {
          beast.stun = 2.6;
          this.fx.floatText(beast.x, beast.y - 24, 'STUNNED +75', '#38bdf8', 15);
          this.reportScore(this.score + 75);
        }
      }
      if (this.sound?.click) this.sound.click();
    }

    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    const nx = Math.max(30, Math.min(this.W - 30, this.px + mx * 210 * dt));
    const ny = Math.max(40, Math.min(this.H - 40, this.py + my * 210 * dt));

    let blockedByChasm = false;
    for (const b of this.bridges) {
      if (!b.revealed && nx > b.x && nx < b.x + b.w && ny > b.y && ny < b.y + b.h) {
        blockedByChasm = true;
      }
    }
    if (!blockedByChasm) {
      this.px = nx;
      this.py = ny;
      if ((mx || my) && Math.random() < 0.3) this.fx.trail(this.px, this.py + 12, { color: '#38bdf8', size: 3.5, life: 0.25 });
    }

    for (const c of this.chimes) {
      if (!c.lit && Math.hypot(c.x - this.px, c.y - this.py) < 34) {
        c.lit = true;
        this.chimesLit++;
        this.fx.burst(c.x, c.y, { count: 22, colors: ['#4ade80', '#facc15', '#fff'], speed: 190 });
        this.fx.floatText(c.x, c.y - 26, 'CHIME RESONATED! +350', '#4ade80', 17);
        this.reportScore(this.score + 350);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const beast of this.beasts) {
      if (beast.stun > 0) {
        beast.stun -= dt;
        continue;
      }
      beast.y += beast.vy * dt;
      if (beast.y < 80 || beast.y > this.H - 80) beast.vy *= -1;
      if (Math.hypot(beast.x - this.px, beast.y - this.py) < 26) {
        this.hp = Math.max(0, this.hp - 35 * dt);
      }
    }

    if (this.chimesLit >= this.chimes.length) {
      this.finishStage(this.hp >= 70 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#020617', '#0f172a', '#1e1b4b', { time: this.time, stars: 52 });

    // Glowing Astral Bridges & Dark Chasm Voids
    for (const b of this.bridges) {
      if (b.revealed) {
        drawBevelBlock(ctx, b.x, b.y, b.w, b.h, 'rgba(14,165,233,0.45)', 'rgba(30,58,138,0.65)', 10, '#38bdf8');
      } else {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)'; ctx.lineWidth = 2; ctx.stroke();
      }
    }

    // Harmonic Chime Bells
    for (const c of this.chimes) {
      const pulse = Math.sin(this.time * 4 + c.x) * 3;
      if (c.lit) {
        drawOrb(ctx, c.x, c.y + pulse, 16, '#bbf7d0', '#4ade80', '#15803d');
      } else {
        drawOrb(ctx, c.x, c.y + pulse, 15, '#fef08a', '#facc15', '#b45309');
      }
    }

    // Shadow Void Beasts
    for (const beast of this.beasts) {
      drawBevelBlock(ctx, beast.x - 16, beast.y - 16, 32, 32, beast.stun > 0 ? '#64748b' : '#f43f5e', '#450a0a', 9, beast.stun > 0 ? '#38bdf8' : '#fda4af');
      ctx.fillStyle = beast.stun > 0 ? '#cbd5e1' : '#fef08a';
      ctx.fillRect(beast.x - 9, beast.y - 6, 5, 5); ctx.fillRect(beast.x + 4, beast.y - 6, 5, 5);
    }

    drawCharacterSprite(ctx, this.px, this.py, { scale: 1.05, bodyCol: '#38bdf8', trimCol: '#0f172a', hat: 'bandana' });

    drawGlassHud(ctx, w, 'Echoes of Astris', [
      { text: `Chimes: ${this.chimesLit}/${this.chimes.length}`, color: '#4ade80' },
      { text: `HP ${Math.round(this.hp)}%`, color: this.hp > 40 ? '#38bdf8' : '#ef4444' },
    ], '[WASD] Move • [E/SPACE] Sonar Reveal & Stun');
  }
}

export default EchoesOfAstris;
