import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadCachedGLTF, splitGeometryByBuckets } from './racing-assets.js';

const _skyTexCache = new Map();
let _asphaltMaps = null;
let _indAsphaltMaps = null;
let _containerTex = null;
let _barrierTex = null;
let _kerbTex = null;
let _sunGlowTex = null;

/**
 * Generates crisp dark slate-charcoal motorsport tarmac (albedo, subtle micro-normal & lane tyre-wear roughness)
 * with anisotropic filtering — eliminating stretched brown gravel noise on low bumper & chase cameras.
 */
function getMotorsportAsphaltMaps() {
  if (_asphaltMaps) return _asphaltMaps;
  const size = 512;

  const diffCv = document.createElement('canvas');
  diffCv.width = size; diffCv.height = size;
  const dCtx = diffCv.getContext('2d');

  const roughCv = document.createElement('canvas');
  roughCv.width = size; roughCv.height = size;
  const rCtx = roughCv.getContext('2d');

  const normCv = document.createElement('canvas');
  normCv.width = size; normCv.height = size;
  const nCtx = normCv.getContext('2d');

  const height = new Float32Array(size * size);
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  if (dCtx && rCtx && nCtx) {
    // Rich dark slate-charcoal asphalt base
    dCtx.fillStyle = '#20252e';
    dCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#bcbcbc';
    rCtx.fillRect(0, 0, size, size);

    // Subtle dual rubber tyre-wear grooves inside each of the 4 highway lanes
    const trackCenters = [0.125, 0.375, 0.625, 0.875];
    for (const lc of trackCenters) {
      for (const wOff of [-0.045, 0.045]) {
        const cx = (lc + wOff) * size;
        const gD = dCtx.createLinearGradient(cx - 16, 0, cx + 16, 0);
        gD.addColorStop(0, 'rgba(16,19,24,0)');
        gD.addColorStop(0.5, 'rgba(13,16,21,0.42)');
        gD.addColorStop(1, 'rgba(16,19,24,0)');
        dCtx.fillStyle = gD;
        dCtx.fillRect(cx - 16, 0, 32, size);

        const gR = rCtx.createLinearGradient(cx - 16, 0, cx + 16, 0);
        gR.addColorStop(0, 'rgba(120,120,120,0)');
        gR.addColorStop(0.5, 'rgba(72,72,72,0.75)');
        gR.addColorStop(1, 'rgba(120,120,120,0)');
        rCtx.fillStyle = gR;
        rCtx.fillRect(cx - 16, 0, 32, size);
      }
    }

    // Subtle fine tarmac aggregate grain + tar expansion seams
    for (let y = 0; y < size; y += 2) {
      const seam = y === 256 || y === 258;
      for (let x = 0; x < size; x += 2) {
        const n = hash(x, y);
        height[y * size + x] = seam ? 0.15 : n * 0.55;
        height[y * size + x + 1] = height[y * size + x];
        if (seam) {
          dCtx.fillStyle = 'rgba(10,12,16,0.65)';
          dCtx.fillRect(x, y, 2, 2);
        } else if (n > 0.78) {
          dCtx.fillStyle = 'rgba(255,255,255,0.035)';
          dCtx.fillRect(x, y, 2, 2);
        } else if (n < 0.22) {
          dCtx.fillStyle = 'rgba(0,0,0,0.09)';
          dCtx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Fine Sobel normal map
    const imgData = nCtx.createImageData(size, size);
    const data = imgData.data;
    const strength = 1.15;
    const sample = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
        const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
        const len = Math.hypot(dx, dy, 1);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(imgData, 0, 0);
  }

  const mkTex = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };

  _asphaltMaps = {
    map: mkTex(diffCv, true),
    roughnessMap: mkTex(roughCv, false),
    normalMap: mkTex(normCv, false)
  };
  return _asphaltMaps;
}

/**
 * Weathered oil-stained concrete & dockyard tarmac for Act III (Dharavi Industrial Docks).
 */
function getIndustrialAsphaltMaps() {
  if (_indAsphaltMaps) return _indAsphaltMaps;
  const size = 512;
  const diffCv = document.createElement('canvas');
  diffCv.width = size; diffCv.height = size;
  const dCtx = diffCv.getContext('2d');
  const roughCv = document.createElement('canvas');
  roughCv.width = size; roughCv.height = size;
  const rCtx = roughCv.getContext('2d');

  if (dCtx && rCtx) {
    dCtx.fillStyle = '#2d2b28';
    dCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(205,205,205)';
    rCtx.fillRect(0, 0, size, size);

    // Subtle concrete expansion seams
    dCtx.strokeStyle = 'rgba(12,12,14,0.45)';
    dCtx.lineWidth = 3;
    for (let y = 0; y < size; y += 128) {
      dCtx.beginPath(); dCtx.moveTo(0, y); dCtx.lineTo(size, y); dCtx.stroke();
    }

    // Aggregate grit
    let seed = 4219;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const g = Math.floor(32 + rnd() * 26);
      dCtx.fillStyle = `rgb(${g + 2},${g},${g - 2})`;
      dCtx.fillRect(x, y, 2, 2);
    }

    // Dark oil-stain puddles (lower roughness = glossy oil patch)
    for (let p = 0; p < 14; p++) {
      const ox = rnd() * size;
      const oy = rnd() * size;
      const rad = 18 + rnd() * 34;
      const grd = dCtx.createRadialGradient(ox, oy, 2, ox, oy, rad);
      grd.addColorStop(0, 'rgba(10,12,16,0.72)');
      grd.addColorStop(1, 'rgba(10,12,16,0)');
      dCtx.fillStyle = grd;
      dCtx.beginPath(); dCtx.arc(ox, oy, rad, 0, Math.PI * 2); dCtx.fill();

      const rGrd = rCtx.createRadialGradient(ox, oy, 2, ox, oy, rad);
      rGrd.addColorStop(0, 'rgb(45,45,45)');
      rGrd.addColorStop(1, 'rgb(205,205,205)');
      rCtx.fillStyle = rGrd;
      rCtx.beginPath(); rCtx.arc(ox, oy, rad, 0, Math.PI * 2); rCtx.fill();
    }

    // Industrial yellow/black dock edge hazard stripe
    dCtx.fillStyle = '#ca8a04';
    dCtx.fillRect(0, 0, 14, size);
    dCtx.fillRect(size - 14, 0, 14, size);
    dCtx.fillStyle = '#18181b';
    for (let y = 0; y < size; y += 32) {
      dCtx.fillRect(0, y, 14, 16);
      dCtx.fillRect(size - 14, y, 14, 16);
    }
  }

  const mk = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  _indAsphaltMaps = {
    map: mk(diffCv, true),
    roughnessMap: mk(roughCv, false),
    normalMap: getMotorsportAsphaltMaps().normalMap
  };
  return _indAsphaltMaps;
}

function getCorrugatedContainerTexture() {
  if (_containerTex) return _containerTex;
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? '#a1a1aa' : '#e4e4e7';
      ctx.fillRect(x, 6, 4, 116);
    }
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 122);
    // White stencil markings
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(18, 22, 48, 10);
    ctx.fillRect(18, 38, 32, 6);
  }
  _containerTex = new THREE.CanvasTexture(cv);
  _containerTex.colorSpace = THREE.SRGBColorSpace;
  return _containerTex;
}

/**
 * 3 distinct architectural skyscraper glass/facade styles + 1 warm Art-Deco coastal apartment texture.
 */
function getSkyscraperWindowTextures(style = 0) {
  if (_skyTexCache.has(style)) return _skyTexCache.get(style);
  const cw = 256;
  const ch = 512;
  const cDiff = document.createElement('canvas');
  cDiff.width = cw; cDiff.height = ch;
  const dCtx = cDiff.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = cw; cEm.height = ch;
  const eCtx = cEm.getContext('2d');

  if (dCtx && eCtx) {
    const palettes = [
      { bg: '#162840', slab: '#334e68', winDark: '#1e3a5f', litA: '#7dd3fc', litB: '#fef3c7', emA: 'rgba(125,211,252,0.68)', emB: 'rgba(255,218,140,0.82)' },
      { bg: '#211c24', slab: '#473d47', winDark: '#2c2530', litA: '#fbbf24', litB: '#fdba74', emA: 'rgba(251,191,36,0.85)', emB: 'rgba(253,186,116,0.75)' },
      { bg: '#0f1722', slab: '#1e293b', winDark: '#172030', litA: '#38bdf8', litB: '#cbd5e1', emA: 'rgba(56,189,248,0.72)', emB: 'rgba(226,232,240,0.58)' },
      { bg: '#d8c3a5', slab: '#c2a683', winDark: '#4a3f35', litA: '#fde68a', litB: '#fed7aa', emA: 'rgba(253,224,130,0.85)', emB: 'rgba(254,215,170,0.65)' } // Art-Deco Heritage
    ];
    const pal = palettes[style % palettes.length];
    dCtx.fillStyle = pal.bg;
    dCtx.fillRect(0, 0, cw, ch);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, cw, ch);

    const cols = style === 3 ? 6 : 8;
    const rows = style === 3 ? 14 : 20;
    const padX = style === 3 ? 8 : 5;
    const padY = style === 3 ? 7 : 5;
    const cellW = cw / cols;
    const cellH = ch / rows;

    for (let r = 0; r < rows; r++) {
      dCtx.fillStyle = pal.slab;
      dCtx.fillRect(0, r * cellH, cw, style === 3 ? 7 : 4);
      for (let c = 0; c < cols; c++) {
        const hash = (((r * 73856093 + style * 997) ^ (c * 19349663) ^ ((r + 3) * (c + 5) * 83492791)) >>> 0) % 100;
        const darkFloor = style !== 3 && (r % 5 === 0);
        const lit = !darkFloor && hash > (style === 3 ? 48 : 44);
        const warm = hash > 74;
        const x = c * cellW + padX;
        const y = r * cellH + padY + 2;
        const w = cellW - padX * 2;
        const h = cellH - padY * 2;

        dCtx.fillStyle = lit ? (warm ? pal.litB : pal.litA) : pal.winDark;
        dCtx.fillRect(x, y, w, h);

        if (lit) {
          eCtx.fillStyle = warm ? pal.emB : pal.emA;
          eCtx.fillRect(x + 1, y + 1, w - 2, h - 2);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(cEm);
  emissiveMap.wrapS = THREE.RepeatWrapping; emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const pair = { map, emissiveMap };
  _skyTexCache.set(style, pair);
  return pair;
}

function getBillboardTexture(label = 'MARINE PROMENADE GP', sub = 'QUEEN\'S NECKLACE • MUMBAI BAY', accent = '#ff795c') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grd = ctx.createLinearGradient(0, 0, 512, 256);
    grd.addColorStop(0, '#0d1326');
    grd.addColorStop(0.55, '#1d1636');
    grd.addColorStop(1, '#2b1426');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = accent;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(28 + i * 24, 200);
      ctx.lineTo(42 + i * 24, 200);
      ctx.lineTo(62 + i * 24, 56);
      ctx.lineTo(48 + i * 24, 56);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#fff0dc';
    ctx.font = '900 32px "Inter",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 295, 118);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px "JetBrains Mono",monospace';
    ctx.fillText(sub, 295, 162);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getBarrierTexture() {
  if (_barrierTex) return _barrierTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect((i * 47) % 256, (i * 29) % 64, 4, 3);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 4, 128, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(128, 4, 128, 10);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(22, 26, 18, 6);
    ctx.fillRect(150, 26, 18, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(95, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  _barrierTex = tex;
  return tex;
}

function getKerbTexture() {
  if (_kerbTex) return _kerbTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 128, 32);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 32, 128, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 140);
  tex.colorSpace = THREE.SRGBColorSpace;
  _kerbTex = tex;
  return tex;
}

function getSunGlowTexture() {
  if (_sunGlowTex) return _sunGlowTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
    g.addColorStop(0, 'rgba(255,250,220,1)');
    g.addColorStop(0.16, 'rgba(255,212,130,0.85)');
    g.addColorStop(0.45, 'rgba(255,148,88,0.28)');
    g.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  _sunGlowTex = new THREE.CanvasTexture(c);
  _sunGlowTex.colorSpace = THREE.SRGBColorSpace;
  return _sunGlowTex;
}

/**
 * Upgrades CC0 skyscraper/building prototypes into distinct architectural styles with
 * clean non-indexed orthogonal window UVs, concrete trim, rooftop HVACs & glowing beacons.
 */
function upgradeCityBuildingPrototype(proto, style = 0) {
  const key = `city:${style}`;
  const cloneRoot = proto.clone(true);
  const isHeritage = style === 3;
  const { map: winMap, emissiveMap: winEmissive } = getSkyscraperWindowTextures(style);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: isHeritage ? 0xdcc5a6 : (style === 1 ? 0x6b6068 : 0x7c8b9e),
    roughness: 0.78,
    metalness: 0.14,
    envMapIntensity: 0.25
  });
  const glassFacadeMat = new THREE.MeshStandardMaterial({
    map: winMap,
    emissiveMap: winEmissive,
    emissive: new THREE.Color(style === 0 ? 0xcceeff : 0xffe0a8),
    emissiveIntensity: isHeritage ? 0.65 : 0.88,
    roughness: isHeritage ? 0.42 : 0.14,
    metalness: isHeritage ? 0.25 : 0.76,
    envMapIntensity: 1.05
  });

  cloneRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    obj.castShadow = false;
    obj.receiveShadow = true;

    const rawGeo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    const pos = rawGeo.getAttribute('position');
    const uv = rawGeo.getAttribute('uv');
    const triBuckets = [[], []];

    if (pos && uv) {
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      const ab = new THREE.Vector3();
      const ac = new THREE.Vector3();
      const fn = new THREE.Vector3();

      for (let vIdx = 0; vIdx < pos.count; vIdx += 3) {
        a.fromBufferAttribute(pos, vIdx);
        b.fromBufferAttribute(pos, vIdx + 1);
        c.fromBufferAttribute(pos, vIdx + 2);
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        fn.crossVectors(ab, ac).normalize();

        const minTriY = Math.min(a.y, b.y, c.y);
        const absNx = Math.abs(fn.x);
        const absNy = Math.abs(fn.y);
        const absNz = Math.abs(fn.z);

        const isWallGlass = absNy < 0.25 && minTriY > 0.22;
        const bucket = isWallGlass ? 1 : 0;

        for (let k = 0; k < 3; k++) {
          const idx = vIdx + k;
          const vx = pos.getX(idx);
          const vy = pos.getY(idx);
          const vz = pos.getZ(idx);
          const horiz = absNz > 0.8 ? vx : (absNx > 0.8 ? vz : (vx + vz) * 0.707);
          uv.setXY(idx, horiz * 1.75, vy * 1.55);
          triBuckets[bucket].push(idx);
        }
      }
      uv.needsUpdate = true;

      const nrmAttr = rawGeo.getAttribute('normal');
      const totalVerts = pos.count;
      const newPos = new Float32Array(totalVerts * 3);
      const newUv = new Float32Array(totalVerts * 2);
      const newNrm = nrmAttr ? new Float32Array(totalVerts * 3) : null;

      rawGeo.clearGroups();
      let writeCursor = 0;
      for (let bIdx = 0; bIdx < 2; bIdx++) {
        const list = triBuckets[bIdx];
        if (list.length === 0) continue;
        rawGeo.addGroup(writeCursor, list.length, bIdx);
        for (const srcIdx of list) {
          newPos[writeCursor * 3] = pos.getX(srcIdx);
          newPos[writeCursor * 3 + 1] = pos.getY(srcIdx);
          newPos[writeCursor * 3 + 2] = pos.getZ(srcIdx);
          newUv[writeCursor * 2] = uv.getX(srcIdx);
          newUv[writeCursor * 2 + 1] = uv.getY(srcIdx);
          if (newNrm && nrmAttr) {
            newNrm[writeCursor * 3] = nrmAttr.getX(srcIdx);
            newNrm[writeCursor * 3 + 1] = nrmAttr.getY(srcIdx);
            newNrm[writeCursor * 3 + 2] = nrmAttr.getZ(srcIdx);
          }
          writeCursor++;
        }
      }
      rawGeo.setAttribute('position', new THREE.BufferAttribute(newPos, 3));
      rawGeo.setAttribute('uv', new THREE.BufferAttribute(newUv, 2));
      if (newNrm) rawGeo.setAttribute('normal', new THREE.BufferAttribute(newNrm, 3));
    }

    obj.geometry = rawGeo;
    obj.material = [concreteMat, glassFacadeMat];
  });

  const box = new THREE.Box3().setFromObject(cloneRoot);
  const topY = box.max.y;
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.35 });
  const crownColor = style === 0 ? 0x38bdf8 : (style === 1 ? 0xfbbf24 : (style === 2 ? 0xf43f5e : 0xffb36d));
  const crownMat = new THREE.MeshBasicMaterial({ color: crownColor });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.34), hvacMat);
  hvac.position.set(0.08, topY + 0.06, 0.05);
  cloneRoot.add(hvac);

  if (!isHeritage) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.34, 6), hvacMat);
    spire.position.set(-0.18, topY + 0.17, -0.14);
    cloneRoot.add(spire);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), beaconMat);
    beacon.position.set(-0.18, topY + 0.35, -0.14);
    cloneRoot.add(beacon);

    const w = (box.max.x - box.min.x) * 0.85;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, w), crownMat);
    crown.position.set(0, topY - 0.02, 0);
    cloneRoot.add(crown);
  }
  cloneRoot.userData.__styleKey = key;
  return cloneRoot;
}

/**
 * Helper to merge an array of BufferGeometries safely after converting to non-indexed.
 */
function mergeParts(parts) {
  if (!parts.length) return null;
  const nonIdx = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const merged = mergeGeometries(nonIdx, false);
  for (const p of parts) p.dispose();
  for (const n of nonIdx) n.dispose();
  return merged;
}

/**
 * Varied Procedural Marine Drive & Nariman Point Architectural Buildings (merged for ~4 draw calls each, castShadow=false).
 * Styles: 0 = Art-Deco Heritage Block, 1 = Modern Glass Curtain-Wall Tower, 2 = Stepped Commercial + Neon Crown, 3 = Coastal Balcony Apartment
 */
function createArchitecturalBuilding(style = 0, seed = 1) {
  const g = new THREE.Group();
  const sMod = (seed % 5) * 0.12;

  const baseMats = [
    new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.78, metalness: 0.08 }), // 0: Art-Deco warm cream
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 }), // 1: Modern steel
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.25 }), // 2: Commercial slate
    new THREE.MeshStandardMaterial({ color: 0xd9a77c, roughness: 0.75, metalness: 0.06 })  // 3: Coral-ochre stucco
  ];
  const accentMats = [
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.62, metalness: 0.15 }), // Terracotta cornice
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.80 }), // Cyan curtain-wall mullion
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.45 }), // Warm amber trim
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72, metalness: 0.08 })  // Cream balcony trim
  ];

  const winTex = getSkyscraperWindowTextures(style % 3);
  const winMat = new THREE.MeshStandardMaterial({
    map: winTex.map,
    emissiveMap: winTex.emissiveMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: style === 1 ? 1.15 : 0.95,
    roughness: 0.18,
    metalness: 0.65
  });

  const bodyParts = [];
  const trimParts = [];
  const winParts = [];

  if (style === 0) {
    // Style 0: Mumbai Art-Deco Heritage Block (colonnade podium + stepped Ziggurat crown + corner balconies)
    const w = 16 + (seed % 4) * 2;
    const d = 14 + (seed % 3) * 2;
    const h = 24 + (seed % 4) * 4;
    const podium = new THREE.BoxGeometry(w + 1.4, 5.2, d + 1.4);
    podium.translate(0, 2.6, 0);
    bodyParts.push(podium);

    const main = new THREE.BoxGeometry(w, h - 5, d);
    main.translate(0, 5 + (h - 5) * 0.5, 0);
    winParts.push(main);

    const crown = new THREE.BoxGeometry(w * 0.68, 4.5, d * 0.68);
    crown.translate(0, h + 2.25, 0);
    bodyParts.push(crown);

    // Horizontal terracotta cornice bands + vertical Art-Deco fins
    for (const cy of [5.2, h * 0.52, h]) {
      const band = new THREE.BoxGeometry(w + 1.0, 0.7, d + 1.0);
      band.translate(0, cy, 0);
      trimParts.push(band);
    }
    for (const fx of [-w * 0.46, 0, w * 0.46]) {
      const fin = new THREE.BoxGeometry(0.9, h + 1.2, d + 0.6);
      fin.translate(fx, (h + 1.2) * 0.5, 0);
      bodyParts.push(fin);
    }
  } else if (style === 1) {
    // Style 1: Modern Glass Curtain-Wall Skyscraper with Mid-Tower Setback & Sloped Crown
    const w = 15 + (seed % 3) * 2.5;
    const h1 = 26 + (seed % 4) * 5;
    const h2 = 18 + (seed % 3) * 6;
    const lower = new THREE.BoxGeometry(w, h1, w);
    lower.translate(0, h1 * 0.5, 0);
    winParts.push(lower);

    const upper = new THREE.BoxGeometry(w * 0.76, h2, w * 0.76);
    upper.translate(0, h1 + h2 * 0.5, 0);
    winParts.push(upper);

    // Vertical metallic curtain-wall mullions
    for (let m = -2; m <= 2; m++) {
      const rib = new THREE.BoxGeometry(0.45, h1 + h2 * 0.85, w + 0.5);
      rib.translate(m * (w * 0.2), (h1 + h2 * 0.85) * 0.5, 0);
      bodyParts.push(rib);
    }
    const setbackTrim = new THREE.BoxGeometry(w * 0.84, 0.9, w * 0.84);
    setbackTrim.translate(0, h1, 0);
    trimParts.push(setbackTrim);

    const spire = new THREE.CylinderGeometry(0.15, 0.45, 11, 6);
    spire.translate(0, h1 + h2 + 5.5, 0);
    trimParts.push(spire);
  } else if (style === 2) {
    // Style 2: Stepped Commercial Tower with Exterior Core & Illuminated Rooftop Crown
    const w = 18 + (seed % 3) * 2;
    const d = 14 + (seed % 2) * 3;
    const h = 34 + (seed % 5) * 6;
    const tower = new THREE.BoxGeometry(w, h, d);
    tower.translate(0, h * 0.5, 0);
    winParts.push(tower);

    const core = new THREE.BoxGeometry(w * 0.34, h + 3, d + 1.2);
    core.translate(-w * 0.25, (h + 3) * 0.5, 0);
    bodyParts.push(core);

    const roofSign = new THREE.BoxGeometry(w * 0.78, 2.4, 0.8);
    roofSign.translate(0, h + 1.2, d * 0.45);
    trimParts.push(roofSign);
  } else {
    // Style 3: Waterfront Balcony Apartment Mid-Rise
    const w = 17 + (seed % 3) * 2;
    const d = 12;
    const h = 18 + (seed % 3) * 4;
    const blk = new THREE.BoxGeometry(w, h, d);
    blk.translate(0, h * 0.5, 0);
    winParts.push(blk);

    for (let fy = 4.5; fy < h; fy += 4.2) {
      const balc = new THREE.BoxGeometry(w + 1.2, 0.55, d + 1.4);
      balc.translate(0, fy, 0);
      trimParts.push(balc);
    }
    const penthouse = new THREE.BoxGeometry(w * 0.55, 3.2, d * 0.65);
    penthouse.translate(0, h + 1.6, 0);
    bodyParts.push(penthouse);
  }

  const mBody = mergeParts(bodyParts);
  const mTrim = mergeParts(trimParts);
  const mWin = mergeParts(winParts);
  if (mBody) {
    const mesh = new THREE.Mesh(mBody, baseMats[style % 4]);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  if (mTrim) {
    const mesh = new THREE.Mesh(mTrim, accentMats[style % 4]);
    mesh.castShadow = false;
    g.add(mesh);
  }
  if (mWin) {
    const mesh = new THREE.Mesh(mWin, winMat);
    mesh.castShadow = false;
    g.add(mesh);
  }
  g.scale.setScalar(1 + sMod * 0.25);
  return g;
}

/**
 * Integrated Marine Drive Waterfront Pier & Illuminated Observation Wheel Plaza.
 */
function createFerrisWheelPierPlaza() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, metalness: 0.12 });
  const pavilionMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65, metalness: 0.1 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xffb36d });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.4 });
  const hubStarMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  // 1. Waterfront Pier Deck, Pilings, Railings & Ticket Pavilions (merged into 3 meshes)
  const deckParts = [];
  const deck = new THREE.BoxGeometry(30, 1.4, 34);
  deck.translate(0, 0.2, 0);
  deckParts.push(deck);
  for (const px of [-12, 0, 12]) {
    for (const pz of [-13, 0, 13]) {
      const pile = new THREE.CylinderGeometry(0.6, 0.7, 8, 8);
      pile.translate(px, -3.5, pz);
      deckParts.push(pile);
    }
  }
  // A-frame lattice truss support legs (front & back pairs)
  for (const lz of [-3.2, 3.2]) {
    for (const lx of [-10, 10]) {
      const leg = new THREE.CylinderGeometry(0.55, 0.85, 38, 8);
      leg.rotateZ(lx > 0 ? 0.26 : -0.26);
      leg.translate(lx, 18.5, lz);
      deckParts.push(leg);
    }
    const cross = new THREE.BoxGeometry(16, 0.7, 0.7);
    cross.translate(0, 14, lz);
    deckParts.push(cross);
  }
  const deckMesh = new THREE.Mesh(mergeParts(deckParts), steelMat);
  deckMesh.castShadow = false;
  g.add(deckMesh);

  // Waterfront Ticket / Cafe Pavilions + Plaza Lamp Bollards
  const pavParts = [];
  for (const pz of [-12, 12]) {
    const kiosk = new THREE.BoxGeometry(7.5, 4.2, 5.2);
    kiosk.translate(7.5, 3.0, pz);
    pavParts.push(kiosk);
  }
  const pavMesh = new THREE.Mesh(mergeParts(pavParts), pavilionMat);
  pavMesh.castShadow = false;
  g.add(pavMesh);

  const bollardParts = [];
  for (let bz = -14; bz <= 14; bz += 7) {
    const b = new THREE.CylinderGeometry(0.28, 0.28, 1.3, 8);
    b.translate(13.5, 1.5, bz);
    bollardParts.push(b);
  }
  g.add(new THREE.Mesh(mergeParts(bollardParts), neonMat));

  // 2. Rotating Observation Wheel (merged rims + spokes + 24 golden bulbs + 12 gondolas)
  const wheel = new THREE.Group();
  wheel.position.y = 35;

  const rimSteelParts = [];
  for (const zOff of [-2.0, 2.0]) {
    const inner = new THREE.TorusGeometry(20.5, 0.45, 6, 28);
    inner.translate(0, 0, zOff);
    rimSteelParts.push(inner);
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.CylinderGeometry(0.22, 0.22, 51, 6);
      sp.rotateZ((i / 8) * Math.PI);
      sp.translate(0, 0, zOff);
      rimSteelParts.push(sp);
    }
  }
  wheel.add(new THREE.Mesh(mergeParts(rimSteelParts), steelMat));

  const neonParts = [];
  for (const zOff of [-2.0, 2.0]) {
    const outer = new THREE.TorusGeometry(25.8, 0.55, 8, 28);
    outer.translate(0, 0, zOff);
    neonParts.push(outer);
  }
  const hub = new THREE.CylinderGeometry(2.8, 2.8, 5.2, 16);
  hub.rotateX(Math.PI / 2);
  neonParts.push(hub);
  wheel.add(new THREE.Mesh(mergeParts(neonParts), neonMat));

  // Central golden hub star
  const starGeo = new THREE.OctahedronGeometry(2.2, 0);
  wheel.add(new THREE.Mesh(starGeo, hubStarMat));

  // 12 Glassed Gondola Passenger Cabins
  const cabParts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cab = new THREE.BoxGeometry(2.5, 2.8, 3.4);
    cab.translate(Math.cos(a) * 25.8, Math.sin(a) * 25.8, 0);
    cabParts.push(cab);
  }
  wheel.add(new THREE.Mesh(mergeParts(cabParts), cabinMat));

  g.add(wheel);
  g.userData.wheel = wheel;
  return g;
}

/**
 * Coastal Lighthouse Pier & Harbor Sailboat Landmark overlooking the Arabian Sea.
 */
function createCoastalLighthousePier() {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.1 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.15 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const jetty = new THREE.Mesh(new THREE.BoxGeometry(22, 1.8, 12), stoneMat);
  jetty.position.set(0, -0.4, 0);
  g.add(jetty);

  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0 - i * 0.25, 2.3 - i * 0.25, 6.5, 12),
      i % 2 === 0 ? whiteMat : redMat
    );
    seg.position.set(-4, 3.5 + i * 6.5, 0);
    g.add(seg);
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.6, 12), beaconMat);
  lantern.position.set(-4, 27.5, 0);
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.2, 12), redMat);
  cap.position.set(-4, 29.8, 0);
  g.add(cap);
  return g;
}

/**
 * Monumental 64m Cable-Stayed Diamond A-Frame Pylon + 16 Diagonal Stay Cables for Bandra-Worli Sea Link.
 */
function createCableStayedBridgePylon(spline, uPylon, hw) {
  const g = new THREE.Group();
  const s = spline.sampleAt(uPylon * spline.totalLength);
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.18 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.75 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  const concreteParts = [];
  const cableParts = [];
  const lightParts = [];

  for (const side of [-1, 1]) {
    const legLower = new THREE.BoxGeometry(2.4, 34, 3.2);
    legLower.translate(side * (hw + 2.4), -14, 0);
    concreteParts.push(legLower);

    const legUpper = new THREE.BoxGeometry(2.0, 62, 2.6);
    legUpper.rotateZ(side * 0.12);
    legUpper.translate(side * (hw * 0.65 + 1.2), 30, 0);
    concreteParts.push(legUpper);

    const strip = new THREE.BoxGeometry(0.4, 48, 0.4);
    strip.rotateZ(side * 0.12);
    strip.translate(side * (hw * 0.65 + 0.1), 32, 1.4);
    lightParts.push(strip);

    for (let c = 1; c <= 4; c++) {
      const span = c * 22;
      const topPos = new THREE.Vector3(side * (hw * 0.35), 58 - c * 4.5, 0);
      for (const dir of [-1, 1]) {
        const anchorPos = new THREE.Vector3(side * (hw + 0.8), 0.6, dir * span);
        const len = topPos.distanceTo(anchorPos);
        const cyl = new THREE.CylinderGeometry(0.09, 0.09, len, 5);
        const mid = topPos.clone().lerp(anchorPos, 0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          anchorPos.clone().sub(topPos).normalize()
        );
        const m4 = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
        cyl.applyMatrix4(m4);
        cableParts.push(cyl);
      }
    }
  }

  for (const cy of [18, 44]) {
    const beam = new THREE.BoxGeometry(hw * 1.8, 2.4, 2.6);
    beam.translate(0, cy, 0);
    concreteParts.push(beam);
  }
  const topCrown = new THREE.BoxGeometry(3.8, 7.5, 3.0);
  topCrown.translate(0, 61, 0);
  concreteParts.push(topCrown);

  const beacon = new THREE.SphereGeometry(0.85, 8, 8);
  beacon.translate(0, 66, 0);
  lightParts.push(beacon);

  const mConc = mergeParts(concreteParts);
  const mCab = mergeParts(cableParts);
  const mLit = mergeParts(lightParts);
  if (mConc) {
    const mesh = new THREE.Mesh(mConc, concreteMat);
    mesh.castShadow = false;
    g.add(mesh);
  }
  if (mCab) {
    const mesh = new THREE.Mesh(mCab, cableMat);
    mesh.castShadow = false;
    g.add(mesh);
  }
  if (mLit) g.add(new THREE.Mesh(mLit, beaconMat));

  g.position.copy(s.pos);
  g.lookAt(s.pos.clone().add(s.tangent));
  return g;
}

/**
 * Highway Toll Plaza Canopy spanning all 4 lanes at the Bandra-Worli Sea Link exit.
 */
function createTollPlazaCanopy(spline, uPos, hw) {
  const g = new THREE.Group();
  const s = spline.sampleAt(uPos * spline.totalLength);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4, roughness: 0.35 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 6, 1.4, 8.5), roofMat);
  roof.position.y = 6.8;
  g.add(roof);

  for (const px of [-hw - 1.5, -hw * 0.5, hw * 0.5, hw + 1.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.8, 2.8), steelMat);
    col.position.set(px, 3.4, 0);
    g.add(col);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.2), glowMat);
    sign.position.set(px, 6.2, 4.3);
    g.add(sign);
  }
  g.position.copy(s.pos);
  g.lookAt(s.pos.clone().add(s.tangent));
  return g;
}

let _indSharedMats = null;
function getIndustrialSharedMaterials() {
  if (_indSharedMats) return _indSharedMats;
  const tex = getCorrugatedContainerTexture();
  const containers = new Map();
  for (const hex of [0xb91c1c, 0x1d4ed8, 0xc2410c, 0x15803d, 0xa16207, 0x334155]) {
    containers.set(hex, new THREE.MeshStandardMaterial({ color: hex, map: tex, roughness: 0.72, metalness: 0.28 }));
  }
  _indSharedMats = {
    containers,
    craneRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52, metalness: 0.45 }),
    craneYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52, metalness: 0.45 }),
    craneDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 }),
    beaconOrange: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    wallA: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, metalness: 0.3 }),
    wallB: new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.78, metalness: 0.3 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.4 }),
    bay: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.2 }),
    lampAmber: new THREE.MeshBasicMaterial({ color: 0xfdba74 }),
    forkYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.3 }),
    forkBlack: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 })
  };
  return _indSharedMats;
}

/**
 * Stacked Corrugated Shipping Container Yard (merged geometry per color + shared materials, castShadow=false).
 */
function createShippingContainerStack(seed = 0) {
  const g = new THREE.Group();
  const palette = [0xb91c1c, 0x1d4ed8, 0xc2410c, 0x15803d, 0xa16207, 0x334155];
  const { containers } = getIndustrialSharedMaterials();
  const rows = 1 + (seed % 2);
  const cols = 2 + (seed % 2);
  const partsByColor = new Map();

  for (let c = 0; c < cols; c++) {
    const stackH = 1 + ((seed + c) % 3);
    for (let h = 0; h < stackH; h++) {
      for (let r = 0; r < rows; r++) {
        const colHex = palette[(seed + ((c + h) % 2) * 2) % palette.length];
        if (!partsByColor.has(colHex)) partsByColor.set(colHex, []);
        const box = new THREE.BoxGeometry(12.2, 2.9, 2.8);
        box.translate(c * 13.0 - (cols - 1) * 6.5, 1.45 + h * 2.95, -r * 3.4);
        partsByColor.get(colHex).push(box);
      }
    }
  }

  for (const [hex, parts] of partsByColor.entries()) {
    const mesh = new THREE.Mesh(mergeParts(parts), containers.get(hex));
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

/**
 * Harbor Cargo Gantry Crane / Tower Crane with Operator Cab & Moving Trolley.
 */
function createHarborCargoCrane(isGantry = true) {
  const g = new THREE.Group();
  const mats = getIndustrialSharedMaterials();
  const steelMat = isGantry ? mats.craneRed : mats.craneYellow;
  const darkMat = mats.craneDark;
  const beaconMat = mats.beaconOrange;

  const frameParts = [];
  if (isGantry) {
    for (const lx of [-10, 10]) {
      for (const lz of [-8, 8]) {
        const leg = new THREE.BoxGeometry(1.4, 34, 1.4);
        leg.translate(lx, 17, lz);
        frameParts.push(leg);
      }
    }
    const beam = new THREE.BoxGeometry(24, 2.2, 18);
    beam.translate(0, 34, 0);
    frameParts.push(beam);
    const boom = new THREE.BoxGeometry(46, 1.8, 3.6);
    boom.translate(-8, 36, 0);
    frameParts.push(boom);
  } else {
    const mast = new THREE.BoxGeometry(2.6, 44, 2.6);
    mast.translate(0, 22, 0);
    frameParts.push(mast);
    const jib = new THREE.BoxGeometry(36, 1.6, 2.0);
    jib.translate(-6, 44, 0);
    frameParts.push(jib);
    const counter = new THREE.BoxGeometry(6, 3.2, 3.2);
    counter.translate(10, 43, 0);
    frameParts.push(counter);
  }
  const fMesh = new THREE.Mesh(mergeParts(frameParts), steelMat);
  fMesh.castShadow = false;
  g.add(fMesh);

  // Moving trolley + suspended spreader
  const trolley = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.8), darkMat);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 12, 5), darkMat);
  wire.position.y = -6;
  const spreader = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.0, 2.6), beaconMat);
  spreader.position.y = -12;
  trolley.add(cab, wire, spreader);
  trolley.position.set(-10, isGantry ? 34 : 42, 0);
  g.add(trolley);
  g.userData.trolley = trolley;

  const warn = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), beaconMat);
  warn.position.set(isGantry ? -30 : -23, isGantry ? 37 : 45, 0);
  g.add(warn);
  return g;
}

/**
 * Corrugated Steel Industrial Warehouse + Raised Loading Platform + Roll-Up Bays.
 */
function createIndustrialWarehouse(seed = 0) {
  const g = new THREE.Group();
  const mats = getIndustrialSharedMaterials();
  const wallMat = seed % 2 === 0 ? mats.wallA : mats.wallB;

  const hall = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 32), wallMat);
  hall.position.set(0, 6.5, 0);
  g.add(hall);

  const dock = new THREE.BoxGeometry(4.5, 1.4, 32);
  dock.translate(-10.5, 0.7, 0);
  const roof = new THREE.BoxGeometry(20, 1.8, 33);
  roof.translate(0, 13.2, 0);
  g.add(new THREE.Mesh(mergeParts([dock, roof]), mats.roof));

  const bayParts = [];
  const lightParts = [];
  for (let z = -10; z <= 10; z += 10) {
    const door = new THREE.BoxGeometry(0.4, 4.4, 5.2);
    door.translate(-9.1, 3.6, z);
    bayParts.push(door);
    const lamp = new THREE.BoxGeometry(0.5, 0.35, 2.4);
    lamp.translate(-9.2, 6.4, z);
    lightParts.push(lamp);
  }
  g.add(new THREE.Mesh(mergeParts(bayParts), mats.bay));
  g.add(new THREE.Mesh(mergeParts(lightParts), mats.lampAmber));
  g.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  return g;
}

/**
 * Yellow Industrial Forklift Prop beside loading bays.
 */
function createForkliftProp() {
  const g = new THREE.Group();
  const mats = getIndustrialSharedMaterials();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.4), mats.forkYellow);
  body.position.y = 0.9;
  const mast = new THREE.BoxGeometry(0.25, 2.8, 1.1);
  mast.translate(-1.1, 1.6, 0);
  const forks = new THREE.BoxGeometry(1.4, 0.12, 0.9);
  forks.translate(-1.8, 0.35, 0);
  g.add(body, new THREE.Mesh(mergeParts([mast, forks]), mats.forkBlack));
  return g;
}

/**
 * Diagonal Freight Railway Track & Warning Crossing Gate across the Dockyard Road.
 */
function createRailwayCrossing(spline, uPos, hw) {
  const g = new THREE.Group();
  const s = spline.sampleAt(uPos * spline.totalLength);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.3 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const trackGroup = new THREE.Group();
  for (const rz of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 24, 0.14, 0.18), railMat);
    rail.position.set(0, 0.08, rz);
    trackGroup.add(rail);
  }
  const tieParts = [];
  for (let x = -hw - 10; x <= hw + 10; x += 1.4) {
    const tie = new THREE.BoxGeometry(0.35, 0.08, 2.2);
    tie.translate(x, 0.04, 0);
    tieParts.push(tie);
  }
  trackGroup.add(new THREE.Mesh(mergeParts(tieParts), tieMat));
  trackGroup.rotation.y = 0.22;
  g.add(trackGroup);

  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.2, 8), postMat);
    pole.position.set(side * (hw + 1.4), 2.1, -1.6);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), redMat);
    lamp.position.set(side * (hw + 1.4), 4.0, -1.6);
    g.add(pole, lamp);
  }
  g.position.copy(s.pos);
  g.lookAt(s.pos.clone().add(s.tangent));
  return g;
}

let _neonAsphaltMaps = null;
function getNeonAsphaltMaps() {
  if (_neonAsphaltMaps) return _neonAsphaltMaps;
  const size = 512;
  const diffCv = document.createElement('canvas');
  diffCv.width = size; diffCv.height = size;
  const dCtx = diffCv.getContext('2d');
  const roughCv = document.createElement('canvas');
  roughCv.width = size; roughCv.height = size;
  const rCtx = roughCv.getContext('2d');

  if (dCtx && rCtx) {
    dCtx.fillStyle = '#121622';
    dCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(88,88,88)';
    rCtx.fillRect(0, 0, size, size);

    for (const lx of [100, 165, 224, 288, 348, 412]) {
      const grd = dCtx.createLinearGradient(lx - 18, 0, lx + 18, 0);
      grd.addColorStop(0, 'rgba(6,8,14,0)');
      grd.addColorStop(0.5, 'rgba(6,8,14,0.45)');
      grd.addColorStop(1, 'rgba(6,8,14,0)');
      dCtx.fillStyle = grd;
      dCtx.fillRect(lx - 18, 0, 36, size);
    }

    dCtx.fillStyle = '#38bdf8';
    dCtx.fillRect(0, 0, 10, size);
    dCtx.fillStyle = '#e879f9';
    dCtx.fillRect(size - 10, 0, 10, size);
  }
  const mk = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  _neonAsphaltMaps = {
    map: mk(diffCv, true),
    roughnessMap: mk(roughCv, false),
    normalMap: getMotorsportAsphaltMaps().normalMap
  };
  return _neonAsphaltMaps;
}

let _bkcSharedMats = null;
function getBkcSharedMaterials() {
  if (_bkcSharedMats) return _bkcSharedMats;
  const w0 = getSkyscraperWindowTextures(0);
  const w1 = getSkyscraperWindowTextures(1);
  _bkcSharedMats = {
    frame: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 }),
    glassA: new THREE.MeshStandardMaterial({ map: w0.map, emissiveMap: w0.emissiveMap, emissive: new THREE.Color(0x7dd3fc), emissiveIntensity: 1.25, roughness: 0.12, metalness: 0.82 }),
    glassB: new THREE.MeshStandardMaterial({ map: w1.map, emissiveMap: w1.emissiveMap, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 1.15, roughness: 0.14, metalness: 0.80 }),
    neonCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    neonPink: new THREE.MeshBasicMaterial({ color: 0xe879f9 }),
    neonGold: new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  };
  return _bkcSharedMats;
}

/**
 * BKC Corporate Glass Curtain-Wall Skyscraper with Neon Light Fins & Helipad Crown (shared materials, castShadow=false).
 */
function createBkcCorporateTower(style = 0, seed = 0) {
  const g = new THREE.Group();
  const mats = getBkcSharedMaterials();
  const bodyParts = [];
  const winParts = [];
  const neonParts = [];

  const w = 18 + (seed % 3) * 3;
  const h = 44 + (seed % 5) * 11;
  const main = new THREE.BoxGeometry(w, h, w);
  main.translate(0, h * 0.5, 0);
  winParts.push(main);

  if (style === 0) {
    for (const sx of [-w * 0.48, w * 0.48]) {
      const fin = new THREE.BoxGeometry(0.8, h + 4, 1.2);
      fin.translate(sx, (h + 4) * 0.5, w * 0.48);
      neonParts.push(fin);
    }
    const crown = new THREE.BoxGeometry(w * 0.72, 5, w * 0.72);
    crown.translate(0, h + 2.5, 0);
    bodyParts.push(crown);
    const spire = new THREE.CylinderGeometry(0.2, 0.5, 14, 6);
    spire.translate(0, h + 11, 0);
    bodyParts.push(spire);
  } else if (style === 1) {
    const upper = new THREE.BoxGeometry(w * 0.72, h * 0.45, w * 0.72);
    upper.translate(0, h + h * 0.225, 0);
    winParts.push(upper);
    const ring = new THREE.BoxGeometry(w * 0.78, 1.4, w * 0.78);
    ring.translate(0, h + h * 0.44, 0);
    neonParts.push(ring);
  } else {
    const spine = new THREE.BoxGeometry(1.4, h + 2, w + 0.8);
    spine.translate(0, (h + 2) * 0.5, 0);
    bodyParts.push(spine);
    const strip = new THREE.BoxGeometry(0.7, h, 0.7);
    strip.translate(0, h * 0.5, w * 0.52);
    neonParts.push(strip);
  }

  const mBody = mergeParts(bodyParts);
  const mWin = mergeParts(winParts);
  const mNeon = mergeParts(neonParts);
  if (mBody) {
    const mesh = new THREE.Mesh(mBody, mats.frame);
    mesh.castShadow = false;
    g.add(mesh);
  }
  if (mWin) {
    const mesh = new THREE.Mesh(mWin, style % 2 === 0 ? mats.glassA : mats.glassB);
    mesh.castShadow = false;
    g.add(mesh);
  }
  if (mNeon) {
    const nMat = style === 0 ? mats.neonCyan : (style === 1 ? mats.neonPink : mats.neonGold);
    g.add(new THREE.Mesh(mNeon, nMat));
  }
  return g;
}

/**
 * Overhead Illuminated BKC Monorail / Skybridge Crossing.
 */
function createBkcMonorailCrossing(spline, uPos, hw) {
  const g = new THREE.Group();
  const s = spline.sampleAt(uPos * spline.totalLength);
  const mats = getBkcSharedMaterials();
  const beam = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 44, 2.2, 4.2), mats.frame);
  beam.position.y = 10.5;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 44, 0.35, 4.4), mats.neonCyan);
  strip.position.y = 9.5;
  g.add(beam, strip);
  for (const px of [-hw - 4, hw + 4]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, 11, 2.4), mats.frame);
    col.position.set(px, 5.5, 0);
    g.add(col);
  }
  g.position.copy(s.pos);
  g.lookAt(s.pos.clone().add(s.tangent));
  return g;
}

let _monsoonAsphaltMaps = null;
function getWetMonsoonAsphaltMaps() {
  if (_monsoonAsphaltMaps) return _monsoonAsphaltMaps;
  const size = 512;
  const diffCv = document.createElement('canvas');
  diffCv.width = size; diffCv.height = size;
  const dCtx = diffCv.getContext('2d');
  const roughCv = document.createElement('canvas');
  roughCv.width = size; roughCv.height = size;
  const rCtx = roughCv.getContext('2d');

  if (dCtx && rCtx) {
    dCtx.fillStyle = '#0e131d';
    dCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(75,75,75)';
    rCtx.fillRect(0, 0, size, size);

    let seed = 8821;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let p = 0; p < 18; p++) {
      const px = rnd() * size;
      const py = rnd() * size;
      const rad = 22 + rnd() * 44;
      const dGrd = dCtx.createRadialGradient(px, py, 2, px, py, rad);
      dGrd.addColorStop(0, 'rgba(6,10,18,0.82)');
      dGrd.addColorStop(1, 'rgba(6,10,18,0)');
      dCtx.fillStyle = dGrd;
      dCtx.beginPath(); dCtx.arc(px, py, rad, 0, Math.PI * 2); dCtx.fill();

      const rGrd = rCtx.createRadialGradient(px, py, 2, px, py, rad);
      rGrd.addColorStop(0, 'rgb(14,14,14)');
      rGrd.addColorStop(1, 'rgb(75,75,75)');
      rCtx.fillStyle = rGrd;
      rCtx.beginPath(); rCtx.arc(px, py, rad, 0, Math.PI * 2); rCtx.fill();
    }
  }
  const mk = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  _monsoonAsphaltMaps = {
    map: mk(diffCv, true),
    roughnessMap: mk(roughCv, false),
    normalMap: getMotorsportAsphaltMaps().normalMap
  };
  return _monsoonAsphaltMaps;
}

/**
 * Moored Storm Harbor Cargo Freighter with Hull, Bridge Tower & Deck Containers (castShadow=false).
 */
function createMonsoonCargoShip(seed = 0) {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.35 });
  const redHullMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.75, metalness: 0.25 });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.2 });
  const cabinLitMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(62, 7.5, 14), hullMat);
  hull.position.y = 2.8;
  const keel = new THREE.Mesh(new THREE.BoxGeometry(58, 2.2, 13.4), redHullMat);
  keel.position.y = -1.0;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(10, 11, 11), bridgeMat);
  bridge.position.set(20, 11.5, 0);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 8.5), cabinLitMat);
  win.position.set(14.9, 14.2, 0);
  g.add(hull, keel, bridge, win);

  const deckCargo = createShippingContainerStack(seed + 3);
  deckCargo.scale.set(1.1, 0.9, 1.0);
  deckCargo.position.set(-8, 6.5, 0);
  g.add(deckCargo);
  g.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  return g;
}

let _expresswayAsphaltCache = null;

function getExpresswayAsphaltMaps() {
  if (_expresswayAsphaltCache) return _expresswayAsphaltCache;
  const W = 512;
  const H = 512;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const c = colCanvas.getContext('2d');

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = W;
  rghCanvas.height = H;
  const rc = rghCanvas.getContext('2d');

  if (c && rc) {
    c.fillStyle = '#111520';
    c.fillRect(0, 0, W, H);
    rc.fillStyle = 'rgb(148,148,148)';
    rc.fillRect(0, 0, W, H);

    for (const lx of [0.16, 0.38, 0.62, 0.84]) {
      const gx = lx * W;
      const g = c.createLinearGradient(gx - 30, 0, gx + 30, 0);
      g.addColorStop(0, 'rgba(6,8,14,0)');
      g.addColorStop(0.5, 'rgba(6,8,14,0.34)');
      g.addColorStop(1, 'rgba(6,8,14,0)');
      c.fillStyle = g;
      c.fillRect(gx - 30, 0, 60, H);
    }

    let seed = 7919;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 9500; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const v = Math.floor(14 + rand() * 20);
      c.fillStyle = `rgb(${v},${v + 3},${v + 10})`;
      c.fillRect(x, y, 2, 2);
    }

    c.fillStyle = '#f59e0b';
    c.fillRect(10, 0, 10, H);
    c.fillRect(W - 20, 0, 10, H);

    c.fillStyle = '#f8fafc';
    for (let y = 14; y < H; y += 72) {
      c.fillRect(W * 0.27 - 3, y, 6, 36);
      c.fillRect(W * 0.73 - 3, y, 6, 36);
    }
    c.fillStyle = '#38bdf8';
    for (let y = 0; y < H; y += 64) {
      c.fillRect(W * 0.5 - 3, y + 6, 6, 34);
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 130);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 130);
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  _expresswayAsphaltCache = { map, roughnessMap };
  return _expresswayAsphaltCache;
}

export function createStageSplinePoints(stageIndex = 1, totalLength = 2400) {
  const numPts = 32;
  const pts = [];
  const seed = stageIndex * 1.37;
  const actIdx = Math.floor((Math.max(1, stageIndex) - 1) / 5);

  if (actIdx >= 5) {
    // Act VI: Mumbai Expressway & Grand Syndicate Finale - sweeping Ghat S-curves & +22m Twin-Viaduct Skyway
    let z = 0;
    const stepZ = totalLength / (numPts - 1);
    for (let i = 0; i < numPts; i++) {
      const t = i / (numPts - 1);
      const env = Math.sin(t * Math.PI);
      const x = env * (Math.sin(t * Math.PI * 2.4 + seed * 0.45) * 74 + Math.cos(t * Math.PI * 4.8) * 18);
      const skyway = Math.exp(-Math.pow((t - 0.41) / 0.13, 2)) * 22;
      const ghatDip = -Math.exp(-Math.pow((t - 0.72) / 0.08, 2)) * 3.0;
      pts.push(new THREE.Vector3(x, Math.max(-2.5, skyway + ghatDip), z));
      z -= stepZ;
    }
    return pts;
  }

  if (actIdx === 4) {
    // Act V: Monsoon Harbor Tempest - slick breakwater causeway, sweeping harbor curves & +14m canal bridge
    let z = 0;
    const stepZ = totalLength / (numPts - 1);
    for (let i = 0; i < numPts; i++) {
      const t = i / (numPts - 1);
      const env = Math.sin(t * Math.PI);
      const x = env * (Math.sin(t * Math.PI * 3.2 + seed * 0.55) * 60 + Math.cos(t * Math.PI * 5.6) * 14);
      const canalBridge = Math.exp(-Math.pow((t - 0.43) / 0.12, 2)) * 14;
      pts.push(new THREE.Vector3(x, Math.max(0, canalBridge), z));
      z -= stepZ;
    }
    return pts;
  }

  if (actIdx === 3) {
    // Act IV: BKC Neon Loop — Fast swept financial canyon + +16m elevated corporate flyover + tunnel descent
    let z = 0;
    const stepZ = totalLength / (numPts - 1);
    for (let i = 0; i < numPts; i++) {
      const t = i / (numPts - 1);
      const env = Math.sin(t * Math.PI);
      const x = env * (Math.sin(t * Math.PI * 2.8 + seed * 0.5) * 66 + Math.cos(t * Math.PI * 5.0) * 16);
      const flyover = Math.exp(-Math.pow((t - 0.33) / 0.12, 2)) * 16;
      pts.push(new THREE.Vector3(x, Math.max(0, flyover), z));
      z -= stepZ;
    }
    return pts;
  }

  if (actIdx === 2) {
    // Act III: Dharavi Industrial Docks — tight container chicanes, sharp bends, +12m overpass & dock underpass
    let z = 0;
    const stepZ = totalLength / (numPts - 1);
    for (let i = 0; i < numPts; i++) {
      const t = i / (numPts - 1);
      const env = Math.sin(t * Math.PI);
      const chicane = Math.sin(t * Math.PI * 5.2 + seed * 0.6) * 58 + Math.cos(t * Math.PI * 9.0) * 18;
      const overpass = Math.exp(-Math.pow((t - 0.41) / 0.11, 2)) * 12;
      const underpassDip = -Math.exp(-Math.pow((t - 0.73) / 0.08, 2)) * 3.5;
      pts.push(new THREE.Vector3(env * chicane, Math.max(-2.5, overpass + underpassDip), z));
      z -= stepZ;
    }
    return pts;
  }

  if (actIdx >= 5) {
    // Act VI: Mumbai Expressway & Grand Syndicate Finale — Sahyadri Basalt Terraces, Twin-Viaduct Skyway & Illuminated Skyline
    group.add(makeSideRibbon(-hw - 0.6, -hw - 7.5, -0.02, 0.08, 0x242c3d, 0.68));
    group.add(makeSideRibbon(hw + 0.6, hw + 7.5, -0.02, 0.08, 0x242c3d, 0.68));
    group.add(makeSideRibbon(-hw - 7.5, -hw - 160, 0.08, 11.5, 0x1e2436, 0.90));
    group.add(makeSideRibbon(hw + 7.5, hw + 180, 0.08, -14.0, 0x0d1324, 0.90));

    const winCanvas = document.createElement('canvas');
    winCanvas.width = 128;
    winCanvas.height = 256;
    const wc = winCanvas.getContext('2d');
    if (wc) {
      wc.fillStyle = '#0f172a';
      wc.fillRect(0, 0, 128, 256);
      for (let ry = 10; ry < 246; ry += 12) {
        for (let cx = 8; cx < 120; cx += 14) {
          const lit = ((ry * 7 + cx * 13) % 11) > 3;
          if (!lit) continue;
          wc.fillStyle = ((ry + cx) % 5 === 0) ? '#38bdf8' : '#fbbf24';
          wc.fillRect(cx, ry, 8, 6);
        }
      }
    }
    const winTex = new THREE.CanvasTexture(winCanvas);
    winTex.colorSpace = THREE.SRGBColorSpace;
    const towerMat = new THREE.MeshBasicMaterial({ map: winTex });
    const spireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const goldCrownMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    const horizonGroup = new THREE.Group();
    for (let b = 0; b < 14; b++) {
      const bw = 20 + (b % 4) * 8;
      const bh = 56 + ((b * 23) % 88);
      const bx = -280 + b * 44;
      const bz = -225 - (b % 4) * 20;
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), towerMat);
      m.position.set(bx, bh * 0.5 - 10, bz);
      horizonGroup.add(m);
    }
    group.add(horizonGroup);

    scene.add(group);
    const sceneryNodes = [];
    const readyPromise = populateExpresswayFinaleEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes });
    return { group, roadMat, ocean: null, barrierMat, horizonGroup, ferris: null, animCranes: [], stormBeacons: [], sceneryNodes, readyPromise };
  }

  if (actIdx === 4) {
    // Act V: Monsoon Harbor Tempest - Wet Breakwater Quay, Stormy Harbor Ocean, Dark Cloud Bank & Cargo Ships
    group.add(makeSideRibbon(-hw - 0.6, -hw - 6.5, -0.02, -0.04, 0x262e3d, 0.35));
    group.add(makeSideRibbon(-hw - 6.5, -hw - 7.5, 0.78, 0.78, 0x334155, 0.42));
    group.add(makeSideRibbon(hw + 0.6, hw + 10.5, -0.02, -0.04, 0x1e2532, 0.38));
    group.add(makeSideRibbon(hw + 10.5, hw + 180, -0.05, -0.9, 0x0b111c, 0.90));

    const oceanGeo = new THREE.PlaneGeometry(1600, 1200, 16, 20);
    const oceanPosAttr = oceanGeo.getAttribute('position');
    const oceanBaseZ = new Float32Array(oceanPosAttr.count);
    for (let i = 0; i < oceanPosAttr.count; i++) oceanBaseZ[i] = oceanPosAttr.getZ(i);
    const stormSeaMat = new THREE.MeshStandardMaterial({
      color: 0x0b293b,
      emissive: 0x05131f,
      emissiveIntensity: 0.4,
      roughness: 0.16,
      metalness: 0.55,
      envMapIntensity: 1.05
    });
    const ocean = new THREE.Mesh(oceanGeo, stormSeaMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(-460, -2.2, -350);
    ocean.userData = { oceanBaseZ, isStorm: true };
    group.add(ocean);

    const horizonGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.85 });
    for (let c = 0; c < 12; c++) {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(28 + (c % 3) * 10, 8, 6), cloudMat);
      cl.scale.set(2.2, 0.55, 1.0);
      cl.position.set(-240 + c * 44, 34 + (c % 2) * 8, -210 - (c % 3) * 18);
      horizonGroup.add(cl);
    }
    group.add(horizonGroup);

    const ship1 = createMonsoonCargoShip(1);
    const s1 = spline.sampleAt(spline.totalLength * 0.22);
    ship1.position.copy(s1.pos).addScaledVector(s1.right, -(hw + 42));
    ship1.position.y = -2.2;
    ship1.lookAt(s1.pos.x - s1.tangent.x * 30, -2.2, s1.pos.z - s1.tangent.z * 30);
    group.add(ship1);

    const ship2 = createMonsoonCargoShip(4);
    const s2 = spline.sampleAt(spline.totalLength * 0.62);
    ship2.position.copy(s2.pos).addScaledVector(s2.right, -(hw + 46));
    ship2.position.y = -2.2;
    ship2.lookAt(s2.pos.x - s2.tangent.x * 30, -2.2, s2.pos.z - s2.tangent.z * 30);
    group.add(ship2);

    scene.add(group);
    const sceneryNodes = [
      { d: spline.totalLength * 0.22, obj: ship1 },
      { d: spline.totalLength * 0.62, obj: ship2 }
    ];
    const animCranes = [];
    const stormBeacons = [];
    const readyPromise = populateMonsoonHarborEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes, animCranes, stormBeacons });
    return { group, roadMat, ocean, barrierMat, horizonGroup, ferris: null, animCranes, stormBeacons, sceneryNodes, readyPromise };
  }

  if (actIdx === 3) {
    // Act IV: BKC Neon Loop — Urban Financial District Canyon, Flyover & Midnight Skyline
    group.add(makeSideRibbon(-hw - 0.6, -hw - 12, -0.02, -0.04, 0x1e293b, 0.72));
    group.add(makeSideRibbon(hw + 0.6, hw + 12, -0.02, -0.04, 0x1e293b, 0.72));
    group.add(makeSideRibbon(-hw - 12, -hw - 180, -0.05, -0.8, 0x090d16, 0.92));
    group.add(makeSideRibbon(hw + 12, hw + 180, -0.05, -0.8, 0x090d16, 0.92));

    const horizonGroup = new THREE.Group();
    const skyGlowMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.9 });
    for (let h = 0; h < 14; h++) {
      const ht = 28 + ((h * 13) % 46);
      const tw = new THREE.Mesh(new THREE.BoxGeometry(14, ht, 14), skyGlowMat);
      tw.position.set(-220 + h * 34, ht * 0.5 - 2, -230 - (h % 3) * 18);
      horizonGroup.add(tw);
    }
    group.add(horizonGroup);

    const mono1 = createBkcMonorailCrossing(spline, 0.24, hw);
    const mono2 = createBkcMonorailCrossing(spline, 0.50, hw);
    group.add(mono1, mono2);
    scene.add(group);

    const sceneryNodes = [
      { d: spline.totalLength * 0.24, obj: mono1 },
      { d: spline.totalLength * 0.50, obj: mono2 }
    ];
    const readyPromise = populateBkcNeonEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes });
    return { group, roadMat, ocean: null, barrierMat, horizonGroup, ferris: null, sceneryNodes, readyPromise };
  }

  if (actIdx === 2) {
    // Act III: Dharavi Industrial Docks — Drainage Channels, Concrete Aprons, Railway Crossings & Industrial Horizon
    group.add(makeSideRibbon(-hw - 0.6, -hw - 2.6, -0.22, -0.22, 0x1e293b, 0.92)); // Left drainage channel
    group.add(makeSideRibbon(hw + 0.6, hw + 2.6, -0.22, -0.22, 0x1e293b, 0.92));   // Right drainage channel
    group.add(makeSideRibbon(-hw - 2.6, -hw - 160, -0.04, -0.8, 0x262422, 0.94));  // West container yard apron
    group.add(makeSideRibbon(hw + 2.6, hw + 160, -0.04, -0.8, 0x262422, 0.94));    // East warehouse apron

    const horizonGroup = new THREE.Group();
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x272422, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 10; i++) {
      const h = 24 + ((i * 13) % 32);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, h, 8), smokeMat);
      stack.position.set(-220 + i * 48, h * 0.5 - 2, -230 - (i % 3) * 20);
      horizonGroup.add(stack);
      const plume = new THREE.Mesh(new THREE.SphereGeometry(8 + (i % 3) * 4, 8, 8), new THREE.MeshBasicMaterial({ color: 0x78716c, transparent: true, opacity: 0.25 }));
      plume.position.set(-220 + i * 48, h + 6, -230 - (i % 3) * 20);
      horizonGroup.add(plume);
    }
    group.add(horizonGroup);

    const rail1 = createRailwayCrossing(spline, 0.24, hw);
    const rail2 = createRailwayCrossing(spline, 0.60, hw);
    group.add(rail1, rail2);
    scene.add(group);

    const sceneryNodes = [
      { d: spline.totalLength * 0.24, obj: rail1 },
      { d: spline.totalLength * 0.60, obj: rail2 }
    ];
    const animCranes = [];
    const readyPromise = populateIndustrialDocksEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes, animCranes });
    return { group, roadMat, ocean: null, barrierMat, horizonGroup, ferris: null, animCranes, sceneryNodes, readyPromise };
  }

  if (actIdx === 1) {
    // Act II: Bandra-Worli Cable Bridge — sustained +26m elevated over-water skyway + sweeping curves + toll chicane
    let z = 0;
    const stepZ = totalLength / (numPts - 1);
    for (let i = 0; i < numPts; i++) {
      const t = i / (numPts - 1);
      const env = Math.sin(t * Math.PI);
      const sweep = Math.sin(t * Math.PI * 1.5 + seed * 0.35) * 62 * env;
      const tollChicane = t > 0.80 ? Math.sin((t - 0.80) * Math.PI * 8) * 14 * (1 - t) * 4 : 0;
      const skywayRamp = THREE.MathUtils.smoothstep(t, 0.06, 0.22) * (1 - THREE.MathUtils.smoothstep(t, 0.78, 0.94));
      const y = skywayRamp * 26 + Math.sin(t * Math.PI * 2) * 1.8 * env;
      pts.push(new THREE.Vector3(sweep + tollChicane, Math.max(0, y), z));
      z -= stepZ;
    }
    return pts;
  }

  const ampX = 36 + (stageIndex % 5) * 16;
  const ampY = (stageIndex >= 6 && stageIndex <= 10) || stageIndex >= 26 ? 20 : 6 + (stageIndex % 4) * 2.5;
  const freq1 = 2.2 + (stageIndex % 3) * 0.55;
  const freq2 = 3.8 + (stageIndex % 4) * 0.45;

  let z = 0;
  const stepZ = totalLength / (numPts - 1);
  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    const env = Math.sin(t * Math.PI);
    const x = env * (Math.sin(t * Math.PI * freq1 + seed) * ampX + Math.cos(t * Math.PI * freq2 + seed * 0.5) * (ampX * 0.38));
    const bridgeBump = Math.exp(-Math.pow((t - 0.48) / 0.14, 2)) * ampY;
    const hill = env * (Math.sin(t * Math.PI * 3 + seed) * 2.4 + bridgeBump);
    pts.push(new THREE.Vector3(x, Math.max(0, hill), z));
    z -= stepZ;
  }
  return pts;
}

export class SplineTrack {
  constructor(points, { roadWidth = 14.5, segments = 320 } = {}) {
    this.curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.45);
    this.roadWidth = roadWidth;
    this.segments = segments;
    this.totalLength = this.curve.getLength();

    this.samples = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const pos = this.curve.getPointAt(u);
      const tangent = this.curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      this.samples.push({ pos, tangent, right, u });
    }
    for (let i = 0; i <= segments; i++) {
      const a = this.samples[Math.max(0, i - 1)].tangent;
      const b = this.samples[Math.min(segments, i + 1)].tangent;
      const crossY = a.z * b.x - a.x * b.z;
      this.samples[i].curvature = crossY * 25;
    }
  }

  sampleAt(dist, out = null) {
    const clamped = Math.max(0, Math.min(this.totalLength, dist));
    const exact = (clamped / this.totalLength) * this.segments;
    const i0 = Math.min(this.segments - 1, Math.floor(exact));
    const f = exact - i0;
    const s0 = this.samples[i0];
    const s1 = this.samples[i0 + 1];

    const curvature = s0.curvature * (1 - f) + s1.curvature * f;
    const progress = clamped / this.totalLength;
    if (out) {
      out.pos.lerpVectors(s0.pos, s1.pos, f);
      out.tangent.lerpVectors(s0.tangent, s1.tangent, f).normalize();
      out.right.lerpVectors(s0.right, s1.right, f).normalize();
      out.curvature = curvature;
      out.progress = progress;
      return out;
    }

    const pos = new THREE.Vector3().lerpVectors(s0.pos, s1.pos, f);
    const tangent = new THREE.Vector3().lerpVectors(s0.tangent, s1.tangent, f).normalize();
    const right = new THREE.Vector3().lerpVectors(s0.right, s1.right, f).normalize();
    return { pos, tangent, right, curvature, progress };
  }

  getMinimapPoints(steps = 54) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const p = this.samples[Math.round((i / steps) * this.segments)].pos;
      out.push({ x: p.x, z: p.z });
    }
    return out;
  }
}

export function buildSplineRoadMeshes(scene, spline, {
  isRain = false,
  bridgeStart = 0.42,
  bridgeEnd = 0.56,
  tunnelStart = 0.76,
  tunnelEnd = 0.84,
  districtLabel = 'MARINE PROMENADE GP',
  actIdx = 0
} = {}) {
  const group = new THREE.Group();
  const N = spline.segments;
  const hw = spline.roadWidth * 0.5;

  // 1. Dark Slate-Charcoal Motorsport Asphalt Ribbon
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= N; i++) {
    const s = spline.samples[i];
    const bank = THREE.MathUtils.clamp(-s.curvature * 0.14, -0.15, 0.15);
    const rightTilted = s.right.clone();
    rightTilted.y += bank;
    rightTilted.normalize();

    const pL = s.pos.clone().addScaledVector(rightTilted, -hw);
    const pR = s.pos.clone().addScaledVector(rightTilted, hw);
    const nrm = new THREE.Vector3().crossVectors(rightTilted, s.tangent).normalize();

    positions.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
    normals.push(nrm.x, nrm.y, nrm.z, nrm.x, nrm.y, nrm.z);
    const vCoord = (i / N) * (spline.totalLength / 6.8);
    uvs.push(0, vCoord, 1, vCoord);

    if (i < N) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);

  const asphalt = actIdx >= 5
    ? getExpresswayAsphaltMaps()
    : (actIdx === 4 ? getWetMonsoonAsphaltMaps() : (actIdx === 3 ? getNeonAsphaltMaps() : (actIdx === 2 ? getIndustrialAsphaltMaps() : getMotorsportAsphaltMaps())));
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    normalMap: asphalt.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: asphalt.roughnessMap,
    roughness: isRain ? 0.14 : 0.72,
    metalness: isRain ? 0.48 : 0.14,
    envMapIntensity: isRain ? 1.15 : 0.42
  });

  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 2. Crisp 4-Lane Highway Markings
  const stripPositions = [];
  const stripIndices = [];
  const laneOffsets = [-hw + 0.35, -hw * 0.5, 0, hw * 0.5, hw - 0.35];
  let vOff = 0;
  for (let lIdx = 0; lIdx < laneOffsets.length; lIdx++) {
    const ox = laneOffsets[lIdx];
    const isEdge = lIdx === 0 || lIdx === laneOffsets.length - 1;
    const isCenter = ox === 0;
    const sw = isEdge ? 0.20 : (isCenter ? 0.13 : 0.09);
    for (let i = 0; i < N; i++) {
      if (!isEdge && !isCenter && (i % 4 >= 2)) continue;
      if (isCenter && (i % 5 >= 3)) continue;
      const s0 = spline.samples[i];
      const s1 = spline.samples[i + 1];
      const c0L = s0.pos.clone().addScaledVector(s0.right, ox - sw);
      const c0R = s0.pos.clone().addScaledVector(s0.right, ox + sw);
      const c1L = s1.pos.clone().addScaledVector(s1.right, ox - sw);
      const c1R = s1.pos.clone().addScaledVector(s1.right, ox + sw);
      stripPositions.push(c0L.x, c0L.y + 0.032, c0L.z, c0R.x, c0R.y + 0.032, c0R.z, c1L.x, c1L.y + 0.032, c1L.z, c1R.x, c1R.y + 0.032, c1R.z);
      stripIndices.push(vOff, vOff + 1, vOff + 2, vOff + 1, vOff + 3, vOff + 2);
      vOff += 4;
    }
  }
  const laneGeo = new THREE.BufferGeometry();
  laneGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripPositions, 3));
  laneGeo.setIndex(stripIndices);
  group.add(new THREE.Mesh(laneGeo, new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.85 })));

  // 3. Red & White Apex Rumble Kerbs along bends
  const kerbPos = [];
  const kerbUvs = [];
  const kerbIdx = [];
  let kOff = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      if (Math.abs(spline.samples[i].curvature) < 0.20) continue;
      const s0 = spline.samples[i];
      const s1 = spline.samples[i + 1];
      const inner = side * (hw - 0.10);
      const outer = side * (hw + 0.58);
      const k0A = s0.pos.clone().addScaledVector(s0.right, inner);
      const k0B = s0.pos.clone().addScaledVector(s0.right, outer);
      const k1A = s1.pos.clone().addScaledVector(s1.right, inner);
      const k1B = s1.pos.clone().addScaledVector(s1.right, outer);
      kerbPos.push(k0A.x, k0A.y + 0.045, k0A.z, k0B.x, k0B.y + 0.075, k0B.z, k1A.x, k1A.y + 0.045, k1A.z, k1B.x, k1B.y + 0.075, k1B.z);
      kerbUvs.push(0, i / N, 1, i / N, 0, (i + 1) / N, 1, (i + 1) / N);
      if (side > 0) kerbIdx.push(kOff, kOff + 1, kOff + 2, kOff + 1, kOff + 3, kOff + 2);
      else kerbIdx.push(kOff + 1, kOff, kOff + 2, kOff + 3, kOff + 1, kOff + 2);
      kOff += 4;
    }
  }
  if (kerbPos.length > 0) {
    const kGeo = new THREE.BufferGeometry();
    kGeo.setAttribute('position', new THREE.Float32BufferAttribute(kerbPos, 3));
    kGeo.setAttribute('uv', new THREE.Float32BufferAttribute(kerbUvs, 2));
    kGeo.setIndex(kerbIdx);
    kGeo.computeVertexNormals();
    group.add(new THREE.Mesh(kGeo, new THREE.MeshStandardMaterial({ map: getKerbTexture(), roughness: 0.65, metalness: 0.08 })));
  }

  // 4. Stepped Concrete Jersey Barriers
  const barrierMat = new THREE.MeshStandardMaterial({ map: getBarrierTexture(), roughness: 0.8, metalness: 0.12, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const rPos = [];
    const rUv = [];
    const rIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = spline.samples[i];
      const pBase = s.pos.clone().addScaledVector(s.right, side * (hw + 0.42));
      const pTop = s.pos.clone().addScaledVector(s.right, side * (hw + 0.62));
      rPos.push(pBase.x, pBase.y, pBase.z, pTop.x, pTop.y + 0.92, pTop.z);
      rUv.push(i / N, 0, i / N, 1);
      if (i < N) {
        const b = i * 2;
        if (side > 0) rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        else rIdx.push(b + 1, b, b + 2, b + 3, b + 1, b + 2);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
    rGeo.setIndex(rIdx);
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, barrierMat);
    rMesh.receiveShadow = true;
    group.add(rMesh);
  }

  // 5. Elevated Cable-Stayed Bridge Pylons & Harp Cables (Act I short viaduct span; Act II uses monumental 64m twin towers)
  if (actIdx !== 1) {
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.35 });
    const cableMat = new THREE.MeshBasicMaterial({ color: 0xffd29d });
    for (const uPylon of [bridgeStart + 0.05, bridgeEnd - 0.05]) {
      const s = spline.sampleAt(uPylon * spline.totalLength);
      for (const side of [-1, 1]) {
        const base = s.pos.clone().addScaledVector(s.right, side * (hw + 1.4));
        const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 36, 1.8), pylonMat);
        tower.position.set(base.x, base.y + 12, base.z);
        tower.castShadow = false;
        group.add(tower);

        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 3.2, 1.3, 1.3), pylonMat);
        crossbar.position.set(s.pos.x, s.pos.y + 26, s.pos.z);
        crossbar.lookAt(crossbar.position.clone().add(s.tangent));
        group.add(crossbar);

        for (let c = 1; c <= 5; c++) {
          const span = c * 16;
          for (const dir of [-1, 1]) {
            const anchor = spline.sampleAt(uPylon * spline.totalLength + dir * span);
            const aPos = anchor.pos.clone().addScaledVector(anchor.right, side * (hw + 0.65));
            const topPos = new THREE.Vector3(base.x, base.y + 28 - c * 2.1, base.z);
            const cableLen = topPos.distanceTo(aPos);
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, cableLen, 5), cableMat);
            cable.position.copy(topPos).lerp(aPos, 0.5);
            cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aPos.clone().sub(topPos).normalize());
            group.add(cable);
          }
        }
      }
    }
  }

  // 6. Illuminated Tunnel Ribs & Shared Light Bars (cyan/magenta neon arches in Act IV)
  const tunnelArchGeo = new THREE.TorusGeometry(hw + 1.4, 0.62, 8, 20, Math.PI);
  const tunnelArchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.45 });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: actIdx === 3 ? 0x38bdf8 : 0xffb36d });
  const lampGeo = new THREE.BoxGeometry(2.8, 0.2, 1.1);
  const startIdx = Math.floor(tunnelStart * N);
  const endIdx = Math.floor(tunnelEnd * N);
  for (let i = startIdx; i <= endIdx; i += 2) {
    const s = spline.samples[i];
    const arch = new THREE.Mesh(tunnelArchGeo, tunnelArchMat);
    arch.position.copy(s.pos);
    arch.lookAt(s.pos.clone().add(s.tangent));
    group.add(arch);

    const lamp = new THREE.Mesh(lampGeo, lightStripMat);
    lamp.position.copy(s.pos).add(new THREE.Vector3(0, hw + 0.4, 0));
    lamp.lookAt(lamp.position.clone().add(s.tangent));
    group.add(lamp);
  }

  // 7. Marine Drive Coastal Seawall Walkway + Stone Parapet + Tetrapod Rock Embankment
  const makeSideRibbon = (innerOff, outerOff, yInner, yOuter, colorHex, rough = 0.88) => {
    const posArr = [];
    const idxArr = [];
    for (let i = 0; i <= N; i++) {
      const s = spline.samples[i];
      const p1 = s.pos.clone().addScaledVector(s.right, innerOff);
      const p2 = s.pos.clone().addScaledVector(s.right, outerOff);
      posArr.push(p1.x, p1.y + yInner, p1.z, p2.x, p2.y + yOuter, p2.z);
      if (i < N) {
        const b = i * 2;
        if (outerOff > innerOff) idxArr.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        else idxArr.push(b + 1, b, b + 2, b + 3, b + 1, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    geo.setIndex(idxArr);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colorHex, roughness: rough, metalness: 0.06 }));
    m.receiveShadow = true;
    return m;
  };

  if (actIdx >= 5) {
    // Act VI: Mumbai Expressway & Grand Syndicate Finale — Sahyadri Basalt Terraces, Twin-Viaduct Skyway & Illuminated Skyline
    group.add(makeSideRibbon(-hw - 0.6, -hw - 7.5, -0.02, 0.08, 0x242c3d, 0.68));
    group.add(makeSideRibbon(hw + 0.6, hw + 7.5, -0.02, 0.08, 0x242c3d, 0.68));
    group.add(makeSideRibbon(-hw - 7.5, -hw - 160, 0.08, 11.5, 0x1e2436, 0.90));
    group.add(makeSideRibbon(hw + 7.5, hw + 180, 0.08, -14.0, 0x0d1324, 0.90));

    const winCanvas = document.createElement('canvas');
    winCanvas.width = 128;
    winCanvas.height = 256;
    const wc = winCanvas.getContext('2d');
    if (wc) {
      wc.fillStyle = '#0f172a';
      wc.fillRect(0, 0, 128, 256);
      for (let ry = 10; ry < 246; ry += 12) {
        for (let cx = 8; cx < 120; cx += 14) {
          const lit = ((ry * 7 + cx * 13) % 11) > 3;
          if (!lit) continue;
          wc.fillStyle = ((ry + cx) % 5 === 0) ? '#38bdf8' : '#fbbf24';
          wc.fillRect(cx, ry, 8, 6);
        }
      }
    }
    const winTex = new THREE.CanvasTexture(winCanvas);
    winTex.colorSpace = THREE.SRGBColorSpace;
    const towerMat = new THREE.MeshBasicMaterial({ map: winTex });
    const spireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const goldCrownMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    const horizonGroup = new THREE.Group();
    for (let b = 0; b < 14; b++) {
      const bw = 20 + (b % 4) * 8;
      const bh = 56 + ((b * 23) % 88);
      const bx = -280 + b * 44;
      const bz = -225 - (b % 4) * 20;
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), towerMat);
      m.position.set(bx, bh * 0.5 - 10, bz);
      horizonGroup.add(m);
    }
    group.add(horizonGroup);

    scene.add(group);
    const sceneryNodes = [];
    const readyPromise = populateExpresswayFinaleEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes });
    return { group, roadMat, ocean: null, barrierMat, horizonGroup, ferris: null, animCranes: [], stormBeacons: [], sceneryNodes, readyPromise };
  }

  if (actIdx === 4) {
    // Act V: Monsoon Harbor Tempest - Wet Breakwater Quay, Stormy Harbor Ocean, Dark Cloud Bank & Cargo Ships
    group.add(makeSideRibbon(-hw - 0.6, -hw - 6.5, -0.02, -0.04, 0x262e3d, 0.35));
    group.add(makeSideRibbon(-hw - 6.5, -hw - 7.5, 0.78, 0.78, 0x334155, 0.42));
    group.add(makeSideRibbon(hw + 0.6, hw + 10.5, -0.02, -0.04, 0x1e2532, 0.38));
    group.add(makeSideRibbon(hw + 10.5, hw + 180, -0.05, -0.9, 0x0b111c, 0.90));

    const oceanGeo = new THREE.PlaneGeometry(1600, 1200, 16, 20);
    const oceanPosAttr = oceanGeo.getAttribute('position');
    const oceanBaseZ = new Float32Array(oceanPosAttr.count);
    for (let i = 0; i < oceanPosAttr.count; i++) oceanBaseZ[i] = oceanPosAttr.getZ(i);
    const stormSeaMat = new THREE.MeshStandardMaterial({
      color: 0x0b293b,
      emissive: 0x05131f,
      emissiveIntensity: 0.4,
      roughness: 0.16,
      metalness: 0.55,
      envMapIntensity: 1.05
    });
    const ocean = new THREE.Mesh(oceanGeo, stormSeaMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(-460, -2.2, -350);
    ocean.userData = { oceanBaseZ, isStorm: true };
    group.add(ocean);

    const horizonGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.85 });
    for (let c = 0; c < 12; c++) {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(28 + (c % 3) * 10, 8, 6), cloudMat);
      cl.scale.set(2.2, 0.55, 1.0);
      cl.position.set(-240 + c * 44, 34 + (c % 2) * 8, -210 - (c % 3) * 18);
      horizonGroup.add(cl);
    }
    group.add(horizonGroup);

    const ship1 = createMonsoonCargoShip(1);
    const s1 = spline.sampleAt(spline.totalLength * 0.22);
    ship1.position.copy(s1.pos).addScaledVector(s1.right, -(hw + 42));
    ship1.position.y = -2.2;
    ship1.lookAt(s1.pos.x - s1.tangent.x * 30, -2.2, s1.pos.z - s1.tangent.z * 30);
    group.add(ship1);

    const ship2 = createMonsoonCargoShip(4);
    const s2 = spline.sampleAt(spline.totalLength * 0.62);
    ship2.position.copy(s2.pos).addScaledVector(s2.right, -(hw + 46));
    ship2.position.y = -2.2;
    ship2.lookAt(s2.pos.x - s2.tangent.x * 30, -2.2, s2.pos.z - s2.tangent.z * 30);
    group.add(ship2);

    scene.add(group);
    const sceneryNodes = [
      { d: spline.totalLength * 0.22, obj: ship1 },
      { d: spline.totalLength * 0.62, obj: ship2 }
    ];
    const animCranes = [];
    const stormBeacons = [];
    const readyPromise = populateMonsoonHarborEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes, animCranes, stormBeacons });
    return { group, roadMat, ocean, barrierMat, horizonGroup, ferris: null, animCranes, stormBeacons, sceneryNodes, readyPromise };
  }

  if (actIdx === 3) {
    // Act IV: BKC Neon Loop — Urban Financial District Canyon, Flyover & Midnight Skyline
    group.add(makeSideRibbon(-hw - 0.6, -hw - 12, -0.02, -0.04, 0x1e293b, 0.72));
    group.add(makeSideRibbon(hw + 0.6, hw + 12, -0.02, -0.04, 0x1e293b, 0.72));
    group.add(makeSideRibbon(-hw - 12, -hw - 180, -0.05, -0.8, 0x090d16, 0.92));
    group.add(makeSideRibbon(hw + 12, hw + 180, -0.05, -0.8, 0x090d16, 0.92));

    const horizonGroup = new THREE.Group();
    const skyGlowMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.9 });
    for (let h = 0; h < 14; h++) {
      const ht = 28 + ((h * 13) % 46);
      const tw = new THREE.Mesh(new THREE.BoxGeometry(14, ht, 14), skyGlowMat);
      tw.position.set(-220 + h * 34, ht * 0.5 - 2, -230 - (h % 3) * 18);
      horizonGroup.add(tw);
    }
    group.add(horizonGroup);

    const mono1 = createBkcMonorailCrossing(spline, 0.24, hw);
    const mono2 = createBkcMonorailCrossing(spline, 0.50, hw);
    group.add(mono1, mono2);
    scene.add(group);

    const sceneryNodes = [
      { d: spline.totalLength * 0.24, obj: mono1 },
      { d: spline.totalLength * 0.50, obj: mono2 }
    ];
    const readyPromise = populateBkcNeonEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes });
    return { group, roadMat, ocean: null, barrierMat, horizonGroup, ferris: null, sceneryNodes, readyPromise };
  }

  if (actIdx === 2) {
    // Act III: Dharavi Industrial Docks — Drainage Channels, Concrete Aprons, Railway Crossings & Industrial Horizon
    group.add(makeSideRibbon(-hw - 0.6, -hw - 2.6, -0.22, -0.22, 0x1e293b, 0.92)); // Left drainage channel
    group.add(makeSideRibbon(hw + 0.6, hw + 2.6, -0.22, -0.22, 0x1e293b, 0.92));   // Right drainage channel
    group.add(makeSideRibbon(-hw - 2.6, -hw - 160, -0.04, -0.8, 0x262422, 0.94));  // West container yard apron
    group.add(makeSideRibbon(hw + 2.6, hw + 160, -0.04, -0.8, 0x262422, 0.94));    // East warehouse apron

    const horizonGroup = new THREE.Group();
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x272422, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 10; i++) {
      const h = 24 + ((i * 13) % 32);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, h, 8), smokeMat);
      stack.position.set(-220 + i * 48, h * 0.5 - 2, -230 - (i % 3) * 20);
      horizonGroup.add(stack);
      const plume = new THREE.Mesh(new THREE.SphereGeometry(8 + (i % 3) * 4, 8, 8), new THREE.MeshBasicMaterial({ color: 0x78716c, transparent: true, opacity: 0.25 }));
      plume.position.set(-220 + i * 48, h + 6, -230 - (i % 3) * 20);
      horizonGroup.add(plume);
    }
    group.add(horizonGroup);

    const rail1 = createRailwayCrossing(spline, 0.24, hw);
    const rail2 = createRailwayCrossing(spline, 0.60, hw);
    group.add(rail1, rail2);
    scene.add(group);

    const sceneryNodes = [
      { d: spline.totalLength * 0.24, obj: rail1 },
      { d: spline.totalLength * 0.60, obj: rail2 }
    ];
    const animCranes = [];
    const readyPromise = populateIndustrialDocksEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes, animCranes });
    return { group, roadMat, ocean: null, barrierMat, horizonGroup, ferris: null, animCranes, sceneryNodes, readyPromise };
  }

  if (actIdx === 1) {
    // Act II: Bandra-Worli Cable Bridge — Elevated Box-Girder Deck + Full-Width Open Arabian Sea
    group.add(makeSideRibbon(-hw - 0.8, hw + 0.8, -1.8, -1.8, 0x334155, 0.82));

    const oceanGeo = new THREE.PlaneGeometry(2400, 1200, 16, 20);
    const oceanPosAttr = oceanGeo.getAttribute('position');
    const oceanBaseZ = new Float32Array(oceanPosAttr.count);
    for (let i = 0; i < oceanPosAttr.count; i++) oceanBaseZ[i] = oceanPosAttr.getZ(i);

    const bayMat = new THREE.MeshStandardMaterial({
      color: 0x0f3b5c,
      emissive: 0x1e1b2e,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.52,
      envMapIntensity: 1.05
    });
    const ocean = new THREE.Mesh(oceanGeo, bayMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, -2.35, -350);
    ocean.userData = { oceanBaseZ };
    group.add(ocean);

    const horizonGroup = new THREE.Group();
    const sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: getSunGlowTexture(), color: 0xff9e5e, transparent: true, blending: THREE.AdditiveBlending, fog: false })
    );
    sunSprite.scale.set(130, 130, 1);
    sunSprite.position.set(-220, 26, -210);
    horizonGroup.add(sunSprite);

    const sunStreak = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 240),
      new THREE.MeshBasicMaterial({ map: getSunGlowTexture(), color: 0xfb923c, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    sunStreak.rotation.x = -Math.PI / 2;
    sunStreak.rotation.z = -0.78;
    sunStreak.position.set(-115, -2.1, -110);
    horizonGroup.add(sunStreak);

    const headlandMat = new THREE.MeshBasicMaterial({ color: 0x1a1625, transparent: true, opacity: 0.86 });
    for (const hx of [-235, 225]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(220, 14, 42), headlandMat);
      hl.position.set(hx, 1.5, -220);
      horizonGroup.add(hl);
      for (let h = 0; h < 8; h++) {
        const ht = 14 + ((h * 9) % 28);
        const tw = new THREE.Mesh(new THREE.BoxGeometry(10, ht, 10), headlandMat);
        tw.position.set(hx + (hx < 0 ? 55 - h * 16 : -55 + h * 16), ht * 0.5, -205 - (h % 2) * 18);
        horizonGroup.add(tw);
      }
    }
    const shipMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const [sx, sz] of [[-95, -120], [110, -145], [-150, -180]]) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 4.2, 6.5), shipMat);
      hull.position.set(sx, -0.5, sz);
      hull.rotation.y = 0.25;
      horizonGroup.add(hull);
    }
    group.add(horizonGroup);

    const pylon1 = createCableStayedBridgePylon(spline, 0.30, hw);
    const pylon2 = createCableStayedBridgePylon(spline, 0.62, hw);
    const toll = createTollPlazaCanopy(spline, 0.86, hw);
    group.add(pylon1, pylon2, toll);
    scene.add(group);

    const sceneryNodes = [
      { d: spline.totalLength * 0.30, obj: pylon1 },
      { d: spline.totalLength * 0.62, obj: pylon2 },
      { d: spline.totalLength * 0.86, obj: toll }
    ];
    const readyPromise = populateCableBridgeEnvironment(group, spline, { bridgeStart, bridgeEnd, districtLabel, sceneryNodes });
    return { group, roadMat, ocean, barrierMat, horizonGroup, ferris: null, sceneryNodes, readyPromise };
  }

  group.add(makeSideRibbon(-hw - 0.6, -hw - 7.8, -0.02, -0.04, 0x7c7166, 0.84));   // Marine Drive stone promenade
  group.add(makeSideRibbon(-hw - 7.8, -hw - 8.6, 0.82, 0.82, 0xb5a38d, 0.88));     // Art-Deco seawall parapet top
  group.add(makeSideRibbon(-hw - 8.6, -hw - 17, -0.1, -2.5, 0x4b4642, 0.94));      // Coastal tetrapod rock bank
  group.add(makeSideRibbon(hw + 0.6, hw + 12.5, -0.02, -0.04, 0x3b4252, 0.84));    // Urban pedestrian sidewalk
  group.add(makeSideRibbon(hw + 12.5, hw + 220, -0.05, -1.2, 0x161b26, 0.92));     // City block foundation

  // 8. Queen's Necklace Curved Coastal Promenade Lamps (InstancedMesh = 2 draw calls for 70 warm amber bay lamps!)
  const necklaceCount = 72;
  const nPoleGeo = new THREE.CylinderGeometry(0.14, 0.18, 5.2, 6);
  const nPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  const nLampGeo = new THREE.SphereGeometry(0.45, 8, 8);
  const nLampMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });
  const nPoles = new THREE.InstancedMesh(nPoleGeo, nPoleMat, necklaceCount);
  const nBulbs = new THREE.InstancedMesh(nLampGeo, nLampMat, necklaceCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < necklaceCount; i++) {
    const s = spline.sampleAt((i / necklaceCount) * spline.totalLength);
    const wp = s.pos.clone().addScaledVector(s.right, -(hw + 8.1));
    dummy.position.set(wp.x, wp.y + 2.6, wp.z);
    dummy.updateMatrix();
    nPoles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(wp.x, wp.y + 5.3, wp.z);
    dummy.updateMatrix();
    nBulbs.setMatrixAt(i, dummy.matrix);
  }
  group.add(nPoles, nBulbs);

  // 9. Animated Sunlit Arabian Sea Ocean + Sunset Sun Disc + Distant Coastal Headland Skyline
  const oceanGeo = new THREE.PlaneGeometry(1400, 1200, 16, 20);
  const oceanPosAttr = oceanGeo.getAttribute('position');
  const oceanBaseZ = new Float32Array(oceanPosAttr.count);
  for (let i = 0; i < oceanPosAttr.count; i++) oceanBaseZ[i] = oceanPosAttr.getZ(i);

  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x0b4c6e,
    emissive: 0x082f48,
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.45,
    envMapIntensity: 0.95
  });
  const ocean = new THREE.Mesh(oceanGeo, bayMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-420, -2.35, -350);
  ocean.userData = { oceanBaseZ };
  group.add(ocean);

  // Golden-Hour Low Solar Disc + Sunset Water Specular Path + Distant Headland Peninsula Silhouette
  const horizonGroup = new THREE.Group();
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getSunGlowTexture(), color: 0xffd599, transparent: true, blending: THREE.AdditiveBlending, fog: false })
  );
  sunSprite.scale.set(110, 110, 1);
  sunSprite.position.set(-220, 32, -210);
  horizonGroup.add(sunSprite);

  const sunStreak = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 210),
    new THREE.MeshBasicMaterial({ map: getSunGlowTexture(), color: 0xffb36d, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  sunStreak.rotation.x = -Math.PI / 2;
  sunStreak.rotation.z = -0.78;
  sunStreak.position.set(-115, -2.1, -110);
  horizonGroup.add(sunStreak);

  // Distant Malabar Hill / Back Bay headland + Layered Skyline Ridge across the water
  const headlandMat = new THREE.MeshBasicMaterial({ color: 0x1b2436, transparent: true, opacity: 0.85 });
  const headland = new THREE.Mesh(new THREE.BoxGeometry(280, 18, 44), headlandMat);
  headland.position.set(-225, 2, -225);
  headland.rotation.y = 0.42;
  horizonGroup.add(headland);
  for (let h = 0; h < 12; h++) {
    const ht = 16 + ((h * 11) % 34);
    const w = 9 + (h % 3) * 3;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, ht, w), headlandMat);
    tower.position.set(-155 - h * 15, ht * 0.5, -200 - (h % 3) * 16);
    horizonGroup.add(tower);
  }
  // Silhouetted Harbor Sailboats moored on the sunset bay
  const boatHullMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const sailMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  for (let b = 0; b < 4; b++) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.1, 1.8), boatHullMat);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.8, 3), sailMat);
    sail.position.y = 4.0;
    boat.add(hull, sail);
    boat.position.set(-80 - b * 36, -1.6, -90 - (b % 2) * 55);
    boat.rotation.y = 0.35 + b * 0.4;
    horizonGroup.add(boat);
  }
  group.add(horizonGroup);

  // Coastal Landmark 1: Integrated Marine Drive Waterfront Pier & Observation Wheel Plaza
  const ferris = createFerrisWheelPierPlaza();
  const ferrisSample = spline.sampleAt(spline.totalLength * 0.24);
  ferris.position.copy(ferrisSample.pos).addScaledVector(ferrisSample.right, -(hw + 21));
  ferris.position.y -= 1.0;
  ferris.rotation.y = 0.65;
  group.add(ferris);

  // Coastal Landmark 2: Harbor Lighthouse Pier further down the promenade
  const lighthouse = createCoastalLighthousePier();
  const lhSample = spline.sampleAt(spline.totalLength * 0.56);
  lighthouse.position.copy(lhSample.pos).addScaledVector(lhSample.right, -(hw + 19));
  lighthouse.position.y -= 1.0;
  lighthouse.rotation.y = 0.2;
  group.add(lighthouse);

  scene.add(group);

  const sceneryNodes = [];
  sceneryNodes.push({ d: spline.totalLength * 0.24, obj: ferris });
  sceneryNodes.push({ d: spline.totalLength * 0.56, obj: lighthouse });
  const readyPromise = populateMarinePromenadeEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes });

  return { group, roadMat, ocean, barrierMat, horizonGroup, ferris, sceneryNodes, readyPromise };
}

export function updateSplineOcean(roadEnv, animTime, playerWorldPos = null) {
  if (roadEnv?.ocean?.geometry && roadEnv.ocean.userData?.oceanBaseZ) {
    const pos = roadEnv.ocean.geometry.getAttribute('position');
    const baseZ = roadEnv.ocean.userData.oceanBaseZ;
    const amp = roadEnv.ocean.userData.isStorm ? 0.52 : 0.28;
    const spd = roadEnv.ocean.userData.isStorm ? 2.8 : 1.9;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, baseZ[i] + Math.sin(x * 0.03 + animTime * spd) * amp + Math.cos(y * 0.025 + animTime * 1.4) * (amp * 0.78));
    }
    pos.needsUpdate = true;
    if (playerWorldPos) {
      roadEnv.ocean.position.z = playerWorldPos.z - 160;
    }
  }
  if (roadEnv?.stormBeacons) {
    const pulse = (Math.sin(animTime * 6.5) > 0) ? 1.0 : 0.15;
    for (const b of roadEnv.stormBeacons) b.scale.setScalar(0.75 + pulse * 0.45);
  }
  if (roadEnv?.horizonGroup && playerWorldPos) {
    roadEnv.horizonGroup.position.set(playerWorldPos.x, 0, playerWorldPos.z);
  }
  if (roadEnv?.ferris?.userData?.wheel) {
    roadEnv.ferris.userData.wheel.rotation.z = animTime * 0.18;
  }
  if (roadEnv?.animCranes) {
    for (let i = 0; i < roadEnv.animCranes.length; i++) {
      const tr = roadEnv.animCranes[i].userData?.trolley;
      if (tr) tr.position.x = -10 + Math.sin(animTime * 0.55 + i) * 9;
    }
  }
}

async function populateMarinePromenadeEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes = [] }) {
  const [
    skyA, skyB, skyC, skyD, bldgA, bridgePier, lightCurved,
    palm, stand, billboard, bannerTower, lightPost, overhead, flagCheck
  ] = await Promise.all([
    loadCachedGLTF('city/skyscraper-a.glb'),
    loadCachedGLTF('city/skyscraper-b.glb'),
    loadCachedGLTF('city/skyscraper-c.glb'),
    loadCachedGLTF('city/skyscraper-d.glb'),
    loadCachedGLTF('city/building-a.glb'),
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('city/light-curved.glb'),
    loadCachedGLTF('nature/tree_palm.glb'),
    loadCachedGLTF('racing/grandStandCovered.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/bannerTowerGreen.glb'),
    loadCachedGLTF('racing/lightPostModern.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb')
  ]);

  // Build 3 visually distinct skyscraper styles + 1 warm Art-Deco coastal heritage style!
  const skyRaw = [skyA, skyB, skyC, skyD].filter(Boolean);
  const styledTowers = [];
  for (let i = 0; i < skyRaw.length; i++) {
    styledTowers.push(upgradeCityBuildingPrototype(skyRaw[i], i % 3));
  }
  const heritageBuilding = bldgA ? upgradeCityBuildingPrototype(bldgA, 3) : null;

  const hw = spline.roadWidth * 0.5;
  const gBannerTex = getBillboardTexture(districtLabel, 'QUEEN\'S NECKLACE • GOLDEN HOUR', '#ffb36d');
  const billTex1 = getBillboardTexture('MARINE PROMENADE', 'APEX RACING LEAGUE • STAGE 1', '#38bdf8');
  const billTex2 = getBillboardTexture('VORTEX NITRO GP', 'DRAFT • DRIFT • DOMINATE', '#f97316');

  // 1. Start & Finish Overhead Gantries with Illuminated Digital LED Screen + Checkered Flags + Banner Towers
  for (const distPos of [44, spline.totalLength - 18]) {
    const s = spline.sampleAt(distPos);
    if (overhead) {
      const g = overhead.clone(true);
      const box = new THREE.Box3().setFromObject(g);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      const pivot = new THREE.Group();
      pivot.add(g);
      const span = Math.max(0.5, box.max.x - box.min.x);
      const sx = (hw * 2 + 3.6) / span;
      pivot.scale.set(sx, 10.5, 8);

      const screen = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.82, 0.24), new THREE.MeshBasicMaterial({ map: gBannerTex }));
      screen.position.set(0, 0.52, 0.14);
      pivot.add(screen);
      const screenBack = screen.clone();
      screenBack.rotation.y = Math.PI;
      screenBack.position.z = -0.14;
      pivot.add(screenBack);

      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      group.add(pivot);
      sceneryNodes.push({ d: distPos, obj: pivot });
    }
    if (bannerTower) {
      const bt = bannerTower.clone(true);
      bt.scale.setScalar(7.5);
      bt.position.copy(s.pos).addScaledVector(s.right, -(hw + 2.4));
      bt.lookAt(s.pos.x, bt.position.y, s.pos.z);
      group.add(bt);
      sceneryNodes.push({ d: distPos, obj: bt });
    }
    if (flagCheck) {
      for (const side of [-1, 1]) {
        const f = flagCheck.clone(true);
        f.scale.setScalar(5.5);
        f.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.1));
        group.add(f);
        sceneryNodes.push({ d: distPos, obj: f });
      }
    }
  }

  // 2. Viaduct Sea Bridge Piers under elevated bridge deck
  if (bridgePier) {
    for (let u = bridgeStart; u <= bridgeEnd; u += 0.04) {
      const dist = u * spline.totalLength;
      const s = spline.sampleAt(dist);
      const pier = bridgePier.clone(true);
      pier.scale.set(24, 42, 24);
      pier.position.set(s.pos.x, s.pos.y - 21, s.pos.z);
      pier.lookAt(pier.position.clone().add(s.tangent));
      group.add(pier);
      sceneryNodes.push({ d: dist, obj: pier });
    }
  }

  // 3. Coastal Palms, Billboards, Art-Deco Seafront Mid-Rises & Varied Skyscrapers (zero boxy orange cube trees!)
  for (let d = 56; d < spline.totalLength - 40; d += 56) {
    const u = d / spline.totalLength;
    if (u >= tunnelStart && u <= tunnelEnd) continue;
    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;
    const stopGroup = new THREE.Group();

    const useCurved = Math.floor(d / 56) % 2 === 0 && lightCurved;
    for (const side of [-1, 1]) {
      if (useCurved) {
        const lc = lightCurved.clone(true);
        lc.scale.setScalar(11.5);
        lc.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.15));
        lc.lookAt(s.pos.x, lc.position.y, s.pos.z);
        lc.rotateY(Math.PI);
        stopGroup.add(lc);
      } else if (lightPost) {
        const lp = lightPost.clone(true);
        lp.scale.setScalar(5.5);
        lp.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.25));
        lp.lookAt(lp.position.clone().add(s.tangent));
        stopGroup.add(lp);
      }
    }

    if (!inBridge) {
      if (billboard && Math.floor(d / 56) % 4 === 1) {
        const bb = billboard.clone(true);
        const bbBox = new THREE.Box3().setFromObject(bb);
        const bbCtr = new THREE.Vector3();
        bbBox.getCenter(bbCtr);
        const signFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.04, 0.52),
          new THREE.MeshBasicMaterial({ map: (Math.floor(d / 56) % 8 === 1 ? billTex1 : billTex2), side: THREE.DoubleSide })
        );
        signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
        bb.add(signFace);
        bb.scale.setScalar(6.5);
        bb.position.copy(s.pos).addScaledVector(s.right, -(hw + 5.2));
        bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
        stopGroup.add(bb);
      }

      // Coastal Coconut Palms along Marine Drive seawall promenade
      if (palm) {
        const tr = palm.clone(true);
        tr.scale.setScalar(5.6 + (d % 3) * 0.55);
        tr.position.copy(s.pos).addScaledVector(s.right, -(hw + 3.4));
        tr.position.y -= 0.12;
        tr.rotation.y = d * 0.45;
        stopGroup.add(tr);
      }

      // Right Waterfront Row: Interleaved Procedural Art-Deco, Apartments & Heritage Buildings (castShadow=false)
      const stepIdx = Math.floor(d / 56);
      if (stepIdx % 4 === 0 || stepIdx % 4 === 2) {
        const procFront = createArchitecturalBuilding(stepIdx % 4 === 0 ? 0 : 3, stepIdx);
        procFront.position.copy(s.pos).addScaledVector(s.right, hw + 15.5);
        procFront.position.y -= 0.1;
        procFront.lookAt(s.pos.x, procFront.position.y, s.pos.z);
        stopGroup.add(procFront);
      } else if (heritageBuilding && stepIdx % 6 !== 5) {
        const b = heritageBuilding.clone(true);
        b.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        const scl = 13 + (d % 4);
        b.scale.set(scl * 0.98, scl * 1.05, scl * 0.98);
        b.position.copy(s.pos).addScaledVector(s.right, hw + 13.8);
        b.position.y -= 0.08;
        b.lookAt(s.pos.x, b.position.y, s.pos.z);
        stopGroup.add(b);
      } else if (stand) {
        const st = stand.clone(true);
        st.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        st.scale.setScalar(6.5);
        st.position.copy(s.pos).addScaledVector(s.right, hw + 11.5);
        st.position.y -= 0.05;
        st.lookAt(s.pos.x, st.position.y, s.pos.z);
        stopGroup.add(st);
      }

      if (palm && stepIdx % 2 === 1) {
        const trR = palm.clone(true);
        trR.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        trR.scale.setScalar(5.8);
        trR.position.copy(s.pos).addScaledVector(s.right, hw + 6.8);
        trR.position.y -= 0.12;
        trR.rotation.y = d * 0.8;
        stopGroup.add(trR);
      }

      // Right Second Row Skyline: Interleaved Procedural Curtain-Wall / Commercial Towers & CC0 Skyscrapers
      if (stepIdx % 2 === 0) {
        const useProcTower = (stepIdx % 4 === 0) || styledTowers.length === 0;
        const sky = useProcTower
          ? createArchitecturalBuilding((stepIdx / 2) % 2 === 0 ? 1 : 2, stepIdx + 3)
          : styledTowers[Math.floor(d / 112) % styledTowers.length].clone(true);
        sky.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        if (!useProcTower) {
          const scl = 15 + ((d * 5) % 9);
          sky.scale.set(scl * 0.85, scl * 1.25, scl * 0.85);
        }
        sky.position.copy(s.pos).addScaledVector(s.right, hw + 34 + (d % 10));
        sky.position.y -= 0.25;
        sky.lookAt(s.pos.x, sky.position.y, s.pos.z);
        stopGroup.add(sky);
      }

      // Deep Third-Row Distant Skyline Ridge for Continuous Urban Depth
      if (stepIdx % 2 === 1) {
        const bgTower = createArchitecturalBuilding((stepIdx % 3) + 1, stepIdx + 11);
        bgTower.scale.multiplyScalar(1.28);
        bgTower.position.copy(s.pos).addScaledVector(s.right, hw + 64 + (d % 16));
        bgTower.position.y -= 0.5;
        bgTower.lookAt(s.pos.x, bgTower.position.y, s.pos.z);
        stopGroup.add(bgTower);
      }
    }

    stopGroup.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}

async function populateCableBridgeEnvironment(group, spline, { districtLabel, sceneryNodes = [] }) {
  const [bridgePier, lightCurved, bannerTower, billboard, overhead, flagCheck, palm] = await Promise.all([
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('city/light-curved.glb'),
    loadCachedGLTF('racing/bannerTowerGreen.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb'),
    loadCachedGLTF('nature/tree_palm.glb')
  ]);

  const hw = spline.roadWidth * 0.5;
  const gBannerTex = getBillboardTexture(districtLabel, 'BANDRA-WORLI SEA LINK • ELEVATED SKYWAY', '#fb923c');
  const billTex = getBillboardTexture('SEA LINK TOLL', 'CROSSWIND ADVISORY • WATCH APEX', '#facc15');

  // 1. Start & Finish Gantries
  for (const distPos of [44, spline.totalLength - 18]) {
    const s = spline.sampleAt(distPos);
    if (overhead) {
      const g = overhead.clone(true);
      const box = new THREE.Box3().setFromObject(g);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      const pivot = new THREE.Group();
      pivot.add(g);
      const span = Math.max(0.5, box.max.x - box.min.x);
      pivot.scale.set((hw * 2 + 3.6) / span, 10.5, 8);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.82, 0.24), new THREE.MeshBasicMaterial({ map: gBannerTex }));
      screen.position.set(0, 0.52, 0.14);
      pivot.add(screen);
      const screenBack = screen.clone();
      screenBack.rotation.y = Math.PI;
      screenBack.position.z = -0.14;
      pivot.add(screenBack);
      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      pivot.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pivot);
      sceneryNodes.push({ d: distPos, obj: pivot });
    }
    if (flagCheck) {
      for (const side of [-1, 1]) {
        const f = flagCheck.clone(true);
        f.scale.setScalar(5.5);
        f.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.1));
        f.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        group.add(f);
        sceneryNodes.push({ d: distPos, obj: f });
      }
    }
  }

  // 2. Sea Piers + Arched Highway Lamps + Sector Towers along Elevated Skyway
  for (let d = 56; d < spline.totalLength - 40; d += 56) {
    const u = d / spline.totalLength;
    const s = spline.sampleAt(d);
    const stopGroup = new THREE.Group();

    if (lightCurved) {
      for (const side of [-1, 1]) {
        const lc = lightCurved.clone(true);
        lc.scale.setScalar(11.5);
        lc.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.15));
        lc.lookAt(s.pos.x, lc.position.y, s.pos.z);
        lc.rotateY(Math.PI);
        stopGroup.add(lc);
      }
    }

    if (bridgePier && u >= 0.10 && u <= 0.88 && Math.floor(d / 56) % 2 === 0) {
      const pier = bridgePier.clone(true);
      pier.scale.set(24, 48, 24);
      pier.position.set(s.pos.x, s.pos.y - 24, s.pos.z);
      pier.lookAt(pier.position.clone().add(s.tangent));
      stopGroup.add(pier);
    }

    if (bannerTower && Math.floor(d / 56) % 4 === 1) {
      const bt = bannerTower.clone(true);
      bt.scale.setScalar(7.0);
      bt.position.copy(s.pos).addScaledVector(s.right, -(hw + 2.2));
      bt.lookAt(s.pos.x, bt.position.y, s.pos.z);
      stopGroup.add(bt);
    }

    if (billboard && (u < 0.14 || u > 0.84) && Math.floor(d / 56) % 2 === 0) {
      const bb = billboard.clone(true);
      const bbBox = new THREE.Box3().setFromObject(bb);
      const bbCtr = new THREE.Vector3();
      bbBox.getCenter(bbCtr);
      const signFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.04, 0.52),
        new THREE.MeshBasicMaterial({ map: billTex, side: THREE.DoubleSide })
      );
      signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
      bb.add(signFace);
      bb.scale.setScalar(6.2);
      bb.position.copy(s.pos).addScaledVector(s.right, hw + 4.8);
      bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
      stopGroup.add(bb);
    }

    // Coastal Approach Palms on landfall ends only
    if (palm && (u < 0.12 || u > 0.86)) {
      const tr = palm.clone(true);
      tr.scale.setScalar(5.8);
      tr.position.copy(s.pos).addScaledVector(s.right, -(hw + 3.8));
      tr.position.y -= 0.1;
      stopGroup.add(tr);
    }

    stopGroup.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}

async function populateIndustrialDocksEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes = [], animCranes = [] }) {
  const [bridgePier, lightPost, bannerTower, billboard, overhead, flagCheck, freightTruck] = await Promise.all([
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('racing/lightPostModern.glb'),
    loadCachedGLTF('racing/bannerTowerGreen.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb'),
    loadCachedGLTF('cars/truck.glb')
  ]);

  const hw = spline.roadWidth * 0.5;
  const gBannerTex = getBillboardTexture(districtLabel, 'DHARAVI CONTAINER PORT • HEAVY FREIGHT ZONE', '#f97316');
  const billTex = getBillboardTexture('PORT AUTHORITY', 'CAUTION: OIL SLICKS & RAIL CROSSINGS', '#facc15');

  // 1. Start & Finish Gantries
  for (const distPos of [44, spline.totalLength - 18]) {
    const s = spline.sampleAt(distPos);
    if (overhead) {
      const g = overhead.clone(true);
      const box = new THREE.Box3().setFromObject(g);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      const pivot = new THREE.Group();
      pivot.add(g);
      const span = Math.max(0.5, box.max.x - box.min.x);
      pivot.scale.set((hw * 2 + 3.6) / span, 10.5, 8);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.82, 0.24), new THREE.MeshBasicMaterial({ map: gBannerTex }));
      screen.position.set(0, 0.52, 0.14);
      pivot.add(screen);
      const screenBack = screen.clone();
      screenBack.rotation.y = Math.PI;
      screenBack.position.z = -0.14;
      pivot.add(screenBack);
      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      pivot.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pivot);
      sceneryNodes.push({ d: distPos, obj: pivot });
    }
    if (flagCheck) {
      for (const side of [-1, 1]) {
        const f = flagCheck.clone(true);
        f.scale.setScalar(5.5);
        f.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.1));
        f.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        group.add(f);
        sceneryNodes.push({ d: distPos, obj: f });
      }
    }
  }

  // 2. Overpass Concrete Piers
  if (bridgePier) {
    for (let u = bridgeStart; u <= bridgeEnd; u += 0.04) {
      const dist = u * spline.totalLength;
      const s = spline.sampleAt(dist);
      const pier = bridgePier.clone(true);
      pier.scale.set(22, 30, 22);
      pier.position.set(s.pos.x, s.pos.y - 15, s.pos.z);
      pier.lookAt(pier.position.clone().add(s.tangent));
      pier.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pier);
      sceneryNodes.push({ d: dist, obj: pier });
    }
  }

  // 3. Shipping Container Yards, Cranes, Industrial Warehouses, Parked Freight & Forklifts
  for (let d = 56; d < spline.totalLength - 40; d += 56) {
    const u = d / spline.totalLength;
    if (u >= tunnelStart && u <= tunnelEnd) continue;
    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;
    const stepIdx = Math.floor(d / 56);
    const stopGroup = new THREE.Group();

    if (lightPost) {
      for (const side of [-1, 1]) {
        const lp = lightPost.clone(true);
        lp.scale.setScalar(5.6);
        lp.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.5));
        lp.lookAt(lp.position.clone().add(s.tangent));
        stopGroup.add(lp);
      }
    }

    if (!inBridge) {
      // Left Side: Stacked Shipping Container Yards + Harbor Gantry / Tower Cranes (cleanly outside drainage)
      const stack = createShippingContainerStack(stepIdx);
      stack.position.copy(s.pos).addScaledVector(s.right, -(hw + 8.5));
      stack.lookAt(s.pos.x, stack.position.y, s.pos.z);
      stopGroup.add(stack);

      if (stepIdx % 3 === 1) {
        const crane = createHarborCargoCrane(stepIdx % 2 === 1);
        crane.position.copy(s.pos).addScaledVector(s.right, -(hw + 22));
        crane.lookAt(s.pos.x, crane.position.y, s.pos.z);
        stopGroup.add(crane);
        animCranes.push(crane);
      }

      // Right Side: Industrial Warehouses + Loading Platforms + Forklifts + Parked Freight Trucks
      if (stepIdx % 2 === 0) {
        const wh = createIndustrialWarehouse(stepIdx);
        wh.position.copy(s.pos).addScaledVector(s.right, hw + 22);
        wh.lookAt(s.pos.x, wh.position.y, s.pos.z);
        stopGroup.add(wh);

        const fork = createForkliftProp();
        fork.position.copy(s.pos).addScaledVector(s.right, hw + 9.2);
        fork.rotation.y = stepIdx * 0.7;
        stopGroup.add(fork);
      } else {
        const stackR = createShippingContainerStack(stepIdx + 7);
        stackR.position.copy(s.pos).addScaledVector(s.right, hw + 10.5);
        stackR.lookAt(s.pos.x, stackR.position.y, s.pos.z);
        stopGroup.add(stackR);
      }

      if (freightTruck && stepIdx % 3 === 2) {
        const trk = freightTruck.clone(true);
        trk.scale.setScalar(1.9);
        trk.position.copy(s.pos).addScaledVector(s.right, hw + 7.5);
        trk.lookAt(trk.position.clone().add(s.tangent));
        stopGroup.add(trk);
      }

      if (billboard && stepIdx % 4 === 1) {
        const bb = billboard.clone(true);
        const bbBox = new THREE.Box3().setFromObject(bb);
        const bbCtr = new THREE.Vector3();
        bbBox.getCenter(bbCtr);
        const signFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.04, 0.52),
          new THREE.MeshBasicMaterial({ map: billTex, side: THREE.DoubleSide })
        );
        signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
        bb.add(signFace);
        bb.scale.setScalar(6.5);
        bb.position.copy(s.pos).addScaledVector(s.right, -(hw + 4.8));
        bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
        stopGroup.add(bb);
      }

      if (bannerTower && stepIdx % 5 === 2) {
        const bt = bannerTower.clone(true);
        bt.scale.setScalar(7.2);
        bt.position.copy(s.pos).addScaledVector(s.right, hw + 4.2);
        bt.lookAt(s.pos.x, bt.position.y, s.pos.z);
        stopGroup.add(bt);
      }
    }

    stopGroup.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}

async function populateBkcNeonEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes = [] }) {
  const [bridgePier, lightCurved, bannerTower, billboard, overhead, flagCheck] = await Promise.all([
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('city/light-curved.glb'),
    loadCachedGLTF('racing/bannerTowerGreen.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb')
  ]);

  const hw = spline.roadWidth * 0.5;
  const gBannerTex = getBillboardTexture(districtLabel, 'BKC CYBER CIRCUIT • MIDNIGHT FINTECH GP', '#38bdf8');
  const billTex1 = getBillboardTexture('BKC FINANCIAL CORE', 'NEON SECTOR • HIGH-SPEED FLYOVER', '#e879f9');
  const billTex2 = getBillboardTexture('ZARA NEON GP', 'UNDERGROUND TUNNEL AHEAD', '#38bdf8');

  // 1. Start & Finish Gantries
  for (const distPos of [44, spline.totalLength - 18]) {
    const s = spline.sampleAt(distPos);
    if (overhead) {
      const g = overhead.clone(true);
      const box = new THREE.Box3().setFromObject(g);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      const pivot = new THREE.Group();
      pivot.add(g);
      const span = Math.max(0.5, box.max.x - box.min.x);
      pivot.scale.set((hw * 2 + 3.6) / span, 10.5, 8);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.82, 0.24), new THREE.MeshBasicMaterial({ map: gBannerTex }));
      screen.position.set(0, 0.52, 0.14);
      pivot.add(screen);
      const screenBack = screen.clone();
      screenBack.rotation.y = Math.PI;
      screenBack.position.z = -0.14;
      pivot.add(screenBack);
      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      pivot.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pivot);
      sceneryNodes.push({ d: distPos, obj: pivot });
    }
    if (flagCheck) {
      for (const side of [-1, 1]) {
        const f = flagCheck.clone(true);
        f.scale.setScalar(5.5);
        f.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.1));
        f.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        group.add(f);
        sceneryNodes.push({ d: distPos, obj: f });
      }
    }
  }

  // 2. Elevated Flyover Piers
  if (bridgePier) {
    for (let u = bridgeStart; u <= bridgeEnd; u += 0.04) {
      const dist = u * spline.totalLength;
      const s = spline.sampleAt(dist);
      const pier = bridgePier.clone(true);
      pier.scale.set(22, 34, 22);
      pier.position.set(s.pos.x, s.pos.y - 17, s.pos.z);
      pier.lookAt(pier.position.clone().add(s.tangent));
      pier.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pier);
      sceneryNodes.push({ d: dist, obj: pier });
    }
  }

  // 3. Glass Corporate Skyscrapers on Both Sides + Neon Sector Timing Towers + Billboards
  for (let d = 56; d < spline.totalLength - 40; d += 56) {
    const u = d / spline.totalLength;
    if (u >= tunnelStart && u <= tunnelEnd) continue;
    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;
    const stepIdx = Math.floor(d / 56);
    const stopGroup = new THREE.Group();

    if (lightCurved) {
      for (const side of [-1, 1]) {
        const lc = lightCurved.clone(true);
        lc.scale.setScalar(11.5);
        lc.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.15));
        lc.lookAt(s.pos.x, lc.position.y, s.pos.z);
        lc.rotateY(Math.PI);
        stopGroup.add(lc);
      }
    }

    if (!inBridge) {
      // Left & Right Corporate Glass Curtain-Wall Skyscrapers forming a glowing midnight canyon
      const leftTower = createBkcCorporateTower(stepIdx % 3, stepIdx);
      leftTower.position.copy(s.pos).addScaledVector(s.right, -(hw + 24 + (stepIdx % 2) * 8));
      leftTower.lookAt(s.pos.x, leftTower.position.y, s.pos.z);
      stopGroup.add(leftTower);

      const rightTower = createBkcCorporateTower((stepIdx + 1) % 3, stepIdx + 5);
      rightTower.position.copy(s.pos).addScaledVector(s.right, hw + 24 + ((stepIdx + 1) % 2) * 8);
      rightTower.lookAt(s.pos.x, rightTower.position.y, s.pos.z);
      stopGroup.add(rightTower);

      if (stepIdx % 3 === 1) {
        const bgTower = createBkcCorporateTower((stepIdx + 2) % 3, stepIdx + 11);
        bgTower.scale.multiplyScalar(1.3);
        bgTower.position.copy(s.pos).addScaledVector(s.right, (stepIdx % 2 === 0 ? 1 : -1) * (hw + 58));
        bgTower.lookAt(s.pos.x, bgTower.position.y, s.pos.z);
        stopGroup.add(bgTower);
      }

      if (bannerTower && stepIdx % 4 === 2) {
        const bt = bannerTower.clone(true);
        bt.scale.setScalar(7.5);
        bt.position.copy(s.pos).addScaledVector(s.right, -(hw + 3.8));
        bt.lookAt(s.pos.x, bt.position.y, s.pos.z);
        stopGroup.add(bt);
      }

      if (billboard && stepIdx % 4 === 1) {
        const bb = billboard.clone(true);
        const bbBox = new THREE.Box3().setFromObject(bb);
        const bbCtr = new THREE.Vector3();
        bbBox.getCenter(bbCtr);
        const signFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.04, 0.52),
          new THREE.MeshBasicMaterial({ map: stepIdx % 8 === 1 ? billTex1 : billTex2, side: THREE.DoubleSide })
        );
        signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
        bb.add(signFace);
        bb.scale.setScalar(6.6);
        bb.position.copy(s.pos).addScaledVector(s.right, hw + 5.2);
        bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
        stopGroup.add(bb);
      }
    }

    stopGroup.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}

async function populateMonsoonHarborEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes = [], animCranes = [], stormBeacons = [] }) {
  const [bridgePier, lightPost, stormTree, billboard, overhead, flagCheck] = await Promise.all([
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('racing/lightPostModern.glb'),
    loadCachedGLTF('nature/tree_detailed_dark.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb')
  ]);

  const hw = spline.roadWidth * 0.5;
  const gBannerTex = getBillboardTexture(districtLabel, 'MONSOON HARBOR TEMPEST - AQUAPLANA WARNING', '#60a5fa');
  const billTex = getBillboardTexture('STORM ALERT', 'REDUCED WET GRIP - WATCH PUDDLES', '#facc15');
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const beaconGeo = new THREE.SphereGeometry(0.45, 6, 6);

  for (const distPos of [44, spline.totalLength - 18]) {
    const s = spline.sampleAt(distPos);
    if (overhead) {
      const g = overhead.clone(true);
      const box = new THREE.Box3().setFromObject(g);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      const pivot = new THREE.Group();
      pivot.add(g);
      const span = Math.max(0.5, box.max.x - box.min.x);
      pivot.scale.set((hw * 2 + 3.6) / span, 10.5, 8);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.82, 0.24), new THREE.MeshBasicMaterial({ map: gBannerTex }));
      screen.position.set(0, 0.52, 0.14);
      pivot.add(screen);
      const screenBack = screen.clone();
      screenBack.rotation.y = Math.PI;
      screenBack.position.z = -0.14;
      pivot.add(screenBack);
      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      pivot.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pivot);
      sceneryNodes.push({ d: distPos, obj: pivot });
    }
    if (flagCheck) {
      for (const side of [-1, 1]) {
        const f = flagCheck.clone(true);
        f.scale.setScalar(5.5);
        f.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.1));
        f.traverse((m) => { if (m.isMesh) m.castShadow = false; });
        group.add(f);
        sceneryNodes.push({ d: distPos, obj: f });
      }
    }
  }

  if (bridgePier) {
    for (let u = bridgeStart; u <= bridgeEnd; u += 0.04) {
      const dist = u * spline.totalLength;
      const s = spline.sampleAt(dist);
      const pier = bridgePier.clone(true);
      pier.scale.set(22, 32, 22);
      pier.position.set(s.pos.x, s.pos.y - 16, s.pos.z);
      pier.lookAt(pier.position.clone().add(s.tangent));
      pier.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pier);
      sceneryNodes.push({ d: dist, obj: pier });
    }
  }

  for (let d = 56; d < spline.totalLength - 40; d += 56) {
    const u = d / spline.totalLength;
    if (u >= tunnelStart && u <= tunnelEnd) continue;
    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;
    const stepIdx = Math.floor(d / 56);
    const stopGroup = new THREE.Group();

    if (lightPost) {
      for (const side of [-1, 1]) {
        const lp = lightPost.clone(true);
        lp.scale.setScalar(5.6);
        lp.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.5));
        lp.lookAt(lp.position.clone().add(s.tangent));
        stopGroup.add(lp);
      }
    }

    if (!inBridge) {
      if (stepIdx % 2 === 0) {
        const b = new THREE.Mesh(beaconGeo, beaconMat);
        b.position.copy(s.pos).addScaledVector(s.right, -(hw + 6.9));
        b.position.y += 1.6;
        stopGroup.add(b);
        stormBeacons.push(b);
      }

      if (stepIdx % 3 === 1) {
        const crane = createHarborCargoCrane(true);
        crane.position.copy(s.pos).addScaledVector(s.right, hw + 22);
        crane.lookAt(s.pos.x, crane.position.y, s.pos.z);
        stopGroup.add(crane);
        animCranes.push(crane);
      } else {
        const stack = createShippingContainerStack(stepIdx + 2);
        stack.position.copy(s.pos).addScaledVector(s.right, hw + 13.5);
        stack.lookAt(s.pos.x, stack.position.y, s.pos.z);
        stopGroup.add(stack);
      }

      if (stormTree && stepIdx % 2 === 1) {
        const tr = stormTree.clone(true);
        tr.scale.setScalar(5.4);
        tr.position.copy(s.pos).addScaledVector(s.right, hw + 6.2);
        stopGroup.add(tr);
      }

      if (billboard && stepIdx % 4 === 2) {
        const bb = billboard.clone(true);
        const bbBox = new THREE.Box3().setFromObject(bb);
        const bbCtr = new THREE.Vector3();
        bbBox.getCenter(bbCtr);
        const signFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.04, 0.52),
          new THREE.MeshBasicMaterial({ map: billTex, side: THREE.DoubleSide })
        );
        signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
        bb.add(signFace);
        bb.scale.setScalar(6.4);
        bb.position.copy(s.pos).addScaledVector(s.right, -(hw + 4.4));
        bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
        stopGroup.add(bb);
      }
    }

    stopGroup.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}

async function populateExpresswayFinaleEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes }) {
  const hw = spline.roadWidth * 0.5;
  const [lightPost, bridgePier, billboard, overhead, treeTall] = await Promise.all([
    loadCachedGLTF('city/light-curved.glb'),
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('nature/tree_detailed_dark.glb')
  ]);

  const signTex = getBillboardTexture(districtLabel || 'MUMBAI EXPRESSWAY FINALE', 'SAHYADRI SKYWAY • GRAND SYNDICATE GP', '#facc15');
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1e2230, roughness: 0.88, metalness: 0.08 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.72 });
  const goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Start & Finish Overhead Gantries
  if (overhead) {
    for (const distPos of [42, spline.totalLength - 18]) {
      const s = spline.sampleAt(distPos);
      const g = overhead.clone(true);
      const box = new THREE.Box3().setFromObject(g);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      const pivot = new THREE.Group();
      pivot.add(g);
      const span = Math.max(0.5, box.max.x - box.min.x);
      pivot.scale.set((hw * 2 + 3.6) / span, 10.5, 8);
      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      pivot.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pivot);
      sceneryNodes.push({ d: distPos, obj: pivot });
    }
  }

  if (bridgePier) {
    for (let u = bridgeStart; u <= bridgeEnd; u += 0.04) {
      const dist = u * spline.totalLength;
      const s = spline.sampleAt(dist);
      const pier = bridgePier.clone(true);
      pier.scale.set(24, 38, 24);
      pier.position.set(s.pos.x, s.pos.y - 19, s.pos.z);
      pier.lookAt(pier.position.clone().add(s.tangent));
      pier.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      group.add(pier);
      sceneryNodes.push({ d: dist, obj: pier });
    }
  }

  for (let d = 60; d < spline.totalLength - 30; d += 60) {
    const u = d / spline.totalLength;
    if (u >= tunnelStart && u <= tunnelEnd) continue;
    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;
    const stepIdx = Math.floor(d / 60);
    const stopGroup = new THREE.Group();

    if (lightPost) {
      for (const side of [-1, 1]) {
        const lp = lightPost.clone(true);
        lp.scale.setScalar(5.8);
        lp.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.6));
        lp.lookAt(lp.position.clone().add(s.tangent));
        stopGroup.add(lp);
      }
    }

    if (stepIdx % 3 === 1 || u > 0.88) {
      const gantry = new THREE.Group();
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 10.5, 0.9), pylonMat);
        post.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.2));
        post.position.y += 5.2;
        gantry.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(spline.roadWidth + 5.2, 1.1, 0.9), pylonMat);
      beam.position.copy(s.pos);
      beam.position.y += 10.2;
      beam.lookAt(beam.position.clone().add(s.tangent));
      gantry.add(beam);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(spline.roadWidth + 4.4, 0.35, 1.05),
        u > 0.88 ? goldGlowMat : cyanGlowMat
      );
      strip.position.copy(beam.position);
      strip.position.y -= 0.35;
      strip.lookAt(strip.position.clone().add(s.tangent));
      gantry.add(strip);
      stopGroup.add(gantry);
    }

    if (!inBridge) {
      // Tiered Sahyadri basalt retaining wall + amber expressway chevron marker on left
      if (stepIdx % 2 === 0) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8 + (stepIdx % 2) * 1.2, 42), rockMat);
        wall.position.copy(s.pos).addScaledVector(s.right, -(hw + 8.5));
        wall.position.y += 1.6;
        wall.lookAt(wall.position.clone().add(s.tangent));
        stopGroup.add(wall);

        const chev = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 2.6), goldGlowMat);
        chev.position.copy(s.pos).addScaledVector(s.right, -(hw + 1.1));
        chev.position.y += 1.25;
        chev.lookAt(chev.position.clone().add(s.tangent));
        stopGroup.add(chev);
      }

      // Roadside modern expressway tower silhouette on right valley
      if (stepIdx % 4 === 0) {
        const vTower = new THREE.Mesh(new THREE.BoxGeometry(10, 28 + (stepIdx % 3) * 8, 10), pylonMat);
        vTower.position.copy(s.pos).addScaledVector(s.right, hw + 22);
        vTower.position.y += 6;
        stopGroup.add(vTower);
      }

      if (treeTall && stepIdx % 2 === 0) {
        const tr = treeTall.clone(true);
        tr.scale.setScalar(5.8);
        tr.position.copy(s.pos).addScaledVector(s.right, hw + 5.8);
        stopGroup.add(tr);
      }

      if (billboard && stepIdx % 4 === 2) {
        const bb = billboard.clone(true);
        const bbBox = new THREE.Box3().setFromObject(bb);
        const bbCtr = new THREE.Vector3();
        bbBox.getCenter(bbCtr);
        const signFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.06, 0.54),
          new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
        );
        signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
        bb.add(signFace);
        bb.scale.setScalar(6.5);
        bb.position.copy(s.pos).addScaledVector(s.right, hw + 5.2);
        bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
        stopGroup.add(bb);
      }
    }

    stopGroup.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}
