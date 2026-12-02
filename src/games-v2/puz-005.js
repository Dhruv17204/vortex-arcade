import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class OrigamiFoldcraft extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4: Fold Top/Right/Bottom/Left Edge • Z: Undo Fold • H: Hint • P: Pause';
  }

  setupWorld() {
    // 4x4 paper cells; folding top (1) & right (2) folds those flaps
    this.folds = [false, false, false, false]; // [Top, Right, Bottom, Left]
    this.target = [true, true, false, true]; // Target silhouette
    this.foldsLeft = 6;
    this.history = [];
    this.msg = 'Fold the washi sheet to match the target silhouette!';
  }

  applyFold(idx) {
    if (this.foldsLeft <= 0) return;
    if (this.folds[idx]) {
      this.msg = `Edge ${idx + 1} is already folded! Press Z to undo.`;
      return;
    }
    this.history.push([...this.folds]);
    this.folds[idx] = true;
    this.foldsLeft--;
    this.reportScore(this.folds.filter((v, i) => v === this.target[i]).length * 200);
    if (this.sound?.click) this.sound.click();

    const matched = this.folds.every((v, i) => v === this.target[i]);
    if (matched) {
      this.reportScore(1200 + this.foldsLeft * 100);
      this.finishStage(this.foldsLeft >= 2 ? 3 : 2);
    } else if (this.foldsLeft <= 0) {
      this.failGame();
    }
  }

  update(_dt) {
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
    const size = 200;
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(ox, oy, size, size);
    ctx.fillStyle = '#d97706';
    if (state[0]) ctx.fillRect(ox, oy, size, 45);
    if (state[1]) ctx.fillRect(ox + size - 45, oy, 45, size);
    if (state[2]) ctx.fillRect(ox, oy + size - 45, size, 45);
    if (state[3]) ctx.fillRect(ox, oy, 45, size);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, size, size);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(label, ox, oy - 14);
  }

  draw(ctx) {
    ctx.fillStyle = '#292524';
    ctx.fillRect(0, 0, this.W, this.H);

    this.drawSheet(ctx, 160, 170, this.folds, 'YOUR WASHI SHEET (1:Top 2:Right 3:Bottom 4:Left)');
    this.drawSheet(ctx, 600, 170, this.target, 'TARGET SILHOUETTE');

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`ORIGAMI FOLDCRAFT • FOLDS LEFT: ${this.foldsLeft}`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 470);
  }
}

export default OrigamiFoldcraft;
