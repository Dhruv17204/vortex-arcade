import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      if (e) { e.hp -= 10; this.kills++; this.sound?.collect?.(); }
      else this.sound?.click?.();
    }
    this.reportScore(this.kills * 250);
    if (this.kills >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 6; x++) {
        const px = 140 + x * 115 + (y % 2) * 50;
        const py = 150 + y * 110;
        ctx.strokeStyle = (x === this.cx && y === this.cy) ? '#facc15' : '#334155';
        ctx.lineWidth = (x === this.cx && y === this.cy) ? 4 : 2;
        ctx.beginPath(); ctx.arc(px, py, 44, 0, Math.PI * 2); ctx.stroke();
        if (this.units[0].x === x && this.units[0].y === y) {
          ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill();
        }
        const e = this.enemies.find(en => en.hp > 0 && en.x === x && en.y === y);
        if (e) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CROWN & BANNER: HEX • DEFEATED: ${this.kills}/3 • WASD: MOVE • SPACE: ATTACK`, 20, 30);
  }
}
export default CrownAndBannerHex;
