export function createInputController(canvas) {
  const keys = new Set();
  const justPressed = new Set();
  const pointer = { x: 0, y: 0, down: false };

  const onKeyDown = (e) => {
    const code = e.code;
    if (!keys.has(code)) justPressed.add(code);
    keys.add(code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  const clearAll = () => {
    keys.clear();
    justPressed.clear();
    pointer.down = false;
  };

  const updatePointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointer.x = ((e.clientX - rect.left) / rect.width) * 960;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 540;
    }
  };

  const onPointerDown = (e) => {
    pointer.down = true;
    updatePointer(e);
  };

  const onPointerMove = (e) => {
    updatePointer(e);
  };

  const onPointerUp = () => {
    pointer.down = false;
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearAll);
  document.addEventListener('visibilitychange', clearAll);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    isDown(code) {
      return keys.has(code);
    },
    anyDown(codes) {
      return codes.some((c) => keys.has(c));
    },
    consumePress(code) {
      if (justPressed.has(code)) {
        justPressed.delete(code);
        return true;
      }
      return false;
    },
    clearFramePresses() {
      justPressed.clear();
    },
    pointer,
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', clearAll);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    }
  };
}

export function createOverlayHud(canvas) {
  const parent = canvas.parentElement;
  if (!parent) return null;
  if (getComputedStyle(parent).position === 'static') {
    parent.style.position = 'relative';
  }
  const existing = parent.querySelector('.v2-hud-overlay');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.className = 'v2-hud-overlay';
  el.style.cssText = [
    'position:absolute',
    'inset:0',
    'pointer-events:none',
    'display:flex',
    'flex-direction:column',
    'justify-content:space-between',
    'padding:14px 18px',
    'font-family:Inter,system-ui,sans-serif',
    'color:#f8fafc',
    'z-index:5'
  ].join(';');

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div class="v2-hud-tl" style="background:rgba(10,15,30,0.72);backdrop-filter:blur(6px);border:1px solid rgba(56,189,248,0.32);border-radius:10px;padding:8px 14px;min-width:190px;"></div>
      <div class="v2-hud-tc" style="background:rgba(10,15,30,0.72);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,0.16);border-radius:10px;padding:6px 14px;text-align:center;font-size:12px;font-weight:700;letter-spacing:0.06em;"></div>
      <div class="v2-hud-tr" style="background:rgba(10,15,30,0.72);backdrop-filter:blur(6px);border:1px solid rgba(250,204,21,0.32);border-radius:10px;padding:8px 14px;text-align:right;min-width:170px;"></div>
    </div>
    <div class="v2-hud-banner" style="align-self:center;background:rgba(10,15,30,0.85);border:1px solid rgba(56,189,248,0.5);border-radius:12px;padding:10px 22px;font-size:15px;font-weight:700;letter-spacing:0.05em;display:none;"></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;">
      <div class="v2-hud-bl" style="background:rgba(10,15,30,0.72);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,0.14);border-radius:10px;padding:8px 14px;font-size:12px;"></div>
      <div class="v2-hud-br" style="background:rgba(10,15,30,0.72);backdrop-filter:blur(6px);border:1px solid rgba(56,189,248,0.32);border-radius:10px;padding:8px 14px;min-width:170px;text-align:right;"></div>
    </div>
  `;
  parent.appendChild(el);

  const tl = el.querySelector('.v2-hud-tl');
  const tc = el.querySelector('.v2-hud-tc');
  const tr = el.querySelector('.v2-hud-tr');
  const bl = el.querySelector('.v2-hud-bl');
  const br = el.querySelector('.v2-hud-br');
  const banner = el.querySelector('.v2-hud-banner');

  return {
    update({ topLeft = '', topCenter = '', topRight = '', bottomLeft = '', bottomRight = '', bannerText = '' }) {
      if (tl.innerHTML !== topLeft) tl.innerHTML = topLeft;
      if (tc.innerHTML !== topCenter) tc.innerHTML = topCenter;
      if (tr.innerHTML !== topRight) tr.innerHTML = topRight;
      if (bl.innerHTML !== bottomLeft) bl.innerHTML = bottomLeft;
      if (br.innerHTML !== bottomRight) br.innerHTML = bottomRight;
      if (bannerText) {
        banner.style.display = 'block';
        if (banner.textContent !== bannerText) banner.textContent = bannerText;
      } else {
        banner.style.display = 'none';
      }
    },
    destroy() {
      el.remove();
    }
  };
}
