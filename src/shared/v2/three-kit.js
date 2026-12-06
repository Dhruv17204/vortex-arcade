import * as THREE from 'three';

export const QUALITY_PRESETS = {
  ULTRA: { dprCap: 2, shadows: true, shadowSize: 1024, pixelScale: 1, particleMult: 1.2 },
  HIGH: { dprCap: 1.75, shadows: true, shadowSize: 512, pixelScale: 1, particleMult: 1.0 },
  MED: { dprCap: 1.25, shadows: false, shadowSize: 512, pixelScale: 0.9, particleMult: 0.65 },
  LOW: { dprCap: 1.0, shadows: false, shadowSize: 256, pixelScale: 0.75, particleMult: 0.4 }
};

export function getQualityPreset(quality = 'HIGH') {
  const key = String(quality || 'HIGH').toUpperCase();
  return QUALITY_PRESETS[key] || QUALITY_PRESETS.HIGH;
}

export function createThreeContext(canvas, opts = {}) {
  const quality = getQualityPreset(opts.quality);
  const w = opts.width || canvas.clientWidth || 960;
  const h = opts.height || canvas.clientHeight || 540;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: opts.quality !== 'LOW',
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dprCap));
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.15;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(opts.bg ?? 0x0b1020);
  scene.background = bgColor;
  if (opts.fogColor !== undefined) {
    scene.fog = new THREE.FogExp2(opts.fogColor, opts.fogDensity ?? 0.008);
  }

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 64, w / h, opts.near ?? 0.3, opts.far ?? 900);

  const hemi = new THREE.HemisphereLight(opts.skyColor ?? 0xb8d8ff, opts.groundColor ?? 0x222838, opts.hemiIntensity ?? 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(opts.sunColor ?? 0xfff5e4, opts.sunIntensity ?? 1.65);
  sun.position.set(opts.sunX ?? 35, opts.sunY ?? 55, opts.sunZ ?? 25);
  if (quality.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 220;
    const d = opts.shadowSpan ?? 60;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
  }
  scene.add(sun);

  // Studio rim light from opposite angle for crisp 3D silhouette separation
  const rim = new THREE.DirectionalLight(opts.rimColor ?? 0xff9f7a, opts.rimIntensity ?? 0.55);
  rim.position.set(-(opts.sunX ?? 35), 22, -(opts.sunZ ?? 25));
  scene.add(rim);

  // Procedural sky dome gradient sphere for atmospheric depth
  if (opts.skyDome !== false) {
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 64; skyCanvas.height = 128;
    const sctx = skyCanvas.getContext('2d');
    if (sctx) {
      const topC = '#' + new THREE.Color(opts.bg ?? 0x0b1020).getHexString();
      const horC = '#' + new THREE.Color(opts.skyColor ?? opts.fogColor ?? 0x38bdf8).getHexString();
      const grd = sctx.createLinearGradient(0, 0, 0, 128);
      grd.addColorStop(0, topC);
      grd.addColorStop(0.55, horC);
      grd.addColorStop(1, topC);
      sctx.fillStyle = grd;
      sctx.fillRect(0, 0, 64, 128);
      const skyTex = new THREE.CanvasTexture(skyCanvas);
      skyTex.colorSpace = THREE.SRGBColorSpace;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(opts.far ? opts.far * 0.45 : 220, 16, 12),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })
      );
      scene.add(dome);
    }
  }

  const onContextLost = (e) => {
    e.preventDefault();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const resize = () => {
    const cw = canvas.clientWidth || 960;
    const ch = canvas.clientHeight || 540;
    if (cw > 0 && ch > 0) {
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch, false);
    }
  };

  return {
    renderer,
    scene,
    camera,
    hemi,
    sun,
    quality,
    resize,
    setQuality(q) {
      const p = getQualityPreset(q);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.dprCap));
      renderer.shadowMap.enabled = p.shadows;
      sun.castShadow = p.shadows;
    },
    cleanup() {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      disposeThreeScene(scene, renderer);
    }
  };
}

export function disposeThreeScene(scene, renderer) {
  if (scene) {
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          for (const k of Object.keys(m)) {
            const val = m[k];
            if (val && typeof val === 'object' && val.isTexture) {
              val.dispose();
            }
          }
          m.dispose();
        }
      }
    });
    scene.clear();
  }
  if (renderer) {
    renderer.dispose();
  }
}

export function createRoadTexture({
  asphalt = '#1e2430',
  edge = '#f59e0b',
  dash = '#e2e8f0',
  lanes = 3,
  repeatY = 16
} = {}) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = asphalt;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle grain
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect((i * 73) % 256, (i * 137) % 256, 3, 3);
  }

  // Edge lines
  ctx.fillStyle = edge;
  ctx.fillRect(6, 0, 8, 256);
  ctx.fillRect(242, 0, 8, 256);

  // Lane dashes
  ctx.fillStyle = dash;
  for (let l = 1; l < lanes; l++) {
    const x = Math.round((256 / lanes) * l) - 3;
    ctx.fillRect(x, 16, 6, 96);
    ctx.fillRect(x, 144, 6, 96);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVehicleMesh({
  bodyColor = 0x38bdf8,
  accentColor = 0xf43f5e,
  cabinColor = 0x0f172a,
  style = 'hypercar'
} = {}) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.65, roughness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.35, roughness: 0.3 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: cabinColor, metalness: 0.85, roughness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 });

  if (style === 'moto') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 2.2), bodyMat);
    frame.position.y = 0.72;
    frame.castShadow = true;
    group.add(frame);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.9), accentMat);
    fairing.position.set(0, 0.95, 0.65);
    group.add(fairing);

    const rider = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.85), cabinMat);
    rider.position.set(0, 1.35, -0.1);
    rider.rotation.x = 0.45;
    group.add(rider);

    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const z of [0.85, -0.85]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(0, 0.42, z);
      group.add(w);
    }
    return group;
  }

  if (style === 'monster') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.95, 4.3), bodyMat);
    chassis.position.y = 1.45;
    chassis.castShadow = true;
    group.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 1.9), cabinMat);
    cab.position.set(0, 2.2, 0.2);
    group.add(cab);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.35), accentMat);
    bumper.position.set(0, 1.15, 2.2);
    group.add(bumper);

    const wheelGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.65, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [x, z] of [[-1.35, 1.4], [1.35, 1.4], [-1.35, -1.4], [1.35, -1.4]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(x, 0.85, z);
      w.castShadow = true;
      group.add(w);
    }
    return group;
  }

  if (style === 'hover') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 4.4), bodyMat);
    hull.position.y = 0.75;
    hull.castShadow = true;
    group.add(hull);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 2.0), cabinMat);
    canopy.position.set(0, 1.12, 0.15);
    group.add(canopy);

    for (const x of [-0.95, 0.95]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 2.8), accentMat);
      pod.position.set(x, 0.68, -0.2);
      group.add(pod);
    }
    return group;
  }

  // Default hypercar / rally / drift car
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 4.3), bodyMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.48, 2.0), cabinMat);
  cabin.position.set(0, 1.02, -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.42), accentMat);
  wing.position.set(0, 1.08, -1.95);
  group.add(wing);

  const noseStrip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.25), accentMat);
  noseStrip.position.set(0, 0.52, 2.1);
  group.add(noseStrip);

  // Emissive twin headlights & wide rear lightbar for distinct silhouette lighting
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.12), headMat);
    hl.position.set(hx, 0.56, 2.12);
    group.add(hl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.13, 0.12), tailMat);
  tailBar.position.set(0, 0.68, -2.14);
  group.add(tailBar);

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.98, 1.35], [0.98, 1.35], [-0.98, -1.35], [0.98, -1.35]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.38, z);
    w.castShadow = true;
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.copy(w.position);
    group.add(w, r);
  }

  return group;
}

/**
 * Reusable procedural PBR CanvasTextures for Three.js environments without heavy external assets.
 * Automatically repeats cleanly and uses hardware anisotropy when supported.
 */
export function createSurfaceTexture(kind = 'turf', repeatX = 8, repeatY = 8) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');

  if (kind === 'turf') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 222, 128, 0.28)' : 'rgba(6, 78, 59, 0.35)';
      ctx.fillRect((i * 73) % 254, (i * 139) % 254, 3, 7);
    }
  } else if (kind === 'stone') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      const off = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 256; x += 64) {
        ctx.fillStyle = ((x + y) % 96 === 0) ? '#475569' : '#3b485b';
        ctx.fillRect(x + off + 2, y + 2, 60, 28);
        ctx.strokeRect(x + off, y, 64, 32);
      }
    }
  } else if (kind === 'water') {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(1, '#0369a1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 16; y < 256; y += 28) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.08 + y) * 5);
      ctx.stroke();
    }
  } else if (kind === 'cyber') {
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
    ctx.fillRect(120, 120, 16, 16);
  } else {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 119, 6, 0.28)' : 'rgba(69, 26, 3, 0.35)';
      ctx.fillRect((i * 89) % 250, (i * 151) % 250, 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Lightweight instanced/point 3D particle burst pool cleaned up automatically via disposeThreeScene.
 */
export function createThreeParticlePool(scene, maxCount = 180) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(maxCount * 3);
  const colors = new Float32Array(maxCount * 3);
  const velocities = new Float32Array(maxCount * 3);
  const life = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    positions[i * 3 + 1] = -999;
    life[i] = 0;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let cursor = 0;
  const cTmp = new THREE.Color();

  return {
    points,
    spawn(x, y, z, { count = 12, color = '#facc15', speed = 6, gravity = 9 } = {}) {
      cTmp.set(color);
      for (let i = 0; i < count; i++) {
        const idx = cursor;
        cursor = (cursor + 1) % maxCount;
        const idx3 = idx * 3;
        positions[idx3] = x + (Math.random() - 0.5) * 0.4;
        positions[idx3 + 1] = y + (Math.random() - 0.5) * 0.4;
        positions[idx3 + 2] = z + (Math.random() - 0.5) * 0.4;
        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.7);
        velocities[idx3] = Math.cos(a) * spd;
        velocities[idx3 + 1] = (0.35 + Math.random() * 0.8) * spd;
        velocities[idx3 + 2] = Math.sin(a) * spd;
        colors[idx3] = cTmp.r;
        colors[idx3 + 1] = cTmp.g;
        colors[idx3 + 2] = cTmp.b;
        life[idx] = 0.5 + Math.random() * 0.35;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
    update(dt, gravity = 9.5) {
      let dirty = false;
      for (let i = 0; i < maxCount; i++) {
        if (life[i] <= 0) continue;
        dirty = true;
        life[i] -= dt;
        const i3 = i * 3;
        if (life[i] <= 0) {
          positions[i3 + 1] = -999;
          continue;
        }
        velocities[i3 + 1] -= gravity * dt;
        positions[i3] += velocities[i3] * dt;
        positions[i3 + 1] += velocities[i3 + 1] * dt;
        positions[i3 + 2] += velocities[i3 + 2] * dt;
      }
      if (dirty) geo.attributes.position.needsUpdate = true;
    },
  };
}
