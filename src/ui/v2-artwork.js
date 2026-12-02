// High-craft stylized procedural illustration renderer for Vortex Arcade 2.0
// Keeps vibrant game-native colors on artwork while blending into Warm Cocoa portals.

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function normalizeGenreKey(genre = '') {
  const g = genre.toLowerCase();
  if (g.includes('rac')) return 'racing';
  if (g.includes('adv') || g.includes('action')) return 'adventure';
  if (g.includes('puz')) return 'puzzle';
  if (g.includes('spo')) return 'sports';
  if (g.includes('sur') || g.includes('shoot')) return 'survival';
  if (g.includes('pla')) return 'platformer';
  if (g.includes('sim')) return 'simulation';
  if (g.includes('str')) return 'strategy';
  if (g.includes('mul')) return 'multiplayer';
  return 'arcade';
}

const GENRE_THEMES = {
  racing:      ['#1a1033', '#9d174d', '#f97316', '#facc15', '#38bdf8'],
  adventure:   ['#0b2942', '#0e7490', '#22c55e', '#facc15', '#fde68a'],
  puzzle:      ['#1e1b4b', '#6d28d9', '#ec4899', '#22d3ee', '#a3e635'],
  sports:      ['#064e3b', '#059669', '#0284c7', '#fb923c', '#fde047'],
  survival:    ['#0f172a', '#1e293b', '#ef4444', '#f59e0b', '#38bdf8'],
  platformer:  ['#0369a1', '#38bdf8', '#4ade80', '#facc15', '#fb7185'],
  simulation:  ['#0f172a', '#1d4ed8', '#14b8a6', '#facc15', '#fb923c'],
  strategy:    ['#172554', '#312e81', '#eab308', '#ef4444', '#38bdf8'],
  multiplayer: ['#3b0764', '#9333ea', '#38bdf8', '#f43f5e', '#facc15'],
  arcade:      ['#1e1b4b', '#be185d', '#38bdf8', '#facc15', '#4ade80']
};

export function drawDailySkyIslandsCover(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0284c7');
  sky.addColorStop(0.55, '#38bdf8');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sun bloom
  const sun = ctx.createRadialGradient(w * 0.5, h * 0.28, 8, w * 0.5, h * 0.28, w * 0.45);
  sun.addColorStop(0, 'rgba(254, 249, 195, 0.8)');
  sun.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Fluffy volumetric cloud puffs
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  [
    [w * 0.14, h * 0.34, 22], [w * 0.21, h * 0.3, 28], [w * 0.28, h * 0.35, 20],
    [w * 0.72, h * 0.3, 24], [w * 0.79, h * 0.26, 30], [w * 0.87, h * 0.32, 22]
  ].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });

  // Floating rock islands with shaded undersides + lush grass turf + waterfalls
  const islands = [
    { cx: w * 0.18, cy: h * 0.72, rx: w * 0.14, ry: h * 0.12 },
    { cx: w * 0.84, cy: h * 0.68, rx: w * 0.13, ry: h * 0.11 },
    { cx: w * 0.51, cy: h * 0.64, rx: w * 0.27, ry: h * 0.17 }
  ];
  islands.forEach((isl, idx) => {
    const rockG = ctx.createLinearGradient(isl.cx - isl.rx, isl.cy, isl.cx + isl.rx, isl.cy + isl.ry * 2.1);
    rockG.addColorStop(0, '#9a5b32');
    rockG.addColorStop(1, '#5c2e14');
    ctx.fillStyle = rockG;
    ctx.beginPath();
    ctx.moveTo(isl.cx - isl.rx, isl.cy);
    ctx.quadraticCurveTo(isl.cx - isl.rx * 0.4, isl.cy + isl.ry * 2.1, isl.cx, isl.cy + isl.ry * 2.3);
    ctx.quadraticCurveTo(isl.cx + isl.rx * 0.45, isl.cy + isl.ry * 1.9, isl.cx + isl.rx, isl.cy);
    ctx.closePath(); ctx.fill();

    // Lush emerald turf top cap
    const turfG = ctx.createLinearGradient(0, isl.cy - isl.ry * 0.5, 0, isl.cy + isl.ry * 0.4);
    turfG.addColorStop(0, '#86efac');
    turfG.addColorStop(1, '#16a34a');
    ctx.fillStyle = turfG;
    ctx.beginPath();
    ctx.ellipse(isl.cx, isl.cy, isl.rx * 1.03, isl.ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    if (idx === 2) {
      // Shimmering waterfall cascading off main island
      const wf = ctx.createLinearGradient(0, isl.cy, 0, h);
      wf.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
      wf.addColorStop(1, 'rgba(186, 230, 253, 0.25)');
      ctx.fillStyle = wf;
      ctx.fillRect(isl.cx - 8, isl.cy + 4, 15, h - isl.cy);
      // Foliage trees flanking castle
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.arc(isl.cx - 46, isl.cy - 12, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(isl.cx + 46, isl.cy - 10, 12, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Storybook Sky Castle with warm sunlit towers
  const cx = w * 0.51;
  const cy = h * 0.6;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.roundRect(cx - 34, cy - 30, 68, 32, 3); ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 44, cy - 48, 17, 50);
  ctx.fillRect(cx + 27, cy - 48, 17, 50);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 13, cy - 68, 26, 68);
  // Windows & gate
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(cx - 5, cy - 54, 10, 14);
  ctx.fillStyle = '#78350f';
  ctx.beginPath(); ctx.arc(cx, cy, 9, Math.PI, 0); ctx.fill();

  // Terracotta / Coral Spire Roofs + Golden Flags
  ctx.fillStyle = '#ef4444';
  [[cx - 35.5, cy - 48, 12, 20], [cx + 35.5, cy - 48, 12, 20], [cx, cy - 68, 17, 26]].forEach(([rx, ry, rw, rh]) => {
    ctx.beginPath(); ctx.moveTo(rx - rw, ry); ctx.lineTo(rx, ry - rh); ctx.lineTo(rx + rw, ry); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(rx - 1, ry - rh - 10, 2, 10);
    ctx.fillRect(rx + 1, ry - rh - 10, 8, 5);
    ctx.fillStyle = '#ef4444';
  });
}

export function drawV2Cover(ctx, w, h, game) {
  const genreKey = normalizeGenreKey(game?.genre || game?.category || 'arcade');
  if (game?.id === 'PLA-001' || game?.id === 'ADV-001') {
    drawDailySkyIslandsCover(ctx, w, h);
    return;
  }

  const rand = seeded(hashStr(`${game?.id || ''}:${game?.title || ''}`));
  const pal = GENRE_THEMES[genreKey] || GENRE_THEMES.arcade;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, pal[0]);
  bg.addColorStop(0.65, pal[1]);
  bg.addColorStop(1, pal[0]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const sunX = w * (0.25 + rand() * 0.5);
  const sunY = h * (0.28 + rand() * 0.25);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, w * 0.45);
  glow.addColorStop(0, pal[3] + 'cc');
  glow.addColorStop(0.4, pal[2] + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (genreKey === 'racing') {
    ctx.fillStyle = 'rgba(15, 10, 35, 0.72)';
    ctx.beginPath(); ctx.moveTo(0, h * 0.58);
    ctx.lineTo(w * 0.25, h * 0.42); ctx.lineTo(w * 0.55, h * 0.54);
    ctx.lineTo(w * 0.8, h * 0.38); ctx.lineTo(w, h * 0.56); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, h * 0.55); ctx.lineTo(w * 0.56, h * 0.55);
    ctx.lineTo(w * 0.92, h); ctx.lineTo(w * 0.08, h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal[3]; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.57); ctx.lineTo(w * 0.5, h); ctx.stroke();
    ctx.fillStyle = pal[4];
    ctx.beginPath(); ctx.roundRect(w * 0.34, h * 0.68, w * 0.32, h * 0.16, 8); ctx.fill();
    ctx.fillStyle = '#090d16'; ctx.fillRect(w * 0.4, h * 0.63, w * 0.2, h * 0.08);
    ctx.fillStyle = '#facc15'; ctx.fillRect(w * 0.36, h * 0.76, 12, 5); ctx.fillRect(w * 0.64 - 12, h * 0.76, 12, 5);
  } else if (genreKey === 'puzzle') {
    const cols = [pal[2], pal[3], pal[4], '#a855f7'];
    for (let i = 0; i < 6; i++) {
      const bx = w * (0.24 + (i % 3) * 0.26);
      const by = h * (0.3 + Math.floor(i / 3) * 0.32);
      const s = Math.min(w, h) * 0.18;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.roundRect(bx - s / 2, by - s / 2, s, s, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(bx - s / 2 + 4, by - s / 2 + 4, s - 8, 5);
    }
  } else if (genreKey === 'sports') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.62, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, h * 0.62); ctx.lineTo(w, h * 0.62); ctx.stroke();
    const ballGrad = ctx.createRadialGradient(w * 0.48, h * 0.4, 4, w * 0.5, h * 0.44, 30);
    ballGrad.addColorStop(0, '#fff'); ballGrad.addColorStop(0.55, pal[3]); ballGrad.addColorStop(1, pal[2]);
    ctx.fillStyle = ballGrad;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.44, 26, 0, Math.PI * 2); ctx.fill();
  } else if (genreKey === 'platformer') {
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(w * 0.25, h * 0.26, 18, 0, Math.PI * 2); ctx.arc(w * 0.34, h * 0.25, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal[2];
    ctx.beginPath(); ctx.roundRect(w * 0.14, h * 0.68, w * 0.3, 16, 6); ctx.fill();
    ctx.beginPath(); ctx.roundRect(w * 0.52, h * 0.5, w * 0.34, 16, 6); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.roundRect(w * 0.4, h * 0.34, 24, 24, 6); ctx.fill();
    ctx.fillStyle = '#1e293b'; ctx.fillRect(w * 0.44, h * 0.39, 4, 5); ctx.fillRect(w * 0.48, h * 0.39, 4, 5);
  } else if (genreKey === 'simulation' || genreKey === 'strategy') {
    for (let i = 0; i < 6; i++) {
      const bw = Math.max(16, w * 0.09);
      const bh = h * (0.28 + rand() * 0.34);
      const bx = w * 0.12 + i * (w * 0.13);
      ctx.fillStyle = i % 2 === 0 ? pal[2] : pal[4];
      ctx.beginPath(); ctx.roundRect(bx, h - bh - 10, bw, bh, 4); ctx.fill();
      ctx.fillStyle = pal[3];
      ctx.fillRect(bx + 5, h - bh + 2, 5, 7);
      ctx.fillRect(bx + 5, h - bh + 15, 5, 7);
    }
  } else if (genreKey === 'survival' || genreKey === 'adventure') {
    ctx.fillStyle = pal[4];
    ctx.beginPath(); ctx.arc(w * 0.72, h * 0.3, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(9,13,22,0.75)';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.58); ctx.lineTo(w * 0.32, h * 0.45);
    ctx.lineTo(w * 0.62, h * 0.62); ctx.lineTo(w, h * 0.44); ctx.lineTo(w, h); ctx.fill();
    ctx.fillStyle = pal[3];
    ctx.beginPath(); ctx.arc(w * 0.34, h * 0.66, 13, 0, Math.PI * 2); ctx.fill();
  } else {
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = i % 2 === 0 ? pal[3] : pal[4]; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 16 + i * 14, i * 0.4, i * 0.4 + Math.PI * 1.4); ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 12, 0, Math.PI * 2); ctx.fill();
  }

  const gloss = ctx.createLinearGradient(0, 0, 0, h * 0.35);
  gloss.addColorStop(0, 'rgba(255,255,255,0.2)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, w, h * 0.35);
}

export function drawHeroIllustration(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Warm rim spotlight
  const halo = ctx.createRadialGradient(w * 0.56, h * 0.46, 18, w * 0.56, h * 0.46, w * 0.5);
  halo.addColorStop(0, 'rgba(255, 179, 109, 0.55)');
  halo.addColorStop(0.5, 'rgba(233, 95, 79, 0.25)');
  halo.addColorStop(1, 'rgba(53, 23, 20, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Warm peach bokeh ribbon behind character
  ctx.strokeStyle = 'rgba(255, 121, 92, 0.26)';
  ctx.lineWidth = 24; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(w * 0.08, h * 0.45); ctx.quadraticCurveTo(w * 0.48, h * 0.12, w * 0.92, h * 0.58); ctx.stroke();

  const drawFloatingCard = (cx, cy, cw, ch, rot, sceneFn) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(255, 121, 92, 0.6)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#351714';
    ctx.beginPath(); ctx.roundRect(-cw / 2 - 4, -ch / 2 - 4, cw + 8, ch + 8, 16); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 12); else ctx.rect(-cw / 2, -ch / 2, cw, ch);
    if (ctx.clip) ctx.clip();
    ctx.save(); ctx.translate(-cw / 2, -ch / 2); sceneFn(ctx, cw, ch); ctx.restore();

    ctx.strokeStyle = 'rgba(255, 240, 220, 0.72)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 12); ctx.stroke();
    ctx.restore();
  };

  // Floating Racing Card
  drawFloatingCard(w * 0.27, h * 0.34, 152, 96, -0.09, (c, cw, ch) => {
    drawV2Cover(c, cw, ch, { id: 'RAC-001', title: 'Apex Horizon', genre: 'Racing' });
  });
  // Floating Survival / Tactical Card
  drawFloatingCard(w * 0.17, h * 0.68, 138, 90, -0.05, (c, cw, ch) => {
    drawV2Cover(c, cw, ch, { id: 'SUR-003', title: 'Crimson Front', genre: 'Survival' });
  });
  // Floating Sky Islands Card
  drawFloatingCard(w * 0.84, h * 0.33, 134, 88, 0.08, (c, cw, ch) => {
    drawDailySkyIslandsCover(c, cw, ch);
  });

  // Floating Soccer Ball
  ctx.save();
  ctx.translate(w * 0.85, h * 0.68);
  const ballG = ctx.createRadialGradient(-9, -9, 3, 0, 0, 30);
  ballG.addColorStop(0, '#ffffff'); ballG.addColorStop(0.75, '#e2e8f0'); ballG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = ballG; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e293b';
  [[0, 0, 9], [-16, -13, 6], [17, -11, 6], [-13, 16, 6], [15, 15, 6]].forEach(([bx, by, br]) => {
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  // Center 3D-Styled Gamer Mascot (Warm dimensional shading, NO fake logo)
  const cx = w * 0.56;
  const cy = h * 0.55;

  // Shoulders & Coral-Cream Jacket
  const torsoG = ctx.createLinearGradient(cx - 80, cy + 25, cx + 80, cy + 160);
  torsoG.addColorStop(0, '#FFF6EB'); torsoG.addColorStop(1, '#DEC0AE');
  ctx.fillStyle = torsoG;
  ctx.beginPath(); ctx.roundRect(cx - 72, cy + 36, 144, 130, 42); ctx.fill();

  const sleeveG = ctx.createLinearGradient(cx - 95, cy + 40, cx - 45, cy + 140);
  sleeveG.addColorStop(0, '#FF795C'); sleeveG.addColorStop(1, '#9E2B22');
  ctx.fillStyle = sleeveG;
  ctx.beginPath(); ctx.roundRect(cx - 94, cy + 48, 42, 94, 21); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 52, cy + 48, 42, 94, 21); ctx.fill();

  // Vortex Crest ('V')
  ctx.fillStyle = '#E95F4F';
  ctx.beginPath();
  ctx.moveTo(cx + 22, cy + 72); ctx.lineTo(cx + 32, cy + 72); ctx.lineTo(cx + 36, cy + 88);
  ctx.lineTo(cx + 40, cy + 72); ctx.lineTo(cx + 50, cy + 72); ctx.lineTo(cx + 38, cy + 100); ctx.lineTo(cx + 34, cy + 100);
  ctx.closePath(); ctx.fill();

  // Neck shadow
  ctx.fillStyle = '#cf855f';
  ctx.beginPath(); ctx.roundRect(cx - 17, cy + 16, 34, 30, 12); ctx.fill();

  // Headphone headband
  ctx.strokeStyle = '#351714'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(cx, cy - 36, 61, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
  ctx.strokeStyle = '#FF795C'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy - 36, 62, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();

  // Face oval with Pixar-like peach cheek warmth
  const faceG = ctx.createRadialGradient(cx - 10, cy - 42, 8, cx, cy - 28, 58);
  faceG.addColorStop(0, '#ffe8d4'); faceG.addColorStop(0.75, '#f5ba93'); faceG.addColorStop(1, '#d3835c');
  ctx.fillStyle = faceG;
  ctx.beginPath(); ctx.ellipse(cx, cy - 30, 50, 53, 0, 0, Math.PI * 2); ctx.fill();

  // Subtle rosy cheeks
  ctx.fillStyle = 'rgba(233, 95, 79, 0.22)';
  ctx.beginPath(); ctx.ellipse(cx - 28, cy - 18, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 28, cy - 18, 9, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Expressive Eyes with rich brown iris + rim shadow
  [-17, 17].forEach((ox) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cx + ox, cy - 34, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b2814';
    ctx.beginPath(); ctx.arc(cx + ox + 1, cy - 33, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c0a09';
    ctx.beginPath(); ctx.arc(cx + ox + 1, cy - 33, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx + ox - 2, cy - 36.5, 2.4, 0, Math.PI * 2); ctx.fill();
  });

  // Expressive eyebrows + bright grin
  ctx.strokeStyle = '#4a2117'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 26, cy - 50); ctx.quadraticCurveTo(cx - 17, cy - 56, cx - 8, cy - 50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 8, cy - 50); ctx.quadraticCurveTo(cx + 17, cy - 56, cx + 26, cy - 50); ctx.stroke();

  ctx.fillStyle = '#991b1b';
  ctx.beginPath(); ctx.arc(cx, cy - 12, 17, 0.12, Math.PI - 0.12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(cx - 12, cy - 11, 24, 6, 2); ctx.fill();

  // Dimensional Spiky Brown Hair + Warm Rim Highlight
  const hairG = ctx.createLinearGradient(cx - 50, cy - 125, cx + 50, cy - 45);
  hairG.addColorStop(0, '#a0582c'); hairG.addColorStop(0.55, '#5b2814'); hairG.addColorStop(1, '#351714');
  ctx.fillStyle = hairG;
  ctx.beginPath();
  ctx.moveTo(cx - 53, cy - 42);
  ctx.quadraticCurveTo(cx - 63, cy - 82, cx - 34, cy - 95);
  ctx.lineTo(cx - 28, cy - 117); ctx.lineTo(cx - 7, cy - 101);
  ctx.lineTo(cx + 10, cy - 126); ctx.lineTo(cx + 26, cy - 100);
  ctx.lineTo(cx + 50, cy - 112); ctx.quadraticCurveTo(cx + 62, cy - 72, cx + 51, cy - 42);
  ctx.quadraticCurveTo(cx + 22, cy - 69, cx, cy - 64);
  ctx.quadraticCurveTo(cx - 26, cy - 67, cx - 53, cy - 42);
  ctx.fill();

  // Earcups
  [-54, 54].forEach((ox, idx) => {
    ctx.fillStyle = '#24100F';
    ctx.beginPath(); ctx.ellipse(cx + ox, cy - 30, 14, 24, idx === 0 ? -0.08 : 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FF795C'; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.ellipse(cx + ox + (idx === 0 ? -2 : 2), cy - 30, 10, 18, 0, 0, Math.PI * 2); ctx.stroke();
  });

  // Foreground Wireless Gamepad Controller
  const padG = ctx.createLinearGradient(cx - 62, cy + 78, cx + 62, cy + 128);
  padG.addColorStop(0, '#351714'); padG.addColorStop(0.5, '#190908'); padG.addColorStop(1, '#54251F');
  ctx.fillStyle = padG;
  ctx.beginPath(); ctx.roundRect(cx - 56, cy + 78, 112, 46, 21); ctx.fill();
  ctx.strokeStyle = '#FF795C'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#f5ba93';
  ctx.beginPath(); ctx.arc(cx - 52, cy + 101, 15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 52, cy + 101, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#E95F4F';
  ctx.beginPath(); ctx.arc(cx - 25, cy + 101, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFC94A'; ctx.beginPath(); ctx.arc(cx + 27, cy + 95, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#32C46A'; ctx.beginPath(); ctx.arc(cx + 35, cy + 102, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + 19, cy + 102, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FF795C'; ctx.beginPath(); ctx.arc(cx + 27, cy + 109, 4.2, 0, Math.PI * 2); ctx.fill();
}
