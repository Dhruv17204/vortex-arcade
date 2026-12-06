/**
 * AAA Motorsport HUD + Live Spline Minimap + Touch Controls Overlay
 */
export class RacingHud {
  constructor(canvas, { onCameraSwitch, onToggleMute, onTuneSpec, showMinimap = true } = {}) {
    this.canvas = canvas;
    this.parent = canvas?.parentElement;
    this.onCameraSwitch = onCameraSwitch;
    this.onToggleMute = onToggleMute;
    this.onTuneSpec = onTuneSpec;
    this.showMinimap = showMinimap;

    this.touch = { left: false, right: false, up: false, down: false, nitro: false, drift: false };
    this.forceTouch = typeof window !== 'undefined' && (('ontouchstart' in window) || window.innerWidth <= 820);
    this._listeners = [];
    this.el = null;
    this.minimapPath = '';
    this.minimapBounds = { minX: -50, maxX: 50, minZ: -2000, maxZ: 50 };

    if (this.parent) this._mount();
  }

  _mount() {
    if (getComputedStyle(this.parent).position === 'static') {
      this.parent.style.position = 'relative';
    }
    const existing = this.parent.querySelector('.va-racing-hud');
    if (existing) existing.remove();

    // Suppress portal's built-in mobile touch buttons so unified TouchControls never double-stack
    this._hiddenPortalControls = [];
    for (const oldCtrl of document.querySelectorAll('.mobile-touch-controls, #mobileTouchControls, .mobile-controls-overlay')) {
      if (oldCtrl.style.display !== 'none') {
        this._hiddenPortalControls.push([oldCtrl, oldCtrl.style.display]);
        oldCtrl.style.setProperty('display', 'none', 'important');
      }
    }

    const compact = typeof window !== 'undefined' && window.innerWidth <= 640;

    const el = document.createElement('div');
    el.className = 'va-racing-hud';
    el.style.cssText = [
      'position:absolute', 'inset:0', 'pointer-events:none', 'z-index:8',
      'display:flex', 'flex-direction:column', 'justify-content:space-between',
      'padding:12px 16px', 'font-family:"Inter",system-ui,sans-serif', 'color:#fff0dc',
      'user-select:none', '-webkit-user-select:none'
    ].join(';');

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
        <div class="rh-tl" style="background:rgba(14,10,14,0.88);contain:layout style;border:1px solid rgba(255,179,109,0.32);border-radius:12px;padding:${compact ? '6px 10px' : '8px 14px'};min-width:${compact ? '120px' : '185px'};box-shadow:0 8px 20px rgba(0,0,0,0.45);">
          <div class="rh-zone" style="font-size:10px;font-weight:800;letter-spacing:0.08em;color:#ffb36d;text-transform:uppercase;">STAGE</div>
          <div style="display:flex;align-items:baseline;gap:8px;margin-top:2px;">
            <span class="rh-pos" style="font-size:${compact ? '15px' : '20px'};font-weight:900;color:#ffc94a;">1st / 6</span>
            <span class="rh-time" style="font-size:${compact ? '11px' : '13px'};font-weight:700;color:#fff0DC;font-family:'JetBrains Mono',monospace;">85.0s</span>
          </div>
          <div class="rh-meta" style="font-size:9px;color:#e3c9b9;margin-top:2px;">BALANCED • CLEAR</div>
        </div>

        <div class="rh-tc" style="background:rgba(14,10,14,0.88);contain:layout style;border:1px solid rgba(255,179,109,0.28);border-radius:12px;padding:${compact ? '5px 9px' : '7px 14px'};min-width:${compact ? '110px' : '200px'};flex:0 1 auto;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,0.45);">
          <div class="rh-stage-title" style="font-size:${compact ? '10px' : '11px'};font-weight:800;letter-spacing:0.05em;color:#fff0dc;">STAGE 1 / 30</div>
          <div style="height:6px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;margin:4px 0 3px;">
            <div class="rh-prog-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#ff795c,#ffc94a);border-radius:99px;"></div>
          </div>
          <div class="rh-obj" style="font-size:9px;color:#e3c9b9;">FINISH P1 • 0%</div>
        </div>

        <div style="display:flex;gap:6px;align-items:flex-start;">
          <div class="rh-map-wrap" style="background:rgba(14,10,14,0.88);contain:layout style;border:1px solid rgba(255,179,109,0.32);border-radius:12px;padding:6px;width:92px;height:102px;display:${this.showMinimap && !compact ? 'flex' : 'none'};flex-direction:column;align-items:center;box-shadow:0 8px 20px rgba(0,0,0,0.45);">
            <svg class="rh-map-svg" viewBox="0 0 84 86" style="width:82px;height:84px;overflow:visible;">
              <path class="rh-map-track" d="" fill="none" stroke="rgba(255,240,220,0.28)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
              <path class="rh-map-line" d="" fill="none" stroke="#ffb36d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <g class="rh-map-dots"></g>
            </svg>
            <span style="font-size:8px;font-weight:700;color:#e3c9b9;letter-spacing:0.08em;margin-top:-2px;">RADAR</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;pointer-events:auto;">
            <button type="button" class="rh-cam-btn" style="background:rgba(24,14,16,0.85);color:#fff0dc;border:1px solid rgba(255,179,109,0.35);border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer;">CAM [C]</button>
            <button type="button" class="rh-mute-btn" style="background:rgba(24,14,16,0.85);color:#fff0dc;border:1px solid rgba(255,179,109,0.35);border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer;">AUDIO</button>
            <button type="button" class="rh-touch-btn" style="background:rgba(24,14,16,0.85);color:#e3c9b9;border:1px solid rgba(255,179,109,0.22);border-radius:8px;padding:4px 8px;font-size:9px;font-weight:700;cursor:pointer;">TOUCH</button>
          </div>
        </div>
      </div>

      <div class="rh-banner" style="align-self:center;text-align:center;font-family:'Syne',sans-serif;font-size:26px;font-weight:900;letter-spacing:0.06em;color:#ffc94a;text-shadow:0 4px 20px rgba(0,0,0,0.9);display:none;"></div>

      <div style="display:flex;flex-direction:column;gap:${compact ? '6px' : '8px'};">
        <div class="rh-touch-pad" style="display:${this.forceTouch ? 'flex' : 'none'};justify-content:space-between;align-items:flex-end;gap:4px;pointer-events:auto;touch-action:none;">
          <div style="display:flex;gap:${compact ? '6px' : '10px'};">
            <button type="button" data-tk="left" style="width:${compact ? '46px' : '62px'};height:${compact ? '46px' : '56px'};border-radius:12px;background:rgba(24,14,16,0.78);border:1.5px solid rgba(255,179,109,0.45);color:#fff0dc;font-size:${compact ? '16px' : '20px'};font-weight:900;touch-action:none;">◀</button>
            <button type="button" data-tk="right" style="width:${compact ? '46px' : '62px'};height:${compact ? '46px' : '56px'};border-radius:12px;background:rgba(24,14,16,0.78);border:1.5px solid rgba(255,179,109,0.45);color:#fff0dc;font-size:${compact ? '16px' : '20px'};font-weight:900;touch-action:none;">▶</button>
          </div>
          <div style="display:flex;gap:${compact ? '5px' : '8px'};align-items:flex-end;">
            <button type="button" data-tk="drift" style="width:${compact ? '44px' : '58px'};height:${compact ? '42px' : '48px'};border-radius:10px;background:rgba(250,204,21,0.22);border:1.5px solid #ffc94a;color:#ffc94a;font-size:${compact ? '9px' : '11px'};font-weight:800;touch-action:none;">DRIFT</button>
            <button type="button" data-tk="nitro" style="width:${compact ? '44px' : '58px'};height:${compact ? '42px' : '48px'};border-radius:10px;background:rgba(56,189,248,0.22);border:1.5px solid #38bdf8;color:#38bdf8;font-size:${compact ? '9px' : '11px'};font-weight:800;touch-action:none;">NITRO</button>
            <button type="button" data-tk="down" style="width:${compact ? '42px' : '56px'};height:${compact ? '44px' : '52px'};border-radius:12px;background:rgba(239,68,68,0.24);border:1.5px solid #f87171;color:#fff0dc;font-size:${compact ? '10px' : '11px'};font-weight:800;touch-action:none;">BRK</button>
            <button type="button" data-tk="up" style="width:${compact ? '50px' : '64px'};height:${compact ? '52px' : '66px'};border-radius:14px;background:rgba(50,196,106,0.28);border:1.5px solid #32c46a;color:#fff0dc;font-size:${compact ? '11px' : '12px'};font-weight:900;touch-action:none;">GAS</button>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;">
          <div style="background:rgba(14,10,14,0.88);contain:layout style;border:1px solid rgba(255,179,109,0.32);border-radius:14px;padding:8px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 20px rgba(0,0,0,0.45);">
            <svg viewBox="0 0 80 56" style="width:74px;height:50px;">
              <path d="M 10 48 A 32 32 0 1 1 70 48" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="7" stroke-linecap="round"/>
              <path class="rh-rpm-arc" d="M 10 48 A 32 32 0 1 1 70 48" fill="none" stroke="#ffb36d" stroke-width="7" stroke-linecap="round" stroke-dasharray="142" stroke-dashoffset="142"/>
              <text class="rh-gear" x="40" y="42" text-anchor="middle" fill="#ffc94a" font-size="16" font-weight="900">N</text>
            </svg>
            <div>
              <div style="display:flex;align-items:baseline;gap:4px;">
                <span class="rh-spd" style="font-size:28px;font-weight:900;line-height:1;font-family:'JetBrains Mono',monospace;color:#fff0dc;">0</span>
                <span style="font-size:10px;font-weight:700;color:#e3c9b9;">KM/H</span>
              </div>
              <div class="rh-drift-pill" style="font-size:10px;font-weight:800;color:#ffc94a;margin-top:3px;">CAM: CHASE • HP 100%</div>
            </div>
          </div>

          <div style="background:rgba(14,10,14,0.88);contain:layout style;border:1px solid rgba(56,189,248,0.36);border-radius:14px;padding:${compact ? '6px 10px' : '8px 14px'};min-width:${compact ? '130px' : '185px'};box-shadow:0 8px 20px rgba(0,0,0,0.45);pointer-events:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <span style="font-size:10px;font-weight:800;color:#38bdf8;letter-spacing:0.06em;">NITROUS</span>
              <span class="rh-tokens" style="font-size:10px;font-weight:700;color:#ffc94a;">TOKENS: 0</span>
            </div>
            <div style="height:8px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;margin:6px 0 4px;">
              <div class="rh-nitro-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#06b6d4,#e95f4f);border-radius:99px;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:9px;color:#e3c9b9;">
              <span>[SHIFT] Boost</span>
              <button type="button" class="rh-tune-btn" style="background:rgba(255,179,109,0.15);border:1px solid rgba(255,179,109,0.35);color:#ffb36d;border-radius:5px;padding:1px 6px;font-size:9px;font-weight:800;cursor:pointer;">[T] SPEC</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.parent.appendChild(el);
    this.el = el;

    // Cache DOM refs
    this.dom = {
      zone: el.querySelector('.rh-zone'),
      pos: el.querySelector('.rh-pos'),
      time: el.querySelector('.rh-time'),
      meta: el.querySelector('.rh-meta'),
      stageTitle: el.querySelector('.rh-stage-title'),
      progBar: el.querySelector('.rh-prog-bar'),
      obj: el.querySelector('.rh-obj'),
      banner: el.querySelector('.rh-banner'),
      spd: el.querySelector('.rh-spd'),
      gear: el.querySelector('.rh-gear'),
      rpmArc: el.querySelector('.rh-rpm-arc'),
      driftPill: el.querySelector('.rh-drift-pill'),
      nitroBar: el.querySelector('.rh-nitro-bar'),
      tokens: el.querySelector('.rh-tokens'),
      mapTrack: el.querySelector('.rh-map-track'),
      mapLine: el.querySelector('.rh-map-line'),
      mapDots: el.querySelector('.rh-map-dots'),
      touchPad: el.querySelector('.rh-touch-pad'),
      muteBtn: el.querySelector('.rh-mute-btn')
    };

    const bind = (target, ev, fn, opts) => {
      if (!target) return;
      target.addEventListener(ev, fn, opts);
      this._listeners.push([target, ev, fn, opts]);
    };

    bind(el.querySelector('.rh-cam-btn'), 'click', () => this.onCameraSwitch?.());
    bind(el.querySelector('.rh-mute-btn'), 'click', () => {
      const m = this.onToggleMute?.();
      if (this.dom.muteBtn) this.dom.muteBtn.textContent = m ? 'MUTED' : 'AUDIO';
    });
    bind(el.querySelector('.rh-tune-btn'), 'click', () => this.onTuneSpec?.());
    bind(el.querySelector('.rh-touch-btn'), 'click', () => {
      this.forceTouch = !this.forceTouch;
      if (this.dom.touchPad) this.dom.touchPad.style.display = this.forceTouch ? 'flex' : 'none';
    });

    el.querySelectorAll('[data-tk]').forEach((btn) => {
      const key = btn.getAttribute('data-tk');
      const down = (e) => { e.preventDefault(); this.touch[key] = true; btn.style.transform = 'scale(0.94)'; };
      const up = (e) => { e.preventDefault(); this.touch[key] = false; btn.style.transform = 'scale(1)'; };
      bind(btn, 'pointerdown', down, { passive: false });
      bind(btn, 'pointerup', up, { passive: false });
      bind(btn, 'pointercancel', up, { passive: false });
      bind(btn, 'pointerleave', up, { passive: false });
    });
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
    zone = '', stageLabel = '', posText = '1st', timeLeft = 0,
    metaText = '', progress = 0, objectiveText = '',
    speedKmh = 0, rpmRatio = 0.2, gear = '1', nitro = 100, tokens = 0,
    camName = 'CHASE', hp = 100, driftScore = 0, banner = '',
    playerXZ = null, rivalXZs = []
  } = {}) {
    if (!this.dom) return;
    if (banner) {
      this.dom.banner.textContent = banner;
      this.dom.banner.style.display = 'block';
    } else if (this.dom.banner.style.display !== 'none') {
      this.dom.banner.style.display = 'none';
    }

    const now = performance.now();
    if (this._lastHudTs && now - this._lastHudTs < 48) return;
    this._lastHudTs = now;

    this.dom.zone.textContent = zone;
    this.dom.pos.textContent = posText;
    this.dom.time.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
    this.dom.meta.textContent = metaText;
    this.dom.stageTitle.textContent = stageLabel;
    this.dom.progBar.style.width = `${Math.min(100, Math.max(0, progress * 100)).toFixed(1)}%`;
    this.dom.obj.textContent = objectiveText;
    this.dom.spd.textContent = `${Math.round(speedKmh)}`;
    this.dom.gear.textContent = gear;
    this.dom.rpmArc.setAttribute('stroke-dashoffset', (142 * (1 - Math.min(1, Math.max(0.05, rpmRatio)))).toFixed(1));
    this.dom.rpmArc.setAttribute('stroke', rpmRatio > 0.85 ? '#f43f5e' : (rpmRatio > 0.6 ? '#ffc94a' : '#38bdf8'));
    this.dom.driftPill.textContent = driftScore > 0 ? `DRIFT +${Math.round(driftScore)}` : `CAM: ${camName} • HP ${Math.round(hp)}%`;
    this.dom.nitroBar.style.width = `${Math.min(100, Math.max(0, nitro)).toFixed(1)}%`;
    this.dom.tokens.textContent = `TOKENS: ${tokens}`;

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
  }
}
