/**
 * Priority 1 Motorsport HUD Overlay + Pooled SVG Curved Minimap + Touch Pad.
 * Uses GPU-only scaleX bar transforms, strict CSS containment, and dirty-checked DOM writes
 * with zero fullscreen alpha overlays or backdrop blur so Desktop & Mobile lock at 60 FPS.
 */
export class RacingHud {
  constructor(canvas, {
    onCameraSwitch = null,
    onToggleMute = null,
    onTuneSpec = null,
    onGarage = null,
    showMinimap = true
  } = {}) {
    this.canvas = canvas;
    this.parent = canvas.parentElement || document.body;
    this.onCameraSwitch = onCameraSwitch;
    this.onToggleMute = onToggleMute;
    this.onTuneSpec = onTuneSpec;
    this.onGarage = onGarage;
    this.showMinimap = showMinimap;

    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 920;
    this.forceTouch = isTouchDevice;
    this.touch = { left: false, right: false, up: false, down: false, drift: false, nitro: false };
    this._listeners = [];
    this._hiddenPortalControls = [];
    this._dotNodes = null;
    this._lastHudTs = 0;
    this._cache = {};

    if (this.parent) {
      for (const id of ['mobileTouchControls', 'touchControls']) {
        const legacy = this.parent.querySelector(`#${id}`);
        if (legacy) {
          this._hiddenPortalControls.push([legacy, legacy.style.display || '']);
          legacy.style.display = 'none';
        }
      }
    }

    this._mount();
  }

  _ensureStyles() {
    if (document.getElementById('va-racing-hud-styles')) return;
    const style = document.createElement('style');
    style.id = 'va-racing-hud-styles';
    style.textContent = `
      .va-racing-hud.rh-compact { padding: 8px 8px !important; }
      .va-racing-hud.rh-compact .rh-top-row { gap: 6px !important; }
      .va-racing-hud.rh-compact .rh-tl { padding: 6px 8px !important; min-width: 0 !important; flex: 1 1 140px; }
      .va-racing-hud.rh-compact .rh-pos { font-size: 15px !important; white-space: nowrap; }
      .va-racing-hud.rh-compact .rh-gap,
      .va-racing-hud.rh-compact .rh-time { font-size: 10px !important; white-space: nowrap; }
      .va-racing-hud.rh-compact .rh-tc { padding: 5px 8px !important; min-width: 0 !important; flex: 1 1 115px !important; }
      .va-racing-hud.rh-compact .rh-stage-title { font-size: 10px !important; }
      .va-racing-hud.rh-compact .rh-map-wrap { display: none !important; }
      .va-racing-hud.rh-compact .rh-countdown { font-size: 46px !important; }
      .va-racing-hud.rh-compact .rh-banner { font-size: 16px !important; padding: 5px 12px !important; }
      .va-racing-hud.rh-compact .rh-bottom-wrap { gap: 6px !important; }
      .va-racing-hud.rh-compact .rh-touch-pad button[data-tk="left"],
      .va-racing-hud.rh-compact .rh-touch-pad button[data-tk="right"] { width: 46px !important; height: 46px !important; font-size: 16px !important; }
      .va-racing-hud.rh-compact .rh-touch-pad button[data-tk="drift"],
      .va-racing-hud.rh-compact .rh-touch-pad button[data-tk="nitro"] { width: 44px !important; height: 42px !important; font-size: 9px !important; }
      .va-racing-hud.rh-compact .rh-touch-pad button[data-tk="down"] { width: 42px !important; height: 44px !important; font-size: 10px !important; }
      .va-racing-hud.rh-compact .rh-touch-pad button[data-tk="up"] { width: 50px !important; height: 52px !important; font-size: 11px !important; }
      .va-racing-hud.rh-compact .rh-bottom-row { gap: 6px !important; }
      .va-racing-hud.rh-compact .rh-spd-card { padding: 5px 8px !important; gap: 6px !important; min-width: 0 !important; flex: 1 1 auto; }
      .va-racing-hud.rh-compact .rh-spd-svg { width: 48px !important; height: 34px !important; }
      .va-racing-hud.rh-compact .rh-spd-info { min-width: 84px !important; }
      .va-racing-hud.rh-compact .rh-spd { font-size: 20px !important; }
      .va-racing-hud.rh-compact .rh-drift-pill { font-size: 9px !important; }
      .va-racing-hud.rh-compact .rh-nitro-card { padding: 5px 8px !important; min-width: 116px !important; flex: 0 1 142px; }
      .va-racing-hud.rh-compact .rh-nitro-head { gap: 6px !important; }
      .va-racing-hud.rh-compact .rh-nitro-foot { font-size: 8px !important; gap: 4px; }
      .va-racing-hud.rh-compact .rh-tune-btn { padding: 1px 5px !important; font-size: 8px !important; }
    `;
    document.head.appendChild(style);
  }

  _syncResponsiveLayout() {
    if (!this.el) return;
    const width = this.parent?.clientWidth || window.innerWidth;
    this.el.classList.toggle('rh-compact', width < 560);
  }

  _mount() {
    this._ensureStyles();
    this.parent.querySelectorAll('.va-racing-hud').forEach((n) => n.remove());

    const compact = (this.parent.clientWidth || window.innerWidth) < 560;
    const el = document.createElement('div');
    el.className = compact ? 'va-racing-hud rh-compact' : 'va-racing-hud';
    el.style.cssText = [
      'position:absolute', 'inset:0', 'pointer-events:none', 'z-index:25',
      'display:flex', 'flex-direction:column', 'justify-content:space-between',
      'padding:12px 16px', 'box-sizing:border-box',
      'font-family:"Inter",system-ui,sans-serif', 'color:#fff0dc',
      'user-select:none', '-webkit-user-select:none'
    ].join(';');

    const cardStyle = 'background:rgba(14,10,14,0.88);contain:layout style paint;border:1px solid rgba(255,179,109,0.34);border-radius:12px;box-sizing:border-box;';

    el.innerHTML = `
      <div class="rh-top-row" style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
        <div class="rh-tl" style="${cardStyle}padding:8px 14px;min-width:195px;">
          <div class="rh-zone" style="font-size:10px;font-weight:800;letter-spacing:0.08em;color:#ffb36d;text-transform:uppercase;">MARINE PROMENADE</div>
          <div style="display:flex;align-items:baseline;gap:8px;margin-top:2px;">
            <span class="rh-pos" style="font-size:22px;font-weight:900;color:#ffc94a;">1st / 5</span>
            <span class="rh-gap" style="font-size:11px;font-weight:800;color:#38bdf8;font-family:'JetBrains Mono',monospace;">P1 LEAD</span>
            <span class="rh-time" style="font-size:12px;font-weight:700;color:#fff0dc;margin-left:auto;font-family:'JetBrains Mono',monospace;">92.0s</span>
          </div>
          <div class="rh-meta" style="font-size:9px;color:#e3c9b9;margin-top:2px;">BALANCED • GOLDEN HOUR</div>
        </div>

        <div class="rh-tc" style="${cardStyle}padding:7px 14px;min-width:215px;flex:0 1 auto;text-align:center;">
          <div class="rh-stage-title" style="font-size:11px;font-weight:800;letter-spacing:0.05em;color:#fff0dc;">STAGE 1 / 30 • VELOCITY</div>
          <div style="height:6px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;margin:4px 0 3px;">
            <div class="rh-prog-bar" style="width:100%;height:100%;transform:scaleX(0);transform-origin:left center;will-change:transform;background:linear-gradient(90deg,#ff795c,#ffc94a);border-radius:99px;"></div>
          </div>
          <div class="rh-obj" style="font-size:9px;color:#e3c9b9;">NEAR MISSES: 0 • 0%</div>
        </div>

        <div style="display:flex;gap:6px;align-items:flex-start;">
          <div class="rh-map-wrap" style="${cardStyle}padding:6px;width:92px;height:104px;display:${this.showMinimap ? 'flex' : 'none'};flex-direction:column;align-items:center;">
            <svg class="rh-map-svg" viewBox="0 0 84 86" style="width:82px;height:84px;overflow:visible;">
              <path class="rh-map-track" d="" fill="none" stroke="rgba(255,240,220,0.28)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
              <path class="rh-map-line" d="" fill="none" stroke="#ffb36d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <g class="rh-map-dots"></g>
            </svg>
            <span style="font-size:8px;font-weight:700;color:#e3c9b9;letter-spacing:0.08em;margin-top:-2px;">RADAR</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;pointer-events:auto;">
            <button type="button" class="rh-cam-btn" style="background:rgba(24,14,16,0.9);color:#fff0dc;border:1px solid rgba(255,179,109,0.38);border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer;">CAM [C]</button>
            <button type="button" class="rh-mute-btn" style="background:rgba(24,14,16,0.9);color:#fff0dc;border:1px solid rgba(255,179,109,0.38);border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer;">AUDIO</button>
            <button type="button" class="rh-touch-btn" style="background:rgba(24,14,16,0.9);color:#e3c9b9;border:1px solid rgba(255,179,109,0.24);border-radius:8px;padding:4px 8px;font-size:9px;font-weight:700;cursor:pointer;">TOUCH</button>
            ${this.onGarage ? '<button type="button" class="rh-garage-btn" style="background:rgba(14,32,54,0.92);color:#38bdf8;border:1px solid rgba(56,189,248,0.45);border-radius:8px;padding:4px 8px;font-size:9px;font-weight:800;cursor:pointer;">GARAGE [G]</button>' : ''}
          </div>
        </div>
      </div>

      <div style="align-self:center;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;">
        <div class="rh-countdown" style="display:none;font-family:'Syne',sans-serif;font-size:68px;font-weight:900;letter-spacing:0.08em;color:#ffc94a;text-shadow:0 4px 16px rgba(0,0,0,0.9);">3</div>
        <div class="rh-banner" style="display:none;text-align:center;font-family:'Syne',sans-serif;font-size:24px;font-weight:900;letter-spacing:0.06em;color:#38bdf8;background:rgba(12,10,16,0.82);padding:6px 16px;border-radius:10px;border:1px solid rgba(56,189,248,0.45);"></div>
      </div>

      <div class="rh-bottom-wrap" style="display:flex;flex-direction:column;gap:8px;">
        <div class="rh-touch-pad" style="display:${this.forceTouch ? 'flex' : 'none'};justify-content:space-between;align-items:flex-end;gap:4px;pointer-events:auto;touch-action:none;">
          <div style="display:flex;gap:8px;">
            <button type="button" data-tk="left" style="width:62px;height:56px;border-radius:12px;background:rgba(24,14,16,0.82);border:1.5px solid rgba(255,179,109,0.45);color:#fff0dc;font-size:20px;font-weight:900;touch-action:none;">◀</button>
            <button type="button" data-tk="right" style="width:62px;height:56px;border-radius:12px;background:rgba(24,14,16,0.82);border:1.5px solid rgba(255,179,109,0.45);color:#fff0dc;font-size:20px;font-weight:900;touch-action:none;">▶</button>
          </div>
          <div style="display:flex;gap:6px;align-items:flex-end;">
            <button type="button" data-tk="drift" style="width:58px;height:48px;border-radius:10px;background:rgba(250,204,21,0.22);border:1.5px solid #ffc94a;color:#ffc94a;font-size:11px;font-weight:800;touch-action:none;">DRIFT</button>
            <button type="button" data-tk="nitro" style="width:58px;height:48px;border-radius:10px;background:rgba(56,189,248,0.22);border:1.5px solid #38bdf8;color:#38bdf8;font-size:11px;font-weight:800;touch-action:none;">NITRO</button>
            <button type="button" data-tk="down" style="width:56px;height:52px;border-radius:12px;background:rgba(239,68,68,0.24);border:1.5px solid #f87171;color:#fff0dc;font-size:11px;font-weight:800;touch-action:none;">BRK</button>
            <button type="button" data-tk="up" style="width:64px;height:66px;border-radius:14px;background:rgba(50,196,106,0.28);border:1.5px solid #32c46a;color:#fff0dc;font-size:12px;font-weight:900;touch-action:none;">GAS</button>
          </div>
        </div>

        <div class="rh-bottom-row" style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;max-width:100%;">
          <div class="rh-spd-card" style="${cardStyle}border-radius:14px;padding:8px 14px;display:flex;align-items:center;gap:10px;">
            <svg class="rh-spd-svg" viewBox="0 0 80 56" style="width:74px;height:50px;flex-shrink:0;">
              <path d="M 10 48 A 32 32 0 1 1 70 48" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="7" stroke-linecap="round"/>
              <path class="rh-rpm-arc" d="M 10 48 A 32 32 0 1 1 70 48" fill="none" stroke="#ffb36d" stroke-width="7" stroke-linecap="round" stroke-dasharray="142" stroke-dashoffset="142"/>
              <text class="rh-gear" x="40" y="42" text-anchor="middle" fill="#ffc94a" font-size="16" font-weight="900">N</text>
            </svg>
            <div class="rh-spd-info" style="min-width:142px;">
              <div style="display:flex;align-items:baseline;gap:4px;">
                <span class="rh-spd" style="font-size:28px;font-weight:900;line-height:1;font-family:'JetBrains Mono',monospace;color:#fff0dc;">0</span>
                <span style="font-size:10px;font-weight:700;color:#e3c9b9;">KM/H</span>
              </div>
              <div class="rh-drift-pill" style="font-size:10px;font-weight:800;color:#ffc94a;margin-top:2px;">CAM: CHASE • 100%</div>
              <div style="display:flex;align-items:center;gap:5px;margin-top:4px;">
                <span style="font-size:8px;font-weight:800;color:#e3c9b9;">HULL</span>
                <div style="flex:1;height:5px;background:rgba(255,255,255,0.14);border-radius:99px;overflow:hidden;">
                  <div class="rh-hp-bar" style="width:100%;height:100%;transform:scaleX(1);transform-origin:left center;will-change:transform;background:#32c46a;border-radius:99px;"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="rh-nitro-card" style="${cardStyle}border-color:rgba(56,189,248,0.36);border-radius:14px;padding:8px 14px;min-width:190px;pointer-events:auto;">
            <div class="rh-nitro-head" style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <span style="font-size:10px;font-weight:800;color:#38bdf8;letter-spacing:0.06em;">NITROUS</span>
              <span class="rh-tokens" style="font-size:10px;font-weight:700;color:#ffc94a;white-space:nowrap;">TOKENS: 0</span>
            </div>
            <div style="height:8px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;margin:6px 0 4px;">
              <div class="rh-nitro-bar" style="width:100%;height:100%;transform:scaleX(1);transform-origin:left center;will-change:transform;background:linear-gradient(90deg,#06b6d4,#e95f4f);border-radius:99px;"></div>
            </div>
            <div class="rh-nitro-foot" style="display:flex;justify-content:space-between;align-items:center;font-size:9px;color:#e3c9b9;">
              <span>[SHIFT] Boost</span>
              <button type="button" class="rh-tune-btn" style="background:rgba(255,179,109,0.15);border:1px solid rgba(255,179,109,0.35);color:#ffb36d;border-radius:5px;padding:1px 6px;font-size:9px;font-weight:800;cursor:pointer;white-space:nowrap;">[T] SPEC</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.parent.appendChild(el);
    this.el = el;
    this.dom = {
      zone: el.querySelector('.rh-zone'),
      pos: el.querySelector('.rh-pos'),
      gap: el.querySelector('.rh-gap'),
      time: el.querySelector('.rh-time'),
      meta: el.querySelector('.rh-meta'),
      stageTitle: el.querySelector('.rh-stage-title'),
      progBar: el.querySelector('.rh-prog-bar'),
      obj: el.querySelector('.rh-obj'),
      spd: el.querySelector('.rh-spd'),
      gear: el.querySelector('.rh-gear'),
      rpmArc: el.querySelector('.rh-rpm-arc'),
      driftPill: el.querySelector('.rh-drift-pill'),
      hpBar: el.querySelector('.rh-hp-bar'),
      nitroBar: el.querySelector('.rh-nitro-bar'),
      tokens: el.querySelector('.rh-tokens'),
      countdown: el.querySelector('.rh-countdown'),
      banner: el.querySelector('.rh-banner'),
      mapTrack: el.querySelector('.rh-map-track'),
      mapLine: el.querySelector('.rh-map-line'),
      mapDots: el.querySelector('.rh-map-dots'),
      touchPad: el.querySelector('.rh-touch-pad'),
      muteBtn: el.querySelector('.rh-mute-btn')
    };

    const listen = (target, ev, fn, opts) => {
      if (!target) return;
      target.addEventListener(ev, fn, opts);
      this._listeners.push([target, ev, fn, opts]);
    };

    listen(el.querySelector('.rh-cam-btn'), 'click', () => this.onCameraSwitch?.());
    listen(el.querySelector('.rh-tune-btn'), 'click', () => this.onTuneSpec?.());
    listen(el.querySelector('.rh-garage-btn'), 'click', () => this.onGarage?.());
    listen(el.querySelector('.rh-touch-btn'), 'click', () => {
      this.forceTouch = !this.forceTouch;
      if (this.dom.touchPad) this.dom.touchPad.style.display = this.forceTouch ? 'flex' : 'none';
    });
    listen(this.dom.muteBtn, 'click', () => {
      const muted = this.onToggleMute?.();
      if (this.dom.muteBtn) this.dom.muteBtn.textContent = muted ? 'MUTED' : 'AUDIO';
    });

    el.querySelectorAll('[data-tk]').forEach((btn) => {
      const key = btn.getAttribute('data-tk');
      const down = (e) => { e.preventDefault(); this.touch[key] = true; btn.style.transform = 'scale(0.94)'; };
      const up = (e) => { e.preventDefault(); this.touch[key] = false; btn.style.transform = 'scale(1)'; };
      listen(btn, 'pointerdown', down);
      listen(btn, 'pointerup', up);
      listen(btn, 'pointercancel', up);
      listen(btn, 'pointerleave', up);
    });

    const onResize = () => this._syncResponsiveLayout();
    listen(window, 'resize', onResize);
    if (typeof ResizeObserver !== 'undefined' && this.parent) {
      this._resizeObserver = new ResizeObserver(onResize);
      this._resizeObserver.observe(this.parent);
    }
    this._syncResponsiveLayout();
  }

  _setText(key, el, val) {
    if (this._cache[key] !== val) {
      this._cache[key] = val;
      el.textContent = val;
    }
  }

  setMinimapSpline(points = []) {
    if (!this.dom?.mapTrack || points.length < 2) return;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    this.minimapBounds = { minX, maxX, minZ, maxZ };
    const d = points.map((p, idx) => {
      const { mx, my } = this._project(p.x, p.z);
      return `${idx === 0 ? 'M' : 'L'}${mx.toFixed(1)},${my.toFixed(1)}`;
    }).join(' ');
    this.dom.mapTrack.setAttribute('d', d);
    this.dom.mapLine.setAttribute('d', d);
  }

  _project(x, z) {
    const { minX, maxX, minZ, maxZ } = this.minimapBounds;
    const spanX = Math.max(40, maxX - minX);
    const spanZ = Math.max(40, maxZ - minZ);
    const mx = 10 + ((x - minX) / spanX) * 64;
    const my = 6 + ((z - minZ) / spanZ) * 74;
    return { mx, my };
  }

  update({
    zone = '', stageLabel = '', posText = '1st / 5', gapText = 'P1 LEAD', timeLeft = 0,
    metaText = '', progress = 0, objectiveText = '',
    speedKmh = 0, rpmRatio = 0.2, gear = '1', nitro = 100, tokens = 0,
    camName = 'CHASE', hp = 100, driftScore = 0, driftMult = 1,
    countdownText = '', countdownColor = '#ffc94a', banner = '',
    playerXZ = null, rivalXZs = []
  } = {}) {
    if (!this.dom) return;

    if (countdownText) {
      this._setText('cd', this.dom.countdown, countdownText);
      if (this._cache.cdc !== countdownColor) {
        this._cache.cdc = countdownColor;
        this.dom.countdown.style.color = countdownColor;
      }
      if (this.dom.countdown.style.display !== 'block') this.dom.countdown.style.display = 'block';
    } else if (this.dom.countdown.style.display !== 'none') {
      this.dom.countdown.style.display = 'none';
    }

    if (banner) {
      this._setText('ban', this.dom.banner, banner);
      if (this.dom.banner.style.display !== 'block') this.dom.banner.style.display = 'block';
    } else if (this.dom.banner.style.display !== 'none') {
      this.dom.banner.style.display = 'none';
    }

    const now = performance.now();
    if (this._lastHudTs && now - this._lastHudTs < 75) return;
    this._lastHudTs = now;

    this._setText('zone', this.dom.zone, zone);
    this._setText('pos', this.dom.pos, posText);
    this._setText('gap', this.dom.gap, gapText);
    this._setText('time', this.dom.time, `${Math.max(0, timeLeft).toFixed(1)}s`);
    this._setText('meta', this.dom.meta, metaText);
    this._setText('stageTitle', this.dom.stageTitle, stageLabel);
    this._setText('obj', this.dom.obj, objectiveText);
    this._setText('spd', this.dom.spd, `${Math.round(speedKmh)}`);
    this._setText('gear', this.dom.gear, gear);
    this._setText('tokens', this.dom.tokens, `TOKENS: ${tokens}`);

    const progScale = Math.min(1, Math.max(0, progress)).toFixed(3);
    if (this._cache.prog !== progScale) {
      this._cache.prog = progScale;
      this.dom.progBar.style.transform = `scaleX(${progScale})`;
    }

    const dashOff = (142 * (1 - Math.min(1, Math.max(0.05, rpmRatio)))).toFixed(1);
    if (this._cache.dash !== dashOff) {
      this._cache.dash = dashOff;
      this.dom.rpmArc.setAttribute('stroke-dashoffset', dashOff);
    }
    const arcColor = rpmRatio > 0.85 ? '#f43f5e' : (rpmRatio > 0.6 ? '#ffc94a' : '#38bdf8');
    if (this._cache.arcColor !== arcColor) {
      this._cache.arcColor = arcColor;
      this.dom.rpmArc.setAttribute('stroke', arcColor);
    }

    const driftTxt = driftScore > 2
      ? `DRIFT +${Math.round(driftScore)} • x${driftMult.toFixed(1)}`
      : `CAM: ${camName} • ${Math.round(hp)}%`;
    this._setText('driftPill', this.dom.driftPill, driftTxt);

    const hpScale = Math.min(1, Math.max(0, hp / 100)).toFixed(2);
    if (this._cache.hpS !== hpScale) {
      this._cache.hpS = hpScale;
      this.dom.hpBar.style.transform = `scaleX(${hpScale})`;
    }
    const hpColor = hp > 60 ? '#32c46a' : (hp > 32 ? '#facc15' : '#ef4444');
    if (this._cache.hpC !== hpColor) {
      this._cache.hpC = hpColor;
      this.dom.hpBar.style.background = hpColor;
    }

    const nitroScale = Math.min(1, Math.max(0, nitro / 100)).toFixed(3);
    if (this._cache.nitro !== nitroScale) {
      this._cache.nitro = nitroScale;
      this.dom.nitroBar.style.transform = `scaleX(${nitroScale})`;
    }

    if (this.showMinimap && playerXZ && this.dom.mapDots) {
      const svgNS = 'http://www.w3.org/2000/svg';
      const totalDots = rivalXZs.length + 1;
      if (!this._dotNodes || this._dotNodes.length !== totalDots) {
        this.dom.mapDots.innerHTML = '';
        this._dotNodes = [];
        for (let i = 0; i < totalDots; i++) {
          const isPlayer = i === totalDots - 1;
          const c = document.createElementNS(svgNS, 'circle');
          c.setAttribute('r', isPlayer ? '4.2' : '3.1');
          c.setAttribute('fill', isPlayer ? '#38bdf8' : '#e95f4f');
          if (isPlayer) {
            c.setAttribute('stroke', '#ffffff');
            c.setAttribute('stroke-width', '1.2');
          }
          this.dom.mapDots.appendChild(c);
          this._dotNodes.push(c);
        }
      }
      for (let i = 0; i < rivalXZs.length; i++) {
        const rp = this._project(rivalXZs[i].x, rivalXZs[i].z);
        this._dotNodes[i].setAttribute('cx', rp.mx.toFixed(1));
        this._dotNodes[i].setAttribute('cy', rp.my.toFixed(1));
      }
      const pp = this._project(playerXZ.x, playerXZ.z);
      const pNode = this._dotNodes[this._dotNodes.length - 1];
      pNode.setAttribute('cx', pp.mx.toFixed(1));
      pNode.setAttribute('cy', pp.my.toFixed(1));
    }
  }

  destroy() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    for (const [t, ev, fn, opts] of this._listeners) {
      t.removeEventListener(ev, fn, opts);
    }
    this._listeners = [];
    for (const [el, prev] of (this._hiddenPortalControls || [])) {
      el.style.display = prev;
    }
    this._hiddenPortalControls = [];
    if (this.el?.parentElement) this.el.parentElement.removeChild(this.el);
    this.el = null;
    this.dom = null;
    this._dotNodes = null;
    this._cache = {};
  }
}
