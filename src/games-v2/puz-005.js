import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class OrigamiFoldcraft extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4: Fold Top/Right/Bottom/Left Edge • Z: Undo Fold • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.folds = [false, false, false, false];
    this.target = [true, true, false, true];
    this.foldsLeft = 6;
    this.history = [];
    this.msg = 'Fold the washi sheet to match the target silhouette!';
  }

  applyFold(idx) {
    if (this.foldsLeft <= 0) return;
    if (this.folds[idx]) {
      this.msg = `Edge ${idx + 1} is already folded! Press Z to undo.`;
      this.fx.shake(4, 0.12);
      return;
    }
    this.history.push([...this.folds]);
    this.folds[idx] = true;
    this.foldsLeft--;
    this.fx.burst(260, 270, { count: 14, colors: ['#fde68a', '#f59e0b', '#fff'], speed: 150 });
    this.reportScore(this.folds.filter((v, i) => v === this.target[i]).length * 200);
    if (this.sound?.click) this.sound.click();

    const matched = this.folds.every((v, i) => v === this.target[i]);
    if (matched) {
      this.fx.burst(260, 270, { count: 28, colors: ['#4ade80', '#facc15', '#fff'], speed: 220 });
      this.reportScore(1200 + this.foldsLeft * 100);
      this.finishStage(this.foldsLeft >= 2 ? 3 : 2);
    } else if (this.foldsLeft <= 0) {
      this.failGame();
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('Digit1')) this.applyFold(0);
    if (this.input.consumePress('Digit2')) this.applyFold(1);
    if (this.input.consumePress('Digit3')) this.applyFold(2);
    if (this.input.consumePress('Digit4')) this.applyFold(3);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      this.folds = this.history.pop();
      this.foldsLeft++;
      this.msg = 'Undid last fold.';
    }
    if (this.input.consumePress('KeyH')) {
      const next = this.target.findIndex((t, i) => t && !this.folds[i]);
      this.msg = next >= 0 ? `HINT: Fold Edge [${next + 1}]` : 'Undo extra fold with Z!';
    }
  }

  drawSheet(ctx, ox, oy, state, label) {
    const size = 210;
    drawBevelBlock(ctx, ox - 12, oy - 12, size + 24, size + 24, '#451a03', '#1c1917', 12, '#b45309');
    drawBevelBlock(ctx, ox, oy, size, size, '#fef3c7', '#fde68a', 6, '#d97706');
    ctx.fillStyle = '#d97706';
    if (state[0]) drawBevelBlock(ctx, ox, oy, size, 48, '#f59e0b', '#b45309', 4, '#fef08a');
    if (state[1]) drawBevelBlock(ctx, ox + size - 48, oy, 48, size, '#f59e0b', '#b45309', 4, '#fef08a');
    if (state[2]) drawBevelBlock(ctx, ox, oy + size - 48, size, 48, '#f59e0b', '#b45309', 4, '#fef08a');
    if (state[3]) drawBevelBlock(ctx, ox, oy, 48, size, '#f59e0b', '#b45309', 4, '#fef08a');
    // Vermilion seal stamp accent
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)'; ctx.lineWidth = 2; ctx.strokeRect(ox + size / 2 - 14, oy + size / 2 - 14, 28, 28);
    ctx.fillStyle = '#FFF0DC'; ctx.font = '800 14px Inter, sans-serif';
    ctx.fillText(label, ox - 8, oy - 24);
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#292524'); bg.addColorStop(1, '#1c1917');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    this.drawSheet(ctx, 155, 165, this.folds, 'YOUR WASHI SHEET (1:Top 2:Right 3:Bottom 4:Left)');
    this.drawSheet(ctx, 595, 165, this.target, 'TARGET SILHOUETTE');

    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 40, 465);

    drawGlassHud(ctx, w, 'Origami Foldcraft', [
      { text: `Folds Left: ${this.foldsLeft}`, color: '#facc15' },
    ], '[1/2/3/4] Fold Edge • [Z] Undo • [H] Hint');
  }
}

export default OrigamiFoldcraft;
