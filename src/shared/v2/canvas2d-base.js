import { createInputController } from './canvas-kit.js';
import { VisualFX } from './visual-fx.js';

export class BaseCanvas2DGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;
    this.input = null;
    this.vfx = new VisualFX();
    this.fx = this.vfx;
    this.rafId = 0;
    this.lastTs = 0;
    this.paused = false;
    this.ended = false;
    this.level = 1;
    this.profile = null;
    this.quality = 'HIGH';
    this.score = 0;
    this.W = 960;
    this.H = 540;
  }

  getControls() {
    return 'WASD / Arrows: Move • Space: Action • P: Pause • R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;
  }

  setLevel(lvl, profile) {
    this.level = Math.max(1, lvl || 1);
    this.profile = profile || null;
  }

  setQuality(q) {
    this.quality = q || 'HIGH';
    this.applyCanvasScale();
  }

  applyCanvasScale() {
    if (!this.canvas || !this.ctx) return;
    const cap = this.quality === 'LOW' ? 1 : (this.quality === 'MED' ? 1.25 : 2);
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  togglePause() {
    this.paused = !this.paused;
    if (!this.paused) this.lastTs = performance.now();
  }

  start() {
    if (!this.canvas) return;
    this.teardown();
    this.ended = false;
    this.paused = false;
    this.score = 0;
    this.applyCanvasScale();
    this.input = createInputController(this.canvas);
    this.setupWorld();
    this.lastTs = performance.now();

    const tick = (ts) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (this.input.consumePress('KeyP')) this.togglePause();
      if (this.input.consumePress('KeyR')) {
        this.vfx?.reset();
        this.restart();
        return;
      }

      if (!this.paused && !this.ended) {
        this.update(dt);
        this.vfx?.update(dt);
      }
      const shaken = this.vfx ? this.vfx.applyShake(this.ctx) : false;
      this.draw(this.ctx);
      this.vfx?.draw(this.ctx);
      if (shaken) this.ctx.restore();
      if (this.paused) {
        this.drawPauseOverlay(this.ctx);
      }
      this.input.clearFramePresses();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  drawPauseOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', this.W / 2, this.H / 2 - 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 15px Inter, system-ui, sans-serif';
    ctx.fillText('Press P to Resume • R to Restart', this.W / 2, this.H / 2 + 24);
    ctx.restore();
  }

  setupWorld() {}
  update(_dt) {}
  draw(_ctx) {}

  reportScore(val) {
    this.score = Math.max(0, Math.round(val));
    if (this.onScore) this.onScore(this.score);
  }

  finishStage(stars = 3) {
    if (this.ended) return;
    this.ended = true;
    if (this.sound?.stageComplete) this.sound.stageComplete();
    if (this.onStageComplete) this.onStageComplete(this.score, stars, this.level);
  }

  failGame() {
    if (this.ended) return;
    this.ended = true;
    if (this.sound?.gameOver) this.sound.gameOver();
    if (this.onGameOver) this.onGameOver(this.score);
  }

  restart() {
    this.start();
  }

  teardown() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.input) {
      this.input.destroy();
      this.input = null;
    }
  }

  destroy() {
    this.teardown();
  }
}
