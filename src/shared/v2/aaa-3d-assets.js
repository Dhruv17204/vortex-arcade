import * as THREE from 'three';

const _pbrCache = new Map();
let _glowTex = null;

/**
 * Soft radial glow sprite texture for additive 3D particles & lens flares.
 */
export function getGlowSpriteTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

/**
 * Generates seamless procedural PBR texture maps (map, normalMap, roughnessMap)
 * using a heightfield + Sobel filter, cached per kind/repeat.
 */
export function createPBRTextureSet(kind = 'asphalt', repeatX = 4, repeatY = 4) {
  const key = `${kind}:${repeatX}:${repeatY}`;
  if (_pbrCache.has(key)) return _pbrCache.get(key);

  const size = 256;
  const albedoCv = document.createElement('canvas');
  albedoCv.width = size;
  albedoCv.height = size;
  const actx = albedoCv.getContext('2d');

  const roughCv = document.createElement('canvas');
  roughCv.width = size;
  roughCv.height = size;
  const rctx = roughCv.getContext('2d');

  const height = new Float32Array(size * size);

  // Deterministic pseudo-noise helper
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  if (kind === 'asphalt') {
    actx.fillStyle = '#181c24';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#686868';
    rctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = hash(x, y);
        const puddle = Math.sin(x * 0.04) * Math.cos(y * 0.04) > 0.38;
        height[y * size + x] = puddle ? 0.15 : n * 0.65;
        if (n > 0.86) {
          actx.fillStyle = 'rgba(255,255,255,0.06)';
          actx.fillRect(x, y, 2, 2);
        } else if (n < 0.14) {
          actx.fillStyle = 'rgba(0,0,0,0.22)';
          actx.fillRect(x, y, 2, 2);
        }
        if (puddle) {
          rctx.fillStyle = '#222222';
          rctx.fillRect(x, y, 2, 2);
        }
      }
    }
  } else if (kind === 'stone' || kind === 'cobble') {
    actx.fillStyle = '#3b4252';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#b0b0b0';
    rctx.fillRect(0, 0, size, size);
    const bw = 64;
    const bh = 32;
    for (let row = 0; row < size / bh; row++) {
      const off = (row % 2) * (bw / 2);
      for (let col = -1; col <= size / bw; col++) {
        const bx = col * bw + off;
        const by = row * bh;
        const tone = 55 + Math.floor(hash(col, row) * 35);
        actx.fillStyle = `rgb(${tone},${tone + 6},${tone + 14})`;
        actx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
        actx.strokeStyle = '#1e2430';
        actx.lineWidth = 4;
        actx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        rctx.fillStyle = `rgb(${110 + (col * 17) % 45},${110 + (col * 17) % 45},${110 + (col * 17) % 45})`;
        rctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inSeam = (y % bh < 4) || (((x + (Math.floor(y / bh) % 2) * (bw / 2)) % bw) < 4);
        height[y * size + x] = inSeam ? 0.1 : 0.72 + hash(x, y) * 0.2;
      }
    }
  } else if (kind === 'turf' || kind === 'grass') {
    actx.fillStyle = '#1b5e20';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#cfcfcf';
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1600; i++) {
      const x = Math.floor(hash(i, 1) * size);
      const y = Math.floor(hash(i, 2) * size);
      actx.fillStyle = i % 3 === 0 ? 'rgba(102, 187, 106, 0.34)' : 'rgba(27, 94, 32, 0.45)';
      actx.fillRect(x, y, 2, 6);
      height[y * size + x] = 0.4 + hash(x, y) * 0.55;
    }
  } else if (kind === 'wood') {
    actx.fillStyle = '#6d4c41';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#9a9a9a';
    rctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const plank = Math.floor(y / 32);
      const seam = y % 32 < 2;
      for (let x = 0; x < size; x++) {
        const grain = Math.sin(y * 0.45 + Math.sin(x * 0.04 + plank) * 3) * 0.5 + 0.5;
        height[y * size + x] = seam ? 0.08 : 0.55 + grain * 0.3;
        if (seam) {
          actx.fillStyle = '#3e2723';
          actx.fillRect(x, y, 1, 1);
        } else if (grain > 0.72) {
          actx.fillStyle = 'rgba(255,224,178,0.08)';
          actx.fillRect(x, y, 1, 1);
        }
      }
    }
  } else if (kind === 'cyber' || kind === 'metal') {
    actx.fillStyle = kind === 'cyber' ? '#0b1222' : '#475569';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#484848';
    rctx.fillRect(0, 0, size, size);
    const step = 64;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const seam = x % step < 3 || y % step < 3;
        height[y * size + x] = seam ? 0.15 : 0.75 + hash(x, y) * 0.06;
      }
    }
    actx.strokeStyle = kind === 'cyber' ? 'rgba(56, 189, 248, 0.48)' : 'rgba(15, 23, 42, 0.55)';
    actx.lineWidth = 2;
    for (let i = 0; i < size; i += step) {
      actx.beginPath(); actx.moveTo(i, 0); actx.lineTo(i, size); actx.stroke();
      actx.beginPath(); actx.moveTo(0, i); actx.lineTo(size, i); actx.stroke();
    }
  } else {
    actx.fillStyle = '#c2a67d';
    actx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#b8b8b8';
    rctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const wave = Math.sin(x * 0.08 + Math.sin(y * 0.04) * 2) * 0.5 + 0.5;
        height[y * size + x] = wave * 0.7 + hash(x, y) * 0.2;
      }
    }
  }

  // Sobel normal map generation
  const normCv = document.createElement('canvas');
  normCv.width = size;
  normCv.height = size;
  const nctx = normCv.getContext('2d');
  const imgData = nctx.createImageData(size, size);
  const data = imgData.data;
  const strength = 2.4;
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
  nctx.putImageData(imgData, 0, 0);

  const prep = (cv, isColor) => {
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const result = {
    map: prep(albedoCv, true),
    normalMap: prep(normCv, false),
    roughnessMap: prep(roughCv, false),
  };
  _pbrCache.set(key, result);
  return result;
}

/**
 * Creates a detailed articulated 3D character with PBR armor/cloth, visor,
 * articulated arms/legs, cape/jetpack, and weapon slot.
 */
export function createArticulatedCharacter({
  primaryColor = 0x38bdf8,
  secondaryColor = 0x1e293b,
  accentColor = 0xf59e0b,
  skinColor = 0xf1c27d,
  weapon = 'sword', // 'sword' | 'rifle' | 'staff' | 'none'
  hasCape = true,
  scale = 1,
} = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: primaryColor,
    metalness: 0.45,
    roughness: 0.32,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    metalness: 0.35,
    roughness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.65,
    metalness: 0.7,
    roughness: 0.2,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.62,
    metalness: 0.05,
  });

  // Pelvis + Torso pivot
  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.14, 4, 10), darkMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.castShadow = true;
  body.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.34, 6, 12), primaryMat);
  chest.scale.set(1.12, 1.0, 0.72);
  chest.position.y = 0.42;
  chest.castShadow = true;
  body.add(chest);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
  chestCore.position.set(0, 0.45, 0.21);
  body.add(chestCore);

  // Head + Helmet/Visor
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    primaryMat
  );
  helmet.rotation.x = -0.18;
  helmet.castShadow = true;
  head.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.12), accentMat);
  visor.position.set(0, 0.02, 0.21);
  head.add(visor);

  // Shoulders + Articulated Arms
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.44, 0.65, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), primaryMat);
    pauldron.scale.set(1, 0.85, 1);
    pauldron.castShadow = true;
    pivot.add(pauldron);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.46, 10), darkMat);
    upper.position.y = -0.24;
    upper.castShadow = true;
    pivot.add(upper);

    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), primaryMat);
    gauntlet.position.y = -0.48;
    pivot.add(gauntlet);
    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Optional weapon in right hand
  let weaponGroup = null;
  if (weapon === 'sword') {
    weaponGroup = new THREE.Group();
    weaponGroup.position.set(0, -0.52, 0.12);
    weaponGroup.rotation.x = Math.PI * 0.42;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), darkMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.07), accentMat);
    guard.position.y = 0.12;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.82, 0.03),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.12, emissive: accentColor, emissiveIntensity: 0.22 })
    );
    blade.position.y = 0.56;
    blade.castShadow = true;
    weaponGroup.add(hilt, guard, blade);
    rightArm.add(weaponGroup);
  } else if (weapon === 'rifle') {
    weaponGroup = new THREE.Group();
    weaponGroup.position.set(0, -0.46, 0.22);
    weaponGroup.rotation.x = Math.PI * 0.48;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.65, 0.16), darkMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), primaryMat);
    barrel.position.y = 0.45;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), accentMat);
    muzzle.position.y = 0.74;
    weaponGroup.add(stock, barrel, muzzle);
    rightArm.add(weaponGroup);
  } else if (weapon === 'staff') {
    weaponGroup = new THREE.Group();
    weaponGroup.position.set(0, -0.42, 0.16);
    weaponGroup.rotation.x = Math.PI * 0.25;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 8), darkMat);
    pole.position.y = 0.25;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 1), accentMat);
    orb.position.y = 0.96;
    weaponGroup.add(pole, orb);
    rightArm.add(weaponGroup);
  }

  // Articulated Legs
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.44, 10), darkMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.28), primaryMat);
    boot.position.set(0, -0.6, 0.04);
    boot.castShadow = true;
    pivot.add(boot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  // Flowing Cape
  let cape = null;
  if (hasCape) {
    cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.88, 0.04),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.75, side: THREE.DoubleSide })
    );
    cape.position.set(0, 0.22, -0.24);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    body.add(cape);
  }

  root.userData.rig = {
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    weaponGroup,
    baseScale: scale,
  };
  return root;
}

/**
 * Procedural animation driver for `createArticulatedCharacter` rigs.
 */
export function animateCharacter(charGroup, {
  time = 0,
  speed = 0,
  grounded = true,
  attacking = 0,
  dash = false,
} = {}) {
  const rig = charGroup?.userData?.rig;
  if (!rig) return;

  const moveAmt = Math.min(1, speed / 8);
  const stride = Math.sin(time * (7 + moveAmt * 6)) * 0.72 * moveAmt;

  if (grounded) {
    rig.leftLeg.rotation.x = stride;
    rig.rightLeg.rotation.x = -stride;
    rig.leftArm.rotation.x = -stride * 0.85;
    rig.rightArm.rotation.x = attacking > 0 ? -1.45 * Math.sin(attacking * Math.PI) : stride * 0.75;
    rig.body.position.y = 0.92 + Math.abs(Math.sin(time * 7)) * 0.045 * moveAmt + Math.sin(time * 2.4) * 0.015;
    rig.body.rotation.x = dash ? 0.35 : moveAmt * 0.14;
  } else {
    rig.leftLeg.rotation.x = -0.45;
    rig.rightLeg.rotation.x = 0.38;
    rig.leftArm.rotation.x = -0.8;
    rig.rightArm.rotation.x = attacking > 0 ? -1.5 : -0.6;
    rig.body.rotation.x = 0.12;
  }

  if (rig.cape) {
    rig.cape.rotation.x = 0.15 + moveAmt * 0.45 + Math.sin(time * 8) * 0.08;
  }
}

/**
 * Builds an atmospheric 3D city skyline with lit window grids & neon rooftop beacons.
 */
export function buildCitySkyline(scene, { count = 36, minRadius = 42, maxRadius = 115, neon = true, corridorHalfWidth = 0 } = {}) {
  const group = new THREE.Group();
  const winCv = document.createElement('canvas');
  winCv.width = 128;
  winCv.height = 256;
  const wctx = winCv.getContext('2d');
  wctx.fillStyle = '#0a0f1e';
  wctx.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 248; y += 14) {
    for (let x = 8; x < 120; x += 14) {
      const lit = ((x * 13 + y * 29) % 11) > 3;
      if (lit) {
        wctx.fillStyle = ((x + y) % 5 === 0) ? '#38bdf8' : '#fde68a';
        wctx.fillRect(x, y, 8, 8);
      }
    }
  }
  const winTex = new THREE.CanvasTexture(winCv);
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.wrapS = THREE.RepeatWrapping;
  winTex.wrapT = THREE.RepeatWrapping;

  const bMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissiveMap: winTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.72,
    roughness: 0.4,
    metalness: 0.55,
  });

  const neonColors = [0x38bdf8, 0xf43f5e, 0xa855f7, 0xf59e0b];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.05;
    const r = minRadius + ((i * 37) % Math.max(1, maxRadius - minRadius));
    const w = 6 + (i % 5) * 2.4;
    const d = 6 + ((i * 3) % 4) * 2.4;
    const h = 18 + ((i * 7) % 9) * 5.5;
    let bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;
    if (corridorHalfWidth > 0 && Math.abs(bx) < corridorHalfWidth + w * 0.6) {
      bx = (bx >= 0 ? 1 : -1) * (corridorHalfWidth + w * 0.6 + (i % 4) * 4);
    }
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    mesh.position.set(bx, h * 0.5 - 1, bz);
    mesh.lookAt(0, mesh.position.y, 0);
    group.add(mesh);

    if (neon && i % 2 === 0) {
      const c = neonColors[i % neonColors.length];
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3),
        new THREE.MeshBasicMaterial({ color: c })
      );
      trim.position.set(mesh.position.x, h - 1.2, mesh.position.z);
      trim.rotation.copy(mesh.rotation);
      group.add(trim);
    }
  }

  scene.add(group);
  return group;
}

/**
 * Builds stylized PBR pine/oak trees & boulders around an arena or track.
 */
export function buildForestProps(scene, { count = 34, minRadius = 22, maxRadius = 70 } = {}) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.1 });

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 4) * 0.08;
    const r = minRadius + ((i * 19) % Math.max(1, maxRadius - minRadius));
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;

    const tree = new THREE.Group();
    const s = 0.85 + (i % 5) * 0.18;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.44 * s, 2.4 * s, 8), trunkMat);
    trunk.position.y = 1.2 * s;
    trunk.castShadow = true;
    tree.add(trunk);

    // Organic foliage canopy clusters (oak/pine hybrid)
    const isPine = i % 2 === 0;
    if (isPine) {
      for (let tier = 0; tier < 3; tier++) {
        const c = new THREE.Mesh(
          new THREE.ConeGeometry((1.75 - tier * 0.42) * s, (2.2 - tier * 0.25) * s, 9),
          tier % 2 === 0 ? leafMat1 : leafMat2
        );
        c.position.y = (2.4 + tier * 1.15) * s;
        c.castShadow = true;
        tree.add(c);
      }
    } else {
      const puffs = [[0, 3.3, 0, 1.45], [-0.7, 2.9, 0.4, 1.05], [0.75, 2.95, -0.35, 1.1]];
      puffs.forEach(([px, py, pz, pr], pi) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(pr * s, 1), pi === 0 ? leafMat1 : leafMat2);
        puff.position.set(px * s, py * s, pz * s);
        puff.castShadow = true;
        tree.add(puff);
      });
    }

    tree.position.set(x, 0, z);
    group.add(tree);

    if (i % 3 === 0) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 + (i % 3) * 0.35, 0), rockMat);
      rock.position.set(x + 2.2, 0.35, z - 1.5);
      rock.rotation.set(i, i * 0.5, 0);
      rock.castShadow = true;
      group.add(rock);
    }
  }
  scene.add(group);
  return group;
}

/**
 * Builds soft drifting 3D cloud clusters in the sky.
 */
export function buildFloatingClouds(scene, { count = 14, radius = 95, yMin = 24, yMax = 42 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.88,
  });
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.2 + (p % 2) * 1.1, 10, 8), mat);
      m.position.set((p - 1) * 2.1, (p % 2) * 0.6, ((p * 3) % 2) * 0.8);
      m.scale.set(1.3, 0.72, 1.0);
      cloud.add(m);
    }
    const a = (i / count) * Math.PI * 2;
    const r = radius * (0.45 + ((i * 7) % 6) * 0.1);
    cloud.position.set(Math.cos(a) * r, yMin + ((i * 5) % Math.max(1, yMax - yMin)), Math.sin(a) * r);
    group.add(cloud);
  }
  scene.add(group);
  return group;
}

/**
 * Lightweight dark-glass HTML HUD overlay attached cleanly over a WebGL canvas
 * and automatically removed on cleanup().
 */
export function createHudOverlay(canvas) {
  const parent = canvas?.parentElement;
  if (!parent) return { update() {}, banner() {}, cleanup() {} };
  if (getComputedStyle(parent).position === 'static') {
    parent.style.position = 'relative';
  }
  const el = document.createElement('div');
  el.className = 'aaa-3d-hud';
  el.style.cssText = [
    'position:absolute', 'inset:0', 'pointer-events:none', 'z-index:5',
    'display:flex', 'flex-direction:column', 'justify-content:space-between',
    'padding:14px 18px', 'font-family:"JetBrains Mono",monospace', 'color:#fff0dc'
  ].join(';');

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;';

  const centerBanner = document.createElement('div');
  centerBanner.style.cssText = 'align-self:center;text-align:center;font-family:"Syne",sans-serif;font-weight:900;font-size:24px;letter-spacing:0.04em;text-shadow:0 4px 18px rgba(0,0,0,0.85);opacity:0;transition:opacity 0.2s;';

  const botRow = document.createElement('div');
  botRow.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-end;gap:10px;';

  el.append(topRow, centerBanner, botRow);
  parent.appendChild(el);

  const pillHtml = (items) => items.map(({ label, value, color = '#ffb36d' }) => (
    `<div style="background:rgba(16,10,12,0.72);backdrop-filter:blur(8px);border:1px solid rgba(255,179,109,0.28);border-radius:10px;padding:6px 12px;display:flex;align-items:center;gap:8px;box-shadow:0 6px 16px rgba(0,0,0,0.35);">` +
    (label ? `<span style="font-size:10px;opacity:0.75;text-transform:uppercase;letter-spacing:0.06em;">${label}</span>` : '') +
    `<span style="font-size:13px;font-weight:800;color:${color};">${value}</span></div>`
  )).join('');

  return {
    update(topItems = [], botItems = []) {
      topRow.innerHTML = pillHtml(topItems);
      botRow.innerHTML = botItems.length ? pillHtml(botItems) : '';
    },
    banner(text, color = '#ffc94a') {
      if (!text) {
        centerBanner.style.opacity = '0';
      } else {
        centerBanner.textContent = text;
        centerBanner.style.color = color;
        centerBanner.style.opacity = '1';
      }
    },
    cleanup() {
      if (el.parentElement) el.parentElement.removeChild(el);
    }
  };
}

/**
 * Generates an equirectangular sky/sun/horizon/ground environment map via PMREM
 * so metallic, clearcoat, and glass PBR materials reflect realistic sky & sun highlights.
 */
export function createProceduralEnvMap(renderer, {
  skyTop = '#0f2544',
  skyHorizon = '#7dd3fc',
  groundColor = '#1e293b',
  sunColor = '#fff7d6'
} = {}) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, skyTop);
  g.addColorStop(0.46, skyHorizon);
  g.addColorStop(0.52, '#ffffff');
  g.addColorStop(0.56, groundColor);
  g.addColorStop(1, '#090d16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Soft solar disc reflection hotspot
  const sun = ctx.createRadialGradient(64, 42, 2, 64, 42, 34);
  sun.addColorStop(0, sunColor);
  sun.addColorStop(0.35, 'rgba(255,244,200,0.45)');
  sun.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 256, 128);

  const equirect = new THREE.CanvasTexture(cv);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  return { rt, pmrem };
}

/**
 * Builds an undulating heightfield terrain surrounding a flat central arena/track.
 */
export function buildTerrainPlane(scene, {
  width = 220,
  depth = 220,
  segments = 48,
  groundKind = 'turf',
  hillHeight = 7.5,
  flatRadius = 22
} = {}) {
  const pbr = createPBRTextureSet(groundKind, 18, 18);
  const geo = new THREE.PlaneGeometry(width, depth, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > flatRadius) {
      const blend = Math.min(1, (dist - flatRadius) / 28);
      const h = (Math.sin(x * 0.065) * Math.cos(z * 0.065) * 0.6 + Math.sin(x * 0.14 + z * 0.11) * 0.4 + 0.5) * hillHeight * blend;
      pos.setY(i, Math.max(-0.5, h));
    }
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    roughnessMap: pbr.roughnessMap,
    roughness: 0.88
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -0.05;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

/**
 * Lightweight GPU weather particle system ('rain' | 'snow' | 'embers').
 */
export function createWeatherSystem(scene, { type = 'snow', count = 260, area = 55 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * area;
    pos[i * 3 + 1] = Math.random() * 26;
    pos[i * 3 + 2] = (Math.random() - 0.5) * area;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const color = type === 'embers' ? 0xf97316 : (type === 'rain' ? 0x93c5fd : 0xf8fafc);
  const size = type === 'rain' ? 0.24 : (type === 'embers' ? 0.34 : 0.38);
  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: getGlowSpriteTexture(),
    transparent: true,
    opacity: type === 'rain' ? 0.65 : 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);

  return {
    points: pts,
    update(dt, t = 0) {
      const fall = type === 'embers' ? -2.2 : (type === 'rain' ? 24 : 3.2);
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        pos[i3 + 1] -= fall * dt;
        if (type === 'snow') pos[i3] += Math.sin(t + i) * 0.8 * dt;
        if (pos[i3 + 1] < 0) pos[i3 + 1] = 26;
        if (pos[i3 + 1] > 26) pos[i3 + 1] = 0;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}
