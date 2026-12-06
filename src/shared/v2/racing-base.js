import { createThreeContext, createThreeParticlePool, buildFloatingClouds } from './three-kit.js';
import { createInputController, createOverlayHud } from './canvas-kit.js';

export class BaseThreeGame {
  constructor() {
    this.canvas = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;

    this.ctx3d = null;
    this.input = null;
    this.hud = null;
    this.rafId = 0;
    this.lastTs = 0;
    this.paused = false;
    this.ended = false;
    this.level = 1;
    this.profile = null;
    this.quality = 'HIGH';
    this.score = 0;
    this._onResize = null;
  }

  getSceneOptions() {
    return {};
  }

  getControls() {
    return 'WASD / Arrows: Drive • Space: Boost / Brake • P: Pause • R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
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
    if (this.ctx3d) {
      this.ctx3d.setQuality(this.quality);
    }
  }

  togglePause() {
    this.paused = !this.paused;
    if (!this.paused) {
      this.lastTs = performance.now();
    }
  }

  start() {
    if (!this.canvas) return;
    this.teardownScene();
    this.ended = false;
    this.paused = false;
    this.score = 0;

    this.ctx3d = createThreeContext(this.canvas, {
      quality: this.quality,
      ...this.getSceneOptions()
    });
    this.fx3d = createThreeParticlePool(this.ctx3d.scene, 180);
    this.input = createInputController(this.canvas);
    this.hud = createOverlayHud(this.canvas);

    this._onResize = () => this.ctx3d && this.ctx3d.resize();
    window.addEventListener('resize', this._onResize);

    this.setupWorld();
    if (this.ctx3d?.scene && this.ctx3d.scene.children.length < 18) {
      buildFloatingClouds(this.ctx3d.scene, { count: 8, radius: 72, yMin: 22, yMax: 34 });
    }
    this.lastTs = performance.now();
    const tick = (ts) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (this.input.consumePress('KeyP')) {
        this.togglePause();
      }
      if (this.input.consumePress('KeyR')) {
        this.restart();
        return;
      }

      if (!this.paused && !this.ended) {
        this.update(dt);
        this.fx3d?.update(dt);
      }
      this.renderHud();
      this.ctx3d.renderer.render(this.ctx3d.scene, this.ctx3d.camera);
      this.input.clearFramePresses();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  setupWorld() {}
  update(_dt) {}
  renderHud(text) {
    if (!this.hud || !text || typeof text !== 'string') return;
    const parts = text.split('|').map((s) => s.trim()).filter(Boolean);
    this.hud.update({
      topLeft: parts[0] || '',
      topCenter: parts[1] || '',
      topRight: parts.slice(2).join(' • ') || `SCORE ${this.score}`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }

  reportScore(val) {
    this.score = Math.max(0, Math.round(val));
    if (this.onScore) this.onScore(this.score);
  }

  finishStage(stars = 3) {
    if (this.ended) return;
    this.ended = true;
    if (this.sound && this.sound.stageComplete) this.sound.stageComplete();
    if (this.onStageComplete) this.onStageComplete(this.score, stars, this.level);
  }

  failGame() {
    if (this.ended) return;
    this.ended = true;
    if (this.sound && this.sound.gameOver) this.sound.gameOver();
    if (this.onGameOver) this.onGameOver(this.score);
  }

  restart() {
    this.start();
  }

  teardownScene() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
      this._onResize = null;
    }
    if (this.input) {
      this.input.destroy();
      this.input = null;
    }
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }
    if (this.ctx3d) {
      this.ctx3d.cleanup();
      this.ctx3d = null;
    }
  }

  destroy() {
    this.teardownScene();
  }
}
