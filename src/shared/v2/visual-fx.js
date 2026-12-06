// Shared commercial-grade 2D visual FX, atmosphere, materials, HUD & sprite toolkit
// Designed for 60 FPS performance across desktop & mobile GPUs with pool caps.

export class VisualFX {
  constructor(maxParticles = 240, maxTexts = 40) {
    this.maxParticles = maxParticles;
    this.maxTexts = maxTexts;
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.shakeTime = 0;
    this.shakeDur = 0;
    this.shakeMag = 0;
    this._sx = 0;
    this._sy = 0;
  }

  reset() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
    this.shakeTime = 0;
  }

  burst(x, y, opts = {}) {
    const {
      count = 14,
      colors = ['#ffffff', '#facc15', '#38bdf8'],
      speed = 180,
      size = 5,
      life = 0.52,
      gravity = 260,
      shape = 'circle',
      spread = Math.PI * 2,
      angleOffset = 0,
    } = opts;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) this.particles.shift();
      const ang = angleOffset + (Math.random() - 0.5) * spread;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: size * (0.6 + Math.random() * 0.7),
        life: life * (0.7 + Math.random() * 0.5),
        maxLife: life,
        gravity,
        color: colors[i % colors.length],
        shape,
      });
    }
  }

  trail(x, y, opts = {}) {
    const { color = '#38bdf8', size = 4, life = 0.25, vx = 0, vy = 0, shape = 'circle' } = opts;
    if (this.particles.length >= this.maxParticles) this.particles.shift();
    this.particles.push({
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 18,
      vy: vy + (Math.random() - 0.5) * 18,
      size,
      life,
      maxLife: life,
      gravity: 0,
      color,
      shape,
    });
  }

  ring(x, y, opts = {}) {
    const { color = '#38bdf8', maxRadius = 56, life = 0.38, lineWidth = 3 } = opts;
    if (this.rings.length >= 24) this.rings.shift();
    this.rings.push({ x, y, r: 4, maxRadius, life, maxLife: life, color, lineWidth });
  }

  floatText(x, y, text, color = '#fef08a', size = 18) {
    if (this.texts.length >= this.maxTexts) this.texts.shift();
    this.texts.push({ x, y, vy: -52, text: String(text), color, size, life: 0.9, maxLife: 0.9 });
  }

  shake(mag = 6, dur = 0.18) {
    if (mag >= this.shakeMag || this.shakeTime <= 0) {
      this.shakeMag = mag;
      this.shakeDur = Math.max(0.01, dur);
      this.shakeTime = this.shakeDur;
    }
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const ratio = this.shakeTime / this.shakeDur;
      const cur = this.shakeMag * ratio;
      this._sx = (Math.random() * 2 - 1) * cur;
      this._sy = (Math.random() * 2 - 1) * cur;
    } else {
      this._sx = 0;
      this._sy = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = 1 - rg.life / rg.maxLife;
      rg.r = 4 + (rg.maxRadius - 4) * p;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.95;
    }
  }

  applyShake(ctx) {
    if (this._sx !== 0 || this._sy !== 0) {
      ctx.save();
      ctx.translate(this._sx, this._sy);
      return true;
    }
    return false;
  }

  draw(ctx) {
    ctx.save();
    for (let i = 0; i < this.rings.length; i++) {
      const rg = this.rings[i];
      const a = Math.max(0, rg.life / rg.maxLife);
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1, rg.lineWidth * a);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      const sz = Math.max(1.2, p.size * (0.4 + 0.6 * a));
      if (p.shape === 'square') {
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, sz * 0.45);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      const a = Math.max(0, Math.min(1, t.life / t.maxLife));
      ctx.globalAlpha = a;
      ctx.font = `800 ${t.size}px Inter, system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}

export function drawSky(ctx, w, h, topCol, midCol, botCol, opts = {}) {
  const { time = 0, stars = 0, sun = null, clouds = 0 } = opts;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, topCol);
  g.addColorStop(0.55, midCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (stars > 0) {
    ctx.save();
    for (let i = 0; i < stars; i++) {
      const sx = ((i * 193 + 37) % 997) / 997 * w;
      const sy = ((i * 311 + 19) % 641) / 641 * (h * 0.72);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.1 + i * 1.7));
      ctx.fillStyle = `rgba(255,255,255,${(tw * 0.78).toFixed(2)})`;
      const r = (i % 4 === 0) ? 2.1 : 1.3;
      ctx.fillRect(sx, sy, r, r);
    }
    ctx.restore();
  }

  if (sun) {
    const sx = sun.x ?? w * 0.76;
    const sy = sun.y ?? h * 0.24;
    const sr = sun.r ?? 44;
    const bloom = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.8);
    bloom.addColorStop(0, sun.core || 'rgba(255,245,200,0.95)');
    bloom.addColorStop(0.35, sun.glow || 'rgba(255,180,90,0.4)');
    bloom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = sun.disc || '#fef08a';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (clouds > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let i = 0; i < clouds; i++) {
      const cx = (((i * 217 + time * (12 + (i % 3) * 6)) % (w + 180)) - 90);
      const cy = 48 + (i * 53) % Math.max(80, h * 0.42);
      const cw = 72 + (i % 3) * 28;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.5, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cw * 0.22, cy - 6, cw * 0.28, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.2, cy - 4, cw * 0.25, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawParallaxHills(ctx, w, h, scrollX, layers) {
  for (let l = 0; l < layers.length; l++) {
    const { color, speed = 0.2, baseY = h * 0.72, amp = 42, freq = 0.008 } = layers[l];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const ox = scrollX * speed;
    for (let x = 0; x <= w + 24; x += 24) {
      const y = baseY - Math.sin((x + ox) * freq) * amp - Math.cos((x + ox) * freq * 2.1 + l) * (amp * 0.4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawNeonGrid(ctx, w, h, horizonY, lineCol = 'rgba(56, 189, 248, 0.35)', scroll = 0) {
  ctx.save();
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 1.4;
  const cx = w * 0.5;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 24, horizonY);
    ctx.lineTo(cx + i * 115, h);
    ctx.stroke();
  }
  const rows = 9;
  const phase = (scroll * 0.8) % 1;
  for (let r = 0; r <= rows; r++) {
    const t = Math.pow((r + phase) / rows, 1.85);
    const y = horizonY + t * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBevelBlock(ctx, x, y, w, h, topCol, botCol, radius = 8, rimCol = 'rgba(255,255,255,0.28)') {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 4, w, h, radius);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, topCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  if (rimCol) {
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 2, Math.max(4, w - 6), Math.max(2, Math.min(7, h * 0.22)), radius * 0.5);
    ctx.fill();
    // Subtle 2.5D lower shadow lip
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + h - Math.max(3, Math.min(6, h * 0.14)), Math.max(4, w - 4), Math.max(2, Math.min(5, h * 0.12)), radius * 0.4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawOrb(ctx, x, y, r, hiCol, midCol, edgeCol) {
  ctx.save();
  ctx.shadowColor = midCol;
  ctx.shadowBlur = Math.max(6, r * 0.65);
  const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
  g.addColorStop(0, hiCol);
  g.addColorStop(0.5, midCol);
  g.addColorStop(1, edgeCol || midCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.25, r * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCharacterSprite(ctx, x, y, opts = {}) {
  const {
    scale = 1,
    bodyCol = '#38bdf8',
    trimCol = '#0f172a',
    skinCol = '#fde68a',
    facing = 1,
    walkPhase = 0,
    hat = 'none',
    squash = 1,
    shadow = true,
  } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 20 * scale, 16 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.scale(facing * scale / squash, scale * squash);
  const legSwing = Math.sin(walkPhase) * 7;
  // Legs
  ctx.fillStyle = trimCol;
  ctx.beginPath(); ctx.roundRect(-9 + legSwing * 0.5, 7, 7, 13, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(2 - legSwing * 0.5, 7, 7, 13, 3); ctx.fill();
  // Torso
  const bg = ctx.createLinearGradient(0, -14, 0, 10);
  bg.addColorStop(0, bodyCol);
  bg.addColorStop(1, trimCol);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(-12, -13, 24, 22, 8); ctx.fill();
  // Head with 3D radial shading & eye specular
  const headG = ctx.createRadialGradient(-3, -24, 2, 0, -21, 11);
  headG.addColorStop(0, '#fff7ed');
  headG.addColorStop(0.55, skinCol);
  headG.addColorStop(1, '#c27a52');
  ctx.fillStyle = headG;
  ctx.beginPath(); ctx.arc(0, -21, 11, 0, Math.PI * 2); ctx.fill();
  // Eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(3, -22, 2.2, 0, Math.PI * 2); ctx.arc(8, -22, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(2.4, -22.8, 0.8, 0, Math.PI * 2); ctx.arc(7.4, -22.8, 0.8, 0, Math.PI * 2); ctx.fill();
  if (hat === 'bandana') {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-11, -28, 22, 5);
    ctx.beginPath(); ctx.moveTo(-11, -26); ctx.lineTo(-22 - Math.sin(walkPhase) * 4, -22); ctx.lineTo(-11, -22); ctx.fill();
  } else if (hat === 'helmet') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -23, 12.5, Math.PI, 0); ctx.fill();
  } else if (hat === 'chef') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(-4, -34, 6, 0, Math.PI * 2); ctx.arc(4, -34, 6, 0, Math.PI * 2); ctx.arc(0, -37, 7, 0, Math.PI * 2); ctx.fill();
  } else if (hat === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-9, -29); ctx.lineTo(-9, -38); ctx.lineTo(-3, -33); ctx.lineTo(0, -39); ctx.lineTo(3, -33); ctx.lineTo(9, -38); ctx.lineTo(9, -29); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawGlassHud(ctx, w, title, pills = [], rightText = '') {
  ctx.save();
  const barG = ctx.createLinearGradient(0, 0, 0, 58);
  barG.addColorStop(0, 'rgba(14, 8, 7, 0.92)');
  barG.addColorStop(0.75, 'rgba(18, 10, 8, 0.62)');
  barG.addColorStop(1, 'rgba(18, 10, 8, 0)');
  ctx.fillStyle = barG;
  ctx.fillRect(0, 0, w, 60);

  let x = 16;
  ctx.fillStyle = '#FFF0DC';
  ctx.font = '800 15px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 4;
  ctx.fillText(title, x, 24);
  ctx.shadowBlur = 0;
  x += ctx.measureText(title).width + 16;

  for (const pill of pills) {
    const label = pill?.text !== undefined
      ? String(pill.text)
      : (pill?.label !== undefined ? `${pill.label}: ${pill.value ?? ''}` : String(pill));
    const col = pill?.color || '#FFB36D';
    ctx.font = '700 12.5px Inter, system-ui, sans-serif';
    const pw = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(32, 16, 14, 0.86)';
    ctx.beginPath(); ctx.roundRect(x, 11, pw, 26, 13); ctx.fill();
    ctx.strokeStyle = col + '99';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(label, x + 11, 24);
    x += pw + 8;
  }

  if (rightText) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 12.5px Inter, system-ui, sans-serif';
    ctx.fillText(rightText, w - 16, 24);
  }
  ctx.restore();
}
