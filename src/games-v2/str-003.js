import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CrownAndBannerHex extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Tactical Cursor • Space: Advance/Attack Enemy Squad • Capture 3 Hexes • P: Pause';
  }
  setupWorld() {
    this.cx = 1; this.cy = 1;
    this.units = [{ x: 1, y: 1, hp: 10 }];
    this.enemies = [{ x: 3, y: 1, hp: 10 }, { x: 4, y: 2, hp: 10 }, { x: 5, y: 1, hp: 10 }];
    this.kills = 0;
  }
  update() {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(5, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(2, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    if (this.input.consumePress('Space')) {
      this.units[0].x = this.cx; this.units[0].y = this.cy;
      const e = this.enemies.find(en => en.hp > 0 && Math.abs(en.x - this.cx) <= 1 && Math.abs(en.y - this.cy) <= 1);
      if (e) {
        e.hp -= 10; this.kills++; this.sound?.collect?.();
        const px = 140 + e.x * 115 + (e.y % 2) * 50;
        const py = 160 + e.y * 110;
        this.fx.burst(px, py, { count: 16, colors: ['#facc15', '#ef4444'], speed: 150 });
      } else this.sound?.click?.();
    }
    this.reportScore(this.kills * 250);
    if (this.kills >= 3) this.finishStage(3);
  }
  _hexPath(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  draw(ctx) {
    // Tabletop Strategy War-Room Map
    const bg = ctx.createRadialGradient(480, 270, 60, 480, 270, 560);
    bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);

    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 6; x++) {
        const px = 140 + x * 115 + (y % 2) * 50;
        const py = 160 + y * 110;
        const sel = x === this.cx && y === this.cy;
        this._hexPath(ctx, px, py, 50);
        ctx.fillStyle = sel ? 'rgba(250, 204, 21, 0.14)' : 'rgba(15, 23, 42, 0.72)';
        ctx.fill();
        ctx.strokeStyle = sel ? '#facc15' : '#475569';
        ctx.lineWidth = sel ? 4 : 2;
        ctx.stroke();

        if (this.units[0].x === x && this.units[0].y === y) {
          drawOrb(ctx, px, py, 20, '#bae6fd', '#38bdf8', '#0284c7');
        }
        const e = this.enemies.find(en => en.hp > 0 && en.x === x && en.y === y);
        if (e) {
          drawOrb(ctx, px, py, 20, '#fca5a5', '#ef4444', '#7f1d1d');
        }
      }
    }

    drawGlassHud(ctx, this.W, 'CROWN & BANNER HEX', [
      { label: 'SQUADS ROUTED', value: `${this.kills}/3`, color: '#facc15' }
    ], 'WASD: MOVE • SPACE: ATTACK');
  }
}
export default CrownAndBannerHex;
