// Standardized Game Runtime Lifecycle Wrapper
// Exposes: initialize, loadAssets, showLoadingState, start, pause, resume, restart, saveProgress, complete, dispose

export class GameRuntime {
  constructor(gameEntry, engineClass, assetMgr) {
    this.gameEntry = gameEntry;
    this.engineClass = engineClass;
    this.assetManager = assetMgr;
    this.instance = null;
    this.canvas = null;
    this.sound = null;
    this.callbacks = {};
    this.state = 'IDLE'; // IDLE -> INITIALIZED -> LOADING -> RUNNING -> PAUSED -> COMPLETED -> DISPOSED
  }

  initialize(canvas, sound, callbacks = {}) {
    this.canvas = canvas;
    this.sound = sound;
    this.callbacks = callbacks;
    this.instance = new this.engineClass();

    // Provide universal pause & quality adapters for legacy engines lacking native hooks
    if (typeof this.instance.togglePause !== 'function') {
      this.instance.paused = false;
      const origUpdate = typeof this.instance.update === 'function' ? this.instance.update.bind(this.instance) : null;
      const origDraw = typeof this.instance.draw === 'function' ? this.instance.draw.bind(this.instance) : null;
      if (origUpdate) {
        this.instance.update = (...args) => {
          if (this.instance.paused) return;
          return origUpdate(...args);
        };
      }
      if (origDraw) {
        this.instance.draw = (...args) => {
          const res = origDraw(...args);
          if (this.instance.paused && this.instance.ctx && this.instance.canvas) {
            const { ctx, canvas: c } = this.instance;
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 28px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('PAUSED', c.width / 2, c.height / 2);
            ctx.restore();
          }
          return res;
        };
      }
      this.instance.togglePause = () => {
        this.instance.paused = !this.instance.paused;
        this.state = this.instance.paused ? 'PAUSED' : 'RUNNING';
      };
    }

    if (typeof this.instance.setQuality !== 'function') {
      this.instance.setQuality = (q) => {
        this.instance.quality = q || 'ULTRA';
        if (this.canvas && this.canvas.style) {
          this.canvas.style.imageRendering = q === 'LOW' ? 'pixelated' : 'auto';
        }
      };
    }

    this.state = 'INITIALIZED';
    return this.instance;
  }

  showLoadingState(ctx) {
    this.state = 'LOADING';
    if (!ctx || !this.canvas) return;
    const w = this.canvas.width || 960;
    const h = this.canvas.height || 540;
    ctx.save();
    ctx.fillStyle = '#070a12';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d6a85f';
    ctx.font = '800 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`LOADING ${(this.gameEntry?.title || 'GAME').toUpperCase()}...`, w / 2, h / 2);
    ctx.restore();
  }

  async loadAssets() {
    this.state = 'LOADING';
    if (this.assetManager && this.gameEntry) {
      await this.assetManager.preloadGameAssets(this.gameEntry);
    }
    return true;
  }

  start(level = 1, profile = null, qualityKey = 'HIGH') {
    if (!this.instance) return false;
    if (this.instance.setLevel) {
      this.instance.setLevel(level, profile);
    }
    if (this.instance.setQuality) {
      const legacyQ = qualityKey === 'MEDIUM' ? 'MED' : qualityKey;
      this.instance.setQuality(legacyQ);
    }
    this.instance.init(
      this.canvas,
      this.sound,
      this.callbacks.onScore,
      this.callbacks.onGameOver,
      this.callbacks.onStageComplete
    );
    if (typeof this.instance.start === 'function') {
      this.instance.start();
    }
    this.state = 'RUNNING';
    return true;
  }

  pause() {
    if (!this.instance || this.state !== 'RUNNING') return;
    if (this.instance.togglePause && !this.instance.paused) {
      this.instance.togglePause();
    } else {
      this.instance.paused = true;
    }
    this.state = 'PAUSED';
  }

  resume() {
    if (!this.instance || this.state !== 'PAUSED') return;
    if (this.instance.togglePause && this.instance.paused) {
      this.instance.togglePause();
    } else {
      this.instance.paused = false;
    }
    this.state = 'RUNNING';
  }

  restart(level, profile) {
    if (!this.instance) return;
    if (level !== undefined && this.instance.setLevel) {
      this.instance.setLevel(level, profile);
    }
    this.instance.restart();
    this.state = 'RUNNING';
  }

  saveProgress(storageKey, data) {
    if (typeof localStorage === 'undefined' || !storageKey) return false;
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  complete(result) {
    this.state = 'COMPLETED';
    if (this.callbacks.onComplete) {
      this.callbacks.onComplete(result);
    }
    return result;
  }

  dispose() {
    if (this.instance && this.instance.destroy) {
      this.instance.destroy();
    }
    if (this.assetManager && this.gameEntry) {
      this.assetManager.releaseGameAssets(this.gameEntry.id);
    }
    this.instance = null;
    this.state = 'DISPOSED';
  }
}
