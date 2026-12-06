import * as THREE from 'three';
import { loadCachedGLTF, loadCachedTexture, splitGeometryByBuckets } from './racing-assets.js';

let _skyscraperTexPair = null;
let _billboardTex = null;
let _gantryBannerTex = null;
let _barrierTex = null;
let _kerbTex = null;

function getSkyscraperWindowTextures() {
  if (_skyscraperTexPair) return _skyscraperTexPair;
  const cw = 256;
  const ch = 512;
  const cDiff = document.createElement('canvas');
  cDiff.width = cw;
  cDiff.height = ch;
  const dCtx = cDiff.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = cw;
  cEm.height = ch;
  const eCtx = cEm.getContext('2d');

  if (dCtx && eCtx) {
    // Architectural steel/glass facade base
    dCtx.fillStyle = '#182436';
    dCtx.fillRect(0, 0, cw, ch);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, cw, ch);

    const cols = 8;
    const rows = 20;
    const padX = 5;
    const padY = 5;
    const cellW = cw / cols;
    const cellH = ch / rows;

    for (let r = 0; r < rows; r++) {
      // Floor slab band
      dCtx.fillStyle = '#2c394b';
      dCtx.fillRect(0, r * cellH, cw, 4);
      for (let c = 0; c < cols; c++) {
        // Non-linear architectural hash so lit office suites & floor patterns never form diagonal repeating bands
        const hash = (((r * 73856093) ^ (c * 19349663) ^ ((r + 3) * (c + 5) * 83492791)) >>> 0) % 100;
        const darkFloor = (r % 5 === 0);
        const lit = !darkFloor && hash > 42;
        const warm = hash > 72;
        const x = c * cellW + padX;
        const y = r * cellH + padY + 2;
        const w = cellW - padX * 2;
        const h = cellH - padY * 2;

        // Sky-reflective teal/slate glass pane
        dCtx.fillStyle = lit ? (warm ? '#fcd34d' : '#7dd3fc') : '#23364f';
        dCtx.fillRect(x, y, w, h);

        if (lit) {
          eCtx.fillStyle = warm ? 'rgba(255, 198, 92, 0.92)' : 'rgba(125, 211, 252, 0.78)';
          eCtx.fillRect(x + 1, y + 1, w - 2, h - 2);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(cEm);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  _skyscraperTexPair = { map, emissiveMap };
  return _skyscraperTexPair;
}

function getBillboardTexture(label = 'MARINE PROMENADE GP', sub = 'VELOCITY SYNDICATE • MUMBAI BAY', accent = '#ff795c') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grd = ctx.createLinearGradient(0, 0, 512, 256);
    grd.addColorStop(0, '#101426');
    grd.addColorStop(0.55, '#1e1633');
    grd.addColorStop(1, '#2d1424');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);

    // Racing chevron accent stripes
    ctx.fillStyle = accent;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(28 + i * 26, 200);
      ctx.lineTo(44 + i * 26, 200);
      ctx.lineTo(64 + i * 26, 56);
      ctx.lineTo(48 + i * 26, 56);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#fff0dc';
    ctx.font = '900 34px "Inter",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 295, 118);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 20px "JetBrains Mono",monospace';
    ctx.fillText(sub, 295, 162);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getBarrierTexture() {
  if (_barrierTex) return _barrierTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect((i * 47) % 256, (i * 29) % 64, 4, 3);
    }
    // Red/white hazard chevrons along top shoulder lip
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 4, 128, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(128, 4, 128, 12);
    // Amber reflector post strip
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(22, 24, 18, 8);
    ctx.fillRect(150, 24, 18, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(90, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  _barrierTex = tex;
  return tex;
}

function getKerbTexture() {
  if (_kerbTex) return _kerbTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 128, 32);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 32, 128, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 140);
  tex.colorSpace = THREE.SRGBColorSpace;
  _kerbTex = tex;
  return tex;
}

/**
 * Splits a CC0 skyscraper/building into:
 * Bucket 0: Architectural Concrete/Limestone Mullions & Roof
 * Bucket 1: Reflective Illuminated Curtain-Wall Windows (world-aligned triplanar UVs!)
 */
function upgradeCityBuildingPrototype(proto, { isHeroTower = true } = {}) {
  if (proto.userData.__cityUpgraded) return;
  proto.userData.__cityUpgraded = true;

  const { map: winMap, emissiveMap: winEmissive } = getSkyscraperWindowTextures();
  const concreteMat = new THREE.MeshStandardMaterial({
    color: isHeroTower ? 0x94a3b8 : 0xd6bfa4,
    roughness: 0.78,
    metalness: 0.12,
    envMapIntensity: 0.25
  });
  const glassFacadeMat = new THREE.MeshStandardMaterial({
    map: winMap,
    emissiveMap: winEmissive,
    emissive: new THREE.Color(0xffe4b5),
    emissiveIntensity: isHeroTower ? 0.92 : 0.75,
    roughness: 0.16,
    metalness: 0.72,
    envMapIntensity: 1.05
  });

  proto.traverse((obj) => {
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

        // All exterior vertical walls above base podium get seamless continuous curtain-wall windows (including chamfered bays!)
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

      // Reorder non-indexed vertices cleanly into 2 groups without index-sharing corner distortion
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

  // Rooftop penthouse HVAC block + glowing crown rim + red aviation beacon
  const box = new THREE.Box3().setFromObject(proto);
  const topY = box.max.y;
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.35 });
  const crownMat = new THREE.MeshBasicMaterial({ color: isHeroTower ? 0x38bdf8 : 0xffb36d });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), hvacMat);
  hvac.position.set(0.08, topY + 0.06, 0.05);
  proto.add(hvac);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.35, 6), hvacMat);
  spire.position.set(-0.18, topY + 0.17, -0.14);
  proto.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), beaconMat);
  beacon.position.set(-0.18, topY + 0.36, -0.14);
  proto.add(beacon);

  if (isHeroTower) {
    const w = (box.max.x - box.min.x) * 0.86;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, w), crownMat);
    crown.position.set(0, topY - 0.02, 0);
    proto.add(crown);
  }
}

export function createStageSplinePoints(stageIndex = 1, totalLength = 2400) {
  const numPts = 32;
  const pts = [];
  const seed = stageIndex * 1.37;
  const ampX = 32 + (stageIndex % 5) * 16;
  const ampY = (stageIndex >= 6 && stageIndex <= 10) || stageIndex >= 26 ? 20 : 6 + (stageIndex % 4) * 2.5;
  const freq1 = 2.2 + (stageIndex % 3) * 0.55;
  const freq2 = 3.8 + (stageIndex % 4) * 0.45;

  let z = 0;
  const stepZ = totalLength / (numPts - 1);
  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    // Keep launch grid straight for 6% then sweep cleanly into coastal S-curves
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

  sampleAt(dist) {
    const clamped = Math.max(0, Math.min(this.totalLength, dist));
    const exact = (clamped / this.totalLength) * this.segments;
    const i0 = Math.min(this.segments - 1, Math.floor(exact));
    const f = exact - i0;
    const s0 = this.samples[i0];
    const s1 = this.samples[i0 + 1];

    const pos = new THREE.Vector3().lerpVectors(s0.pos, s1.pos, f);
    const tangent = new THREE.Vector3().lerpVectors(s0.tangent, s1.tangent, f).normalize();
    const right = new THREE.Vector3().lerpVectors(s0.right, s1.right, f).normalize();
    const curvature = s0.curvature * (1 - f) + s1.curvature * f;
    return { pos, tangent, right, curvature, progress: clamped / this.totalLength };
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
  districtLabel = 'MARINE PROMENADE GP'
} = {}) {
  const group = new THREE.Group();
  const N = spline.segments;
  const hw = spline.roadWidth * 0.5;

  // 1. Main Road Asphalt Deck Ribbon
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
    const vCoord = (i / N) * (spline.totalLength / 18);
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

  const asphaltDiff = loadCachedTexture('asphalt_diff_1k.jpg', { isColor: true, repeatX: 2, repeatY: 1 });
  const asphaltNor = loadCachedTexture('asphalt_nor_1k.jpg', { isColor: false, repeatX: 2, repeatY: 1 });
  const asphaltRough = loadCachedTexture('asphalt_rough_1k.jpg', { isColor: false, repeatX: 2, repeatY: 1 });

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltDiff,
    normalMap: asphaltNor,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: asphaltRough,
    roughness: isRain ? 0.2 : 0.74,
    metalness: isRain ? 0.38 : 0.12
  });

  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 2. Crisp 4-Lane Highway Markings + Subtle White Edge Lines
  const stripPositions = [];
  const stripIndices = [];
  const laneOffsets = [-hw + 0.35, -hw * 0.5, 0, hw * 0.5, hw - 0.35];
  let vOff = 0;
  for (let lIdx = 0; lIdx < laneOffsets.length; lIdx++) {
    const ox = laneOffsets[lIdx];
    const isEdge = lIdx === 0 || lIdx === laneOffsets.length - 1;
    const isCenter = ox === 0;
    const sw = isEdge ? 0.22 : (isCenter ? 0.14 : 0.1);
    for (let i = 0; i < N; i++) {
      if (!isEdge && !isCenter && (i % 4 >= 2)) continue;
      if (isCenter && (i % 5 >= 3)) continue;
      const s0 = spline.samples[i];
      const s1 = spline.samples[i + 1];
      const c0L = s0.pos.clone().addScaledVector(s0.right, ox - sw);
      const c0R = s0.pos.clone().addScaledVector(s0.right, ox + sw);
      const c1L = s1.pos.clone().addScaledVector(s1.right, ox - sw);
      const c1R = s1.pos.clone().addScaledVector(s1.right, ox + sw);
      stripPositions.push(c0L.x, c0L.y + 0.035, c0L.z, c0R.x, c0R.y + 0.035, c0R.z, c1L.x, c1L.y + 0.035, c1L.z, c1R.x, c1R.y + 0.035, c1R.z);
      stripIndices.push(vOff, vOff + 1, vOff + 2, vOff + 1, vOff + 3, vOff + 2);
      vOff += 4;
    }
  }
  const laneGeo = new THREE.BufferGeometry();
  laneGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripPositions, 3));
  laneGeo.setIndex(stripIndices);
  group.add(new THREE.Mesh(laneGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 })));

  // 3. Red & White Apex Rumble Kerbs along curves
  const kerbPos = [];
  const kerbUvs = [];
  const kerbIdx = [];
  let kOff = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      if (Math.abs(spline.samples[i].curvature) < 0.22) continue;
      const s0 = spline.samples[i];
      const s1 = spline.samples[i + 1];
      const inner = side * (hw - 0.12);
      const outer = side * (hw + 0.58);
      const k0A = s0.pos.clone().addScaledVector(s0.right, inner);
      const k0B = s0.pos.clone().addScaledVector(s0.right, outer);
      const k1A = s1.pos.clone().addScaledVector(s1.right, inner);
      const k1B = s1.pos.clone().addScaledVector(s1.right, outer);
      kerbPos.push(k0A.x, k0A.y + 0.05, k0A.z, k0B.x, k0B.y + 0.08, k0B.z, k1A.x, k1A.y + 0.05, k1A.z, k1B.x, k1B.y + 0.08, k1B.z);
      const v0 = (i / N);
      const v1 = ((i + 1) / N);
      kerbUvs.push(0, v0, 1, v0, 0, v1, 1, v1);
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
    const kMat = new THREE.MeshStandardMaterial({ map: getKerbTexture(), roughness: 0.65, metalness: 0.08 });
    group.add(new THREE.Mesh(kGeo, kMat));
  }

  // 4. Stepped Concrete Jersey Barriers with Red/White Warning Strip + Amber Delineators
  const barrierMat = new THREE.MeshStandardMaterial({
    map: getBarrierTexture(),
    roughness: 0.78,
    metalness: 0.14,
    side: THREE.DoubleSide
  });
  for (const side of [-1, 1]) {
    const rPos = [];
    const rUv = [];
    const rIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = spline.samples[i];
      const pBase = s.pos.clone().addScaledVector(s.right, side * (hw + 0.42));
      const pTop = s.pos.clone().addScaledVector(s.right, side * (hw + 0.64));
      rPos.push(pBase.x, pBase.y, pBase.z, pTop.x, pTop.y + 0.96, pTop.z);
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

  // 5. Elevated Cable-Stayed Bridge Pylons & Harp Cables
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.35 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xffd29d });
  for (const uPylon of [bridgeStart + 0.05, bridgeEnd - 0.05]) {
    const s = spline.sampleAt(uPylon * spline.totalLength);
    for (const side of [-1, 1]) {
      const base = s.pos.clone().addScaledVector(s.right, side * (hw + 1.4));
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 36, 1.8), pylonMat);
      tower.position.set(base.x, base.y + 12, base.z);
      tower.castShadow = true;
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

  // 6. Illuminated Coastal Tunnel Ribs & Shared Light Bars
  const tunnelArchGeo = new THREE.TorusGeometry(hw + 1.4, 0.62, 8, 20, Math.PI);
  const tunnelArchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.45 });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xffb36d });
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

  // 7. Marine Promenade Coastal Seawall Walkway (Left) + Golden-Hour City Apron (Right)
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

  group.add(makeSideRibbon(-hw - 0.6, -hw - 6.8, -0.02, -0.05, 0x94806d, 0.86));   // Paved Marine Drive promenade
  group.add(makeSideRibbon(-hw - 6.8, -hw - 16, -0.15, -2.5, 0xc9a578, 0.92));    // Coastal seawall rocks & sand
  group.add(makeSideRibbon(hw + 0.6, hw + 13, -0.03, -0.06, 0x3f4756, 0.84));     // Urban pedestrian sidewalk
  group.add(makeSideRibbon(hw + 13, hw + 220, -0.06, -1.2, 0x1b2230, 0.92));      // Urban block foundation

  // 8. Animated Vertex-Wave Sunlit Bay Ocean (compact 16x20 wave grid centered around player Z)
  const oceanGeo = new THREE.PlaneGeometry(1400, 1200, 16, 20);
  const oceanPosAttr = oceanGeo.getAttribute('position');
  const oceanBaseZ = new Float32Array(oceanPosAttr.count);
  for (let i = 0; i < oceanPosAttr.count; i++) oceanBaseZ[i] = oceanPosAttr.getZ(i);

  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    emissive: 0x083344,
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.26,
    envMapIntensity: 0.72
  });
  const ocean = new THREE.Mesh(oceanGeo, bayMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-420, -2.35, -350);
  ocean.userData = { oceanBaseZ };
  group.add(ocean);

  // Subtle offshore bay cargo ship & crane silhouettes for deep Marine Horizon storytelling
  const horizonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8, metalness: 0.25 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  for (let sh = 0; sh < 3; sh++) {
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 48), horizonMat);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12), horizonMat);
    bridge.position.set(0, 5.5, -14);
    const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), beaconMat);
    navLight.position.set(0, 10.5, -14);
    ship.add(hull, bridge, navLight);
    ship.position.set(-145 - sh * 45, -0.8, -500 - sh * 720);
    ship.rotation.y = 0.18 - sh * 0.12;
    group.add(ship);
  }

  scene.add(group);

  const sceneryNodes = [];
  // Async populate ALL 24 CC0 assets across Marine Promenade waterfront & skyline
  populateMarinePromenadeEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes });

  return { group, roadMat, ocean, barrierMat, sceneryNodes };
}

export function updateSplineOcean(oceanMesh, animTime) {
  if (!oceanMesh?.geometry || !oceanMesh.userData?.oceanBaseZ) return;
  const pos = oceanMesh.geometry.getAttribute('position');
  const baseZ = oceanMesh.userData.oceanBaseZ;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, baseZ[i] + Math.sin(x * 0.03 + animTime * 1.9) * 0.28 + Math.cos(y * 0.025 + animTime * 1.4) * 0.22);
  }
  pos.needsUpdate = true;
}

async function populateMarinePromenadeEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd, districtLabel, sceneryNodes = [] }) {
  const [
    skyA, skyB, skyC, skyD, bldgA, bridgePier, lightCurved,
    palm, treeD, treeDark, treeFall,
    stand, billboard, bannerTower, lightPost, overhead, flagCheck
  ] = await Promise.all([
    loadCachedGLTF('city/skyscraper-a.glb'),
    loadCachedGLTF('city/skyscraper-b.glb'),
    loadCachedGLTF('city/skyscraper-c.glb'),
    loadCachedGLTF('city/skyscraper-d.glb'),
    loadCachedGLTF('city/building-a.glb'),
    loadCachedGLTF('city/bridge-pillar-wide.glb'),
    loadCachedGLTF('city/light-curved.glb'),
    loadCachedGLTF('nature/tree_palm.glb'),
    loadCachedGLTF('nature/tree_detailed.glb'),
    loadCachedGLTF('nature/tree_detailed_dark.glb'),
    loadCachedGLTF('nature/tree_detailed_fall.glb'),
    loadCachedGLTF('racing/grandStandCovered.glb'),
    loadCachedGLTF('racing/billboard.glb'),
    loadCachedGLTF('racing/bannerTowerGreen.glb'),
    loadCachedGLTF('racing/lightPostModern.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb')
  ]);

  const skyscrapers = [skyA, skyB, skyC, skyD].filter(Boolean);
  for (const s of skyscrapers) upgradeCityBuildingPrototype(s, { isHeroTower: true });
  if (bldgA) upgradeCityBuildingPrototype(bldgA, { isHeroTower: false });

  const hw = spline.roadWidth * 0.5;
  const gBannerTex = getBillboardTexture(districtLabel, 'GOLDEN HOUR COASTAL CIRCUIT', '#ffb36d');
  const billTex1 = getBillboardTexture('MARINE PROMENADE', 'APEX RACING LEAGUE • STAGE 1', '#38bdf8');
  const billTex2 = getBillboardTexture('VORTEX NITRO GP', 'DRAFT • DRIFT • DOMINATE', '#f97316');

  // 1. Start & Finish Overhead Gantries with Illuminated Digital LED Screen + Checkered Flags + Banner Towers
  for (const [idx, distPos] of [42, spline.totalLength - 18].entries()) {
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

      // Add luminous digital LED timing banner face spanning top crossbar
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(span * 0.82, 0.24),
        new THREE.MeshBasicMaterial({ map: gBannerTex })
      );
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

  // 2. Viaduct Sea Bridge Piers (city/bridge-pillar-wide.glb) under elevated bridge deck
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

  // 3. Boulevard Streetlights, Coastal Billboards, Art-Deco Buildings, Grandstands, Palms & Multi-Material Skyscrapers
  const trees = [palm, treeFall, treeD, treeDark].filter(Boolean);
  for (let d = 58; d < spline.totalLength - 40; d += 58) {
    const u = d / spline.totalLength;
    if (u >= tunnelStart && u <= tunnelEnd) continue;
    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;

    // Group each stop's roadside props cleanly by spline distance `d` for O(1) distance visibility culling!
    const stopGroup = new THREE.Group();

    const useCurved = Math.floor(d / 58) % 2 === 0 && lightCurved;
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
      if (billboard && Math.floor(d / 58) % 4 === 1) {
        const bb = billboard.clone(true);
        const bbBox = new THREE.Box3().setFromObject(bb);
        const bbCtr = new THREE.Vector3();
        bbBox.getCenter(bbCtr);
        const signFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.04, 0.52),
          new THREE.MeshBasicMaterial({ map: (Math.floor(d / 58) % 8 === 1 ? billTex1 : billTex2), side: THREE.DoubleSide })
        );
        signFace.position.set(bbCtr.x, bbBox.max.y - 0.27, bbBox.max.z + 0.02);
        bb.add(signFace);
        bb.scale.setScalar(6.5);
        bb.position.copy(s.pos).addScaledVector(s.right, -(hw + 5.2));
        bb.lookAt(s.pos.x - s.tangent.x * 26, bb.position.y, s.pos.z - s.tangent.z * 26);
        stopGroup.add(bb);
      }

      if (trees.length > 0) {
        const treeProto = (Math.floor(d / 58) % 3 === 0 ? treeFall : (Math.floor(d / 58) % 3 === 1 ? palm : treeDark)) || palm || treeD;
        if (treeProto) {
          const tr = treeProto.clone(true);
          tr.scale.setScalar(treeProto === palm ? 5.8 : 5.2);
          tr.position.copy(s.pos).addScaledVector(s.right, -(hw + 3.2));
          tr.position.y -= 0.15;
          tr.rotation.y = d * 0.37;
          stopGroup.add(tr);
        }
      }

      if (bldgA && Math.floor(d / 58) % 3 === 0) {
        const b = bldgA.clone(true);
        const scl = 12 + (d % 4);
        b.scale.set(scl * 0.95, scl * 1.1, scl * 0.95);
        b.position.copy(s.pos).addScaledVector(s.right, hw + 13.5);
        b.position.y -= 0.08;
        b.lookAt(s.pos.x, b.position.y, s.pos.z);
        stopGroup.add(b);
      } else if (stand && Math.floor(d / 58) % 3 === 1) {
        const st = stand.clone(true);
        st.scale.setScalar(6.5);
        st.position.copy(s.pos).addScaledVector(s.right, hw + 11.5);
        st.position.y -= 0.05;
        st.lookAt(s.pos.x, st.position.y, s.pos.z);
        stopGroup.add(st);
      } else if (treeD) {
        const trR = treeD.clone(true);
        trR.scale.setScalar(5.5);
        trR.position.copy(s.pos).addScaledVector(s.right, hw + 8.5);
        trR.position.y -= 0.12;
        stopGroup.add(trR);
      }

      if (skyscrapers.length > 0 && Math.floor(d / 58) % 2 === 0) {
        const sky = skyscrapers[Math.floor(d / 116) % skyscrapers.length].clone(true);
        const scl = 15 + ((d * 5) % 8);
        sky.scale.set(scl * 0.85, scl * 1.25, scl * 0.85);
        sky.position.copy(s.pos).addScaledVector(s.right, hw + 30 + (d % 12));
        sky.position.y -= 0.25;
        sky.lookAt(s.pos.x, sky.position.y, s.pos.z);
        stopGroup.add(sky);
      }
    }

    group.add(stopGroup);
    sceneryNodes.push({ d, obj: stopGroup });
  }
}
