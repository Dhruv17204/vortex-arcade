import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createVehicleMesh } from './three-kit.js';

const _gltfLoader = new GLTFLoader();
const _texLoader = new THREE.TextureLoader();
const _gltfCache = new Map();
const _texCache = new Map();
const _splitGeoCache = new Map();

let _contactShadowTex = null;
let _headBeamTex = null;
let _underglowTex = null;
let _sharedWheelMats = null;

function getSharedWheelMaterials() {
  if (_sharedWheelMats) return _sharedWheelMats;
  _sharedWheelMats = {
    rubber: new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.05, roughness: 0.88 }),
    alloy: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16, envMapIntensity: 1.15 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.34 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.38, roughness: 0.30, emissive: 0x450a0a, emissiveIntensity: 0.28 })
  };
  return _sharedWheelMats;
}

function getContactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    g.addColorStop(0, 'rgba(4,6,12,0.86)');
    g.addColorStop(0.65, 'rgba(4,6,12,0.48)');
    g.addColorStop(1, 'rgba(4,6,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  _contactShadowTex = new THREE.CanvasTexture(c);
  _contactShadowTex.colorSpace = THREE.SRGBColorSpace;
  return _contactShadowTex;
}

function getHeadBeamTexture() {
  if (_headBeamTex) return _headBeamTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, 'rgba(255,246,214,0.34)');
    g.addColorStop(0.5, 'rgba(255,244,204,0.12)');
    g.addColorStop(1, 'rgba(255,244,204,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(46, 256);
    ctx.lineTo(82, 256);
    ctx.lineTo(122, 0);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
  }
  _headBeamTex = new THREE.CanvasTexture(c);
  _headBeamTex.colorSpace = THREE.SRGBColorSpace;
  return _headBeamTex;
}

function getUnderglowTexture() {
  if (_underglowTex) return _underglowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  _underglowTex = new THREE.CanvasTexture(c);
  _underglowTex.colorSpace = THREE.SRGBColorSpace;
  return _underglowTex;
}

export function loadCachedGLTF(relPath) {
  const url = `./assets/cc0/${relPath}`;
  if (_gltfCache.has(url)) return _gltfCache.get(url);
  const p = new Promise((resolve) => {
    _gltfLoader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      () => resolve(null)
    );
  });
  _gltfCache.set(url, p);
  return p;
}

export function loadCachedTexture(relPath, { isColor = false, repeatX = 1, repeatY = 1 } = {}) {
  const key = `${relPath}:${isColor}:${repeatX}:${repeatY}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const url = `./assets/cc0/textures/${relPath}`;
  const tex = _texLoader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  _texCache.set(key, tex);
  return tex;
}

/**
 * Reorders an indexed BufferGeometry's triangle indices into discrete material buckets
 * based on centroid UV palette cell and spatial position — computed once and cached safely.
 */
export function splitGeometryByBuckets(sourceGeo, bucketCount, classifyTriFn, cacheKey = null) {
  if (cacheKey && _splitGeoCache.has(cacheKey)) {
    return _splitGeoCache.get(cacheKey);
  }
  const geo = sourceGeo.clone();
  const idxAttr = geo.getIndex();
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');
  const nrmAttr = geo.getAttribute('normal');
  if (!posAttr || !uvAttr) return geo;

  const buckets = Array.from({ length: bucketCount }, () => []);
  const triCount = idxAttr ? idxAttr.count / 3 : posAttr.count / 3;

  for (let t = 0; t < triCount; t++) {
    const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
    const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;

    const u = (uvAttr.getX(i0) + uvAttr.getX(i1) + uvAttr.getX(i2)) / 3;
    const v = (uvAttr.getY(i0) + uvAttr.getY(i1) + uvAttr.getY(i2)) / 3;
    const cx = (posAttr.getX(i0) + posAttr.getX(i1) + posAttr.getX(i2)) / 3;
    const cy = (posAttr.getY(i0) + posAttr.getY(i1) + posAttr.getY(i2)) / 3;
    const cz = (posAttr.getZ(i0) + posAttr.getZ(i1) + posAttr.getZ(i2)) / 3;
    const nx = nrmAttr ? (nrmAttr.getX(i0) + nrmAttr.getX(i1) + nrmAttr.getX(i2)) / 3 : 0;
    const ny = nrmAttr ? (nrmAttr.getY(i0) + nrmAttr.getY(i1) + nrmAttr.getY(i2)) / 3 : 0;
    const nz = nrmAttr ? (nrmAttr.getZ(i0) + nrmAttr.getZ(i1) + nrmAttr.getZ(i2)) / 3 : 0;

    const bIdx = classifyTriFn({ u, v, cx, cy, cz, nx, ny, nz, col: Math.floor(u * 8), row: Math.floor(v * 8) });
    buckets[Math.max(0, Math.min(bucketCount - 1, bIdx))].push(i0, i1, i2);
  }

  const reordered = [];
  geo.clearGroups();
  let start = 0;
  for (let b = 0; b < bucketCount; b++) {
    const arr = buckets[b];
    if (arr.length > 0) {
      geo.addGroup(start, arr.length, b);
      for (let k = 0; k < arr.length; k++) reordered.push(arr[k]);
      start += arr.length;
    }
  }
  geo.setIndex(reordered);
  if (cacheKey) _splitGeoCache.set(cacheKey, geo);
  return geo;
}

// ============================================================================
// CUSTOM PARAMETRIC GT3 / HYPERCAR LOFTED MESH BUILDER (REALISTIC PROPORTIONS)
// ============================================================================

const _gtBodyGeoCache = new Map();
let _gtTyreGeo = null;
const _gtRimGeoCache = new Map();

function getLoftedProfileGeometry(variant = 'gt3') {
  if (_gtBodyGeoCache.has(variant)) return _gtBodyGeoCache.get(variant);

  // Longitudinal stations along Z (+2.26 front nose -> -2.24 rear tail)
  // { z, hw: half-width, yBot, yWaist, yShoulder, yCenter, archDip }
  const isProto = variant === 'prototype';
  const isCoupe = variant === 'coupe';
  const isMuscle = variant === 'muscle';

  const stations = [
    { z: 2.26,  hw: isMuscle ? 0.88 : (isProto ? 0.76 : 0.80), yBot: 0.13, yWaist: isMuscle ? 0.28 : 0.21, yShoulder: isMuscle ? 0.44 : (isProto ? 0.24 : 0.26), yCenter: isMuscle ? 0.42 : 0.24 },
    { z: 2.02,  hw: isMuscle ? 0.96 : 0.92, yBot: 0.13, yWaist: isMuscle ? 0.38 : 0.30, yShoulder: isMuscle ? 0.56 : (isProto ? 0.48 : 0.43), yCenter: isMuscle ? 0.54 : (isProto ? 0.34 : 0.38) },
    { z: 1.60,  hw: isMuscle ? 1.01 : 0.97, yBot: 0.13, yWaist: 0.39, yShoulder: isMuscle ? 0.67 : (isProto ? 0.64 : 0.61), yCenter: isMuscle ? 0.64 : (isProto ? 0.46 : 0.50) },
    { z: 1.15,  hw: isMuscle ? 1.00 : 0.96, yBot: 0.13, yWaist: 0.41, yShoulder: isMuscle ? 0.70 : 0.67, yCenter: isMuscle ? 0.66 : 0.58 },
    { z: 0.65,  hw: isCoupe ? 0.91 : 0.89, yBot: 0.13, yWaist: 0.40, yShoulder: 0.66, yCenter: 0.64 },
    { z: 0.05,  hw: isCoupe ? 0.92 : 0.88, yBot: 0.13, yWaist: 0.41, yShoulder: 0.67, yCenter: 0.66 },
    { z: -0.62, hw: isMuscle ? 1.02 : (isCoupe ? 0.98 : 0.94), yBot: 0.13, yWaist: 0.43, yShoulder: isCoupe ? 0.74 : 0.72, yCenter: 0.68 },
    { z: -1.25, hw: isMuscle ? 1.04 : (isCoupe ? 1.01 : 0.99), yBot: 0.14, yWaist: 0.46, yShoulder: isProto ? 0.78 : 0.75, yCenter: 0.69 },
    { z: -1.82, hw: isMuscle ? 0.98 : 0.95, yBot: 0.16, yWaist: 0.45, yShoulder: isCoupe ? 0.73 : 0.74, yCenter: 0.70 },
    { z: -2.22, hw: isMuscle ? 0.92 : 0.87, yBot: 0.24, yWaist: 0.44, yShoulder: isCoupe ? 0.74 : 0.69, yCenter: isCoupe ? 0.72 : 0.68 }
  ];

  // Sample 13 points symmetrically around each cross-section loop (clockwise from bottom-center)
  const ringPts = (s) => [
    [0, s.yBot],
    [s.hw * 0.62, s.yBot],
    [s.hw * 0.96, s.yBot + 0.04],
    [s.hw, s.yWaist],
    [s.hw * 0.95, (s.yWaist + s.yShoulder) * 0.54],
    [s.hw * 0.74, s.yShoulder],
    [s.hw * 0.36, (s.yShoulder + s.yCenter) * 0.5],
    [0, s.yCenter],
    [-s.hw * 0.36, (s.yShoulder + s.yCenter) * 0.5],
    [-s.hw * 0.74, s.yShoulder],
    [-s.hw * 0.95, (s.yWaist + s.yShoulder) * 0.54],
    [-s.hw, s.yWaist],
    [-s.hw * 0.96, s.yBot + 0.04],
    [-s.hw * 0.62, s.yBot]
  ];

  const rings = stations.map(ringPts);
  const ringLen = rings[0].length;
  const positions = [];
  const indices = [];

  for (let i = 0; i < stations.length; i++) {
    const z = stations[i].z;
    for (let j = 0; j < ringLen; j++) {
      positions.push(rings[i][j][0], rings[i][j][1], z);
    }
  }

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringLen; j++) {
      const nextJ = (j + 1) % ringLen;
      const a = i * ringLen + j;
      const b = i * ringLen + nextJ;
      const c = (i + 1) * ringLen + j;
      const d = (i + 1) * ringLen + nextJ;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Cap front nose & rear fascia cleanly
  const frontCenterIdx = positions.length / 3;
  positions.push(0, 0.19, stations[0].z);
  for (let j = 0; j < ringLen; j++) {
    indices.push(frontCenterIdx, j, (j + 1) % ringLen);
  }
  const rearCenterIdx = positions.length / 3;
  const lastBase = (stations.length - 1) * ringLen;
  positions.push(0, 0.45, stations[stations.length - 1].z);
  for (let j = 0; j < ringLen; j++) {
    indices.push(rearCenterIdx, lastBase + ((j + 1) % ringLen), lastBase + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  _gtBodyGeoCache.set(variant, geo);
  return geo;
}

function getCanopyGlassGeometry(variant = 'gt3') {
  const key = `glass:${variant}`;
  if (_gtBodyGeoCache.has(key)) return _gtBodyGeoCache.get(key);
  const isProto = variant === 'prototype';
  const isCoupe = variant === 'coupe';
  const isMuscle = variant === 'muscle';
  // Swept fastback / teardrop / muscle cabin stations
  const st = [
    { z: isCoupe ? 0.98 : 1.05, hw: isProto ? 0.48 : 0.64, yBase: 0.58, yTop: 0.66 },
    { z: 0.56, hw: isProto ? 0.46 : 0.62, yBase: 0.64, yTop: isProto ? 1.04 : (isMuscle ? 1.08 : 1.05) },
    { z: -0.05, hw: isProto ? 0.44 : (isCoupe ? 0.60 : 0.58), yBase: 0.65, yTop: isProto ? 1.07 : (isMuscle ? 1.13 : 1.11) },
    { z: isCoupe ? -0.88 : -0.70, hw: isProto ? 0.38 : 0.55, yBase: 0.66, yTop: isCoupe ? 1.04 : (isProto ? 0.94 : 1.01) },
    { z: isCoupe ? -1.62 : -1.42, hw: isProto ? 0.26 : 0.50, yBase: 0.67, yTop: 0.76 }
  ];
  const ring = (s) => [
    [s.hw, s.yBase],
    [s.hw * 0.72, s.yTop],
    [0, s.yTop + 0.04],
    [-s.hw * 0.72, s.yTop],
    [-s.hw, s.yBase]
  ];
  const rLen = 5;
  const pos = [];
  const idx = [];
  for (let i = 0; i < st.length; i++) {
    const pts = ring(st[i]);
    for (let j = 0; j < rLen; j++) pos.push(pts[j][0], pts[j][1], st[i].z);
  }
  for (let i = 0; i < st.length - 1; i++) {
    for (let j = 0; j < rLen - 1; j++) {
      const a = i * rLen + j;
      const b = a + 1;
      const c = (i + 1) * rLen + j;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  _gtBodyGeoCache.set(key, geo);
  return geo;
}

function getGtTyreGeometry() {
  if (_gtTyreGeo) return _gtTyreGeo;
  // Smooth low-profile motorsport slick tyre via LatheGeometry (outer radius 0.34m, rim bead 0.245m, width 0.28m)
  const pts = [
    new THREE.Vector2(0.242, -0.135),
    new THREE.Vector2(0.305, -0.140),
    new THREE.Vector2(0.336, -0.125),
    new THREE.Vector2(0.340, -0.080),
    new THREE.Vector2(0.340, 0.080),
    new THREE.Vector2(0.336, 0.125),
    new THREE.Vector2(0.305, 0.140),
    new THREE.Vector2(0.242, 0.135)
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  _gtTyreGeo = geo;
  return _gtTyreGeo;
}

function getGtRimGeometry(sideSign) {
  if (_gtRimGeoCache.has(sideSign)) return _gtRimGeoCache.get(sideSign);
  const parts = [];
  const outerX = sideSign * 0.126;

  // Concave outer barrel lip ring
  const lip = new THREE.TorusGeometry(0.238, 0.015, 8, 22);
  lip.rotateY(Math.PI / 2);
  lip.translate(outerX, 0, 0);
  parts.push(lip.toNonIndexed());

  // Inner barrel drum
  const barrel = new THREE.CylinderGeometry(0.238, 0.238, 0.22, 20, 1, true);
  barrel.rotateZ(Math.PI / 2);
  parts.push(barrel.toNonIndexed());

  // Center lock motorsport hub nut
  const cap = new THREE.CylinderGeometry(0.052, 0.058, 0.032, 12);
  cap.rotateZ(Math.PI / 2);
  cap.translate(outerX, 0, 0);
  parts.push(cap.toNonIndexed());

  // 5 twin Y-split forged spokes curving slightly outward
  for (let i = 0; i < 5; i++) {
    const baseA = (i / 5) * Math.PI * 2;
    for (const sOff of [-0.14, 0.14]) {
      const a = baseA + sOff;
      const sp = new THREE.BoxGeometry(0.016, 0.185, 0.022);
      sp.rotateX(-a);
      sp.translate(outerX - sideSign * 0.012, Math.sin(a) * 0.135, Math.cos(a) * 0.135);
      parts.push(sp.toNonIndexed());
    }
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  _gtRimGeoCache.set(sideSign, merged);
  return merged;
}

/**
 * Creates a modern low-slung GT3 / Hypercar with true motorsport proportions
 * (0.34m wheels tucked inside arches, sculpted waist bodywork, glasshouse, wing mirrors,
 * rear diffuser, quad titanium exhausts, multi-element headlights & cockpit mode rig).
 */
export async function createSculptedRacingCar({
  variant = 'gt3',
  tintHex = 0x0284c7,
  bodyAccent = 0x38bdf8,
  rimColor = 0xe2e8f0,
  isHero = false
} = {}) {
  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  root.add(chassisPivot);

  const wMats = getSharedWheelMaterials();
  const alloyMat = (rimColor !== 0xe2e8f0)
    ? new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.92, roughness: 0.16, envMapIntensity: 1.15 })
    : wMats.alloy;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: tintHex,
    metalness: 0.76,
    roughness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.25
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x11151d, metalness: 0.45, roughness: 0.36 });
  const darkWellMat = new THREE.MeshStandardMaterial({ color: 0x07090e, roughness: 0.92, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091628,
    metalness: 0.25,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.5
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.12 });
  const headLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8dc, emissiveIntensity: 2.5, roughness: 0.08 });
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const tailLightMat = new THREE.MeshStandardMaterial({ color: 0x3b0008, emissive: 0xe11d48, emissiveIntensity: 2.1, roughness: 0.18 });

  // 1. Main Lofted Sculpted GT Fuselage
  const bodyMesh = new THREE.Mesh(getLoftedProfileGeometry(variant), paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassisPivot.add(bodyMesh);

  // 2. Recessed Dark Wheel-Well Liner Cylinders (frames realistic wheel-arch clearance!)
  const wheelCoords = [
    { name: 'wheel-front-left',  x: 0.85,  y: 0.34, z: 1.38,  front: true,  side: 1 },
    { name: 'wheel-front-right', x: -0.85, y: 0.34, z: 1.38,  front: true,  side: -1 },
    { name: 'wheel-back-left',   x: 0.87,  y: 0.34, z: -1.34, front: false, side: 1 },
    { name: 'wheel-back-right',  x: -0.87, y: 0.34, z: -1.34, front: false, side: -1 }
  ];
  const wellGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.32, 16);
  wellGeo.rotateZ(Math.PI / 2);
  for (const wc of wheelCoords) {
    const well = new THREE.Mesh(wellGeo, darkWellMat);
    well.position.set(wc.x - wc.side * 0.06, wc.y + 0.02, wc.z);
    chassisPivot.add(well);
  }

  // 3. Flush Swept Glasshouse + Painted Roof Spine & Distinct Variant Bodywork/Liveries
  const isProto = variant === 'prototype';
  const isCoupe = variant === 'coupe';
  const isMuscle = variant === 'muscle';

  const glassCanopy = new THREE.Mesh(getCanopyGlassGeometry(variant), glassMat);
  chassisPivot.add(glassCanopy);

  const roofStrip = new THREE.Mesh(
    new THREE.BoxGeometry(isProto ? 0.52 : 0.76, 0.045, isCoupe ? 1.15 : 0.92),
    isCoupe ? carbonMat : paintMat
  );
  roofStrip.position.set(0, isProto ? 1.06 : (isMuscle ? 1.13 : 1.11), isCoupe ? -0.22 : -0.14);
  chassisPivot.add(roofStrip);

  // Variant-specific bodywork signature (Shark Fin / Power Dome / Racing Livery Stripes)
  if (isProto) {
    // LMP Prototype central dorsal shark fin + contrasting nose livery
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 1.58), paintMat);
    fin.position.set(0, 0.92, -1.10);
    chassisPivot.add(fin);
    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 1.25), new THREE.MeshStandardMaterial({ color: bodyAccent, metalness: 0.6, roughness: 0.25 }));
    noseStripe.position.set(0, 0.51, 1.48);
    noseStripe.rotation.x = 0.20;
    chassisPivot.add(noseStripe);
  } else if (isMuscle) {
    // V8 Muscle power-dome hood bulge + dual bold center racing stripes
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.98), carbonMat);
    dome.position.set(0, 0.68, 1.38);
    dome.rotation.x = 0.08;
    chassisPivot.add(dome);
    const stripeMat = new THREE.MeshStandardMaterial({ color: bodyAccent, metalness: 0.5, roughness: 0.3 });
    for (const sx of [-0.18, 0.18]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 1.4), stripeMat);
      st.position.set(sx, 0.69, 1.42);
      st.rotation.x = 0.11;
      chassisPivot.add(st);
    }
  } else if (isCoupe) {
    // Street-GT Coupe twin hood accent vents
    const ventMat = new THREE.MeshStandardMaterial({ color: bodyAccent, metalness: 0.6, roughness: 0.25 });
    for (const sx of [-0.42, 0.42]) {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.44), ventMat);
      v.position.set(sx, 0.59, 1.35);
      v.rotation.x = 0.16;
      chassisPivot.add(v);
    }
  }

  // Sculpted carbon engine louver spine behind cabin
  const louverParts = [];
  for (let l = 0; l < 4; l++) {
    const lv = new THREE.BoxGeometry(0.56 - l * 0.04, 0.022, 0.09);
    lv.rotateX(0.18);
    lv.translate(0, 0.78 - l * 0.025, -1.05 - l * 0.19);
    louverParts.push(lv.toNonIndexed());
  }
  const louverMesh = new THREE.Mesh(mergeGeometries(louverParts, false), carbonMat);
  louverParts.forEach((p) => p.dispose());
  chassisPivot.add(louverMesh);

  // 4. Merged Carbon Aero Package (Front Splitter + Canards + Side Blades + Rear Diffuser + Swan-Neck GT Wing + Mirrors)
  const carbonParts = [];
  const addC = (g) => carbonParts.push(g.toNonIndexed());

  // Front splitter & chin spoiler
  const split = new THREE.BoxGeometry(1.88, 0.04, 0.42);
  split.translate(0, 0.11, 2.16);
  addC(split);

  // Front grille air dam & side canards
  const grille = new THREE.BoxGeometry(1.12, 0.14, 0.08);
  grille.translate(0, 0.24, 2.24);
  addC(grille);

  for (const sx of [-0.91, 0.91]) {
    const skirt = new THREE.BoxGeometry(0.10, 0.045, 1.98);
    skirt.translate(sx, 0.12, 0.02);
    addC(skirt);

    // Side intake blades
    const intake = new THREE.BoxGeometry(0.07, 0.24, 0.48);
    intake.translate(sx * 0.97, 0.42, -0.68);
    addC(intake);

    // Wing mirrors on sleek aerodynamic stalks
    const stalk = new THREE.BoxGeometry(0.16, 0.03, 0.05);
    stalk.translate(sx * 0.86, 0.74, 0.62);
    addC(stalk);
    const mirror = new THREE.BoxGeometry(0.17, 0.075, 0.12);
    mirror.translate(sx * 0.96, 0.77, 0.59);
    addC(mirror);
  }

  // Rear carbon honeycomb fascia + lower contoured diffuser & 4 vertical aero fins
  const rearFascia = new THREE.BoxGeometry(1.48, 0.22, 0.08);
  rearFascia.translate(0, 0.44, -2.21);
  addC(rearFascia);
  const diffBase = new THREE.BoxGeometry(1.44, 0.08, 0.24);
  diffBase.rotateX(-0.14);
  diffBase.translate(0, 0.19, -2.14);
  addC(diffBase);
  for (const fx of [-0.52, -0.18, 0.18, 0.52]) {
    const fin = new THREE.BoxGeometry(0.03, 0.14, 0.26);
    fin.translate(fx, 0.22, -2.16);
    addC(fin);
  }

  // Variant-Specific Rear Wing / Spoiler
  const wingY = isProto ? 0.96 : (isCoupe ? 0.78 : (isMuscle ? 1.08 : 1.00));
  const wingZ = isCoupe ? -2.08 : -2.02;
  if (isCoupe) {
    // Sculpted street-GT ducktail + low twin-post lip spoiler
    const duck = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 0.24), paintMat);
    duck.rotation.x = -0.22;
    duck.position.set(0, 0.78, -2.06);
    chassisPivot.add(duck);
  } else {
    for (const px of [-0.46, 0.46]) {
      const pylon = new THREE.BoxGeometry(0.04, isProto ? 0.26 : 0.34, 0.16);
      pylon.rotateX(-0.18);
      pylon.translate(px, wingY - 0.15, wingZ + 0.06);
      addC(pylon);
    }
    const airfoil = new THREE.BoxGeometry(isProto ? 1.88 : 1.82, 0.04, 0.30);
    airfoil.rotateX(0.08);
    airfoil.translate(0, wingY, wingZ);
    addC(airfoil);
    if (isMuscle) {
      const upperDeck = new THREE.BoxGeometry(1.78, 0.03, 0.16);
      upperDeck.rotateX(0.14);
      upperDeck.translate(0, wingY + 0.10, wingZ - 0.06);
      addC(upperDeck);
    }
  }

  const mergedCarbon = mergeGeometries(carbonParts, false);
  carbonParts.forEach((p) => p.dispose());
  const carbonMesh = new THREE.Mesh(mergedCarbon, carbonMat);
  carbonMesh.castShadow = true;
  chassisPivot.add(carbonMesh);

  // Wing endplates painted to match bodywork (for winged variants)
  if (!isCoupe) {
    const epParts = [];
    for (const sx of [isProto ? -0.95 : -0.92, isProto ? 0.95 : 0.92]) {
      const ep = new THREE.BoxGeometry(0.03, isProto ? 0.28 : 0.18, isProto ? 0.44 : 0.36);
      ep.translate(sx, isProto ? wingY - 0.08 : wingY - 0.01, wingZ);
      epParts.push(ep.toNonIndexed());
    }
    const epMesh = new THREE.Mesh(mergeGeometries(epParts, false), paintMat);
    epParts.forEach((p) => p.dispose());
    chassisPivot.add(epMesh);
  }

  // 5. Distinct Variant Exhausts
  const exParts = [];
  const exOffsets = isProto ? [-0.14, 0.14] : [-0.36, -0.24, 0.24, 0.36];
  const exY = isProto ? 0.42 : 0.24;
  for (const ex of exOffsets) {
    const pipe = new THREE.CylinderGeometry(isProto ? 0.062 : 0.052, isProto ? 0.068 : 0.058, 0.18, 12);
    pipe.rotateX(Math.PI / 2);
    pipe.translate(ex, exY, -2.23);
    exParts.push(pipe.toNonIndexed());
  }
  const exMesh = new THREE.Mesh(mergeGeometries(exParts, false), chromeMat);
  exParts.forEach((p) => p.dispose());
  chassisPivot.add(exMesh);

  // 6. Dual-Element Sculpted LED Headlights + DRL Blades + Variant Taillight Signatures
  const hlParts = [];
  for (const side of [-1, 1]) {
    const pod = new THREE.BoxGeometry(isMuscle ? 0.32 : 0.28, isMuscle ? 0.08 : 0.055, 0.12);
    pod.rotateY(side * -0.18);
    pod.translate(side * 0.64, isMuscle ? 0.48 : 0.42, 2.02);
    hlParts.push(pod.toNonIndexed());
  }
  const hlMesh = new THREE.Mesh(mergeGeometries(hlParts, false), headLightMat);
  hlParts.forEach((p) => p.dispose());
  chassisPivot.add(hlMesh);

  const drlParts = [];
  for (const side of [-1, 1]) {
    const drl = new THREE.BoxGeometry(0.32, 0.022, 0.10);
    drl.rotateY(side * -0.22);
    drl.translate(side * 0.65, isMuscle ? 0.42 : 0.38, 2.05);
    drlParts.push(drl.toNonIndexed());
  }
  const drlMesh = new THREE.Mesh(mergeGeometries(drlParts, false), drlMat);
  drlParts.forEach((p) => p.dispose());
  chassisPivot.add(drlMesh);

  // Variant-specific crimson LED tail signature
  const tlParts = [];
  if (isCoupe) {
    // Quad circular-style twin-pod GT taillights
    for (const tx of [-0.66, -0.44, 0.44, 0.66]) {
      const ring = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 12);
      ring.rotateX(Math.PI / 2);
      ring.translate(tx, 0.56, -2.23);
      tlParts.push(ring.toNonIndexed());
    }
  } else if (isProto) {
    // Vertical twin-blade LMP LED tailfins + center rain light
    for (const side of [-1, 1]) {
      const blade = new THREE.BoxGeometry(0.045, 0.24, 0.06);
      blade.translate(side * 0.74, 0.56, -2.21);
      tlParts.push(blade.toNonIndexed());
    }
    const rainLight = new THREE.BoxGeometry(0.14, 0.06, 0.05);
    rainLight.translate(0, 0.36, -2.24);
    tlParts.push(rainLight.toNonIndexed());
  } else {
    // Wrap-around triple-bar crimson LED tail signature (Hero GT3 & Muscle)
    const tlCenter = new THREE.BoxGeometry(1.42, 0.036, 0.04);
    tlCenter.translate(0, 0.56, -2.23);
    tlParts.push(tlCenter.toNonIndexed());
    for (const side of [-1, 1]) {
      const tlWing = new THREE.BoxGeometry(0.22, 0.048, 0.05);
      tlWing.rotateY(side * 0.25);
      tlWing.translate(side * 0.72, 0.56, -2.19);
      tlParts.push(tlWing.toNonIndexed());
    }
  }
  const tlMesh = new THREE.Mesh(mergeGeometries(tlParts, false), tailLightMat);
  tlParts.forEach((p) => p.dispose());
  chassisPivot.add(tlMesh);

  // 7. Ground Contact Shadow + Underglow + Headlight Ground Beams + Nitrous Jets
  const shadowQuad = new THREE.Mesh(
    new THREE.PlaneGeometry(2.24, 4.75),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), color: 0x000000, transparent: true, depthWrite: false, fog: false })
  );
  shadowQuad.rotation.x = -Math.PI / 2;
  shadowQuad.position.set(0, 0.024, 0);
  chassisPivot.add(shadowQuad);

  if (isHero) {
    const beamMat = new THREE.MeshBasicMaterial({
      map: getHeadBeamTexture(),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const b1 = new THREE.PlaneGeometry(1.25, 6.8);
    b1.rotateX(-Math.PI / 2);
    b1.translate(-0.62, 0.04, 5.6);
    const b2 = new THREE.PlaneGeometry(1.25, 6.8);
    b2.rotateX(-Math.PI / 2);
    b2.translate(0.62, 0.04, 5.6);
    const bMerged = mergeGeometries([b1.toNonIndexed(), b2.toNonIndexed()], false);
    b1.dispose(); b2.dispose();
    chassisPivot.add(new THREE.Mesh(bMerged, beamMat));
  }

  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 4.5),
    new THREE.MeshBasicMaterial({ map: getUnderglowTexture(), color: bodyAccent, transparent: true, opacity: isHero ? 0.5 : 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.030;
  chassisPivot.add(underglow);

  const flameMat = new THREE.MeshBasicMaterial({ color: bodyAccent, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const fL = new THREE.ConeGeometry(0.085, 0.85, 8);
  fL.rotateX(-Math.PI / 2);
  fL.translate(-0.30, 0.24, -2.68);
  const fR = new THREE.ConeGeometry(0.085, 0.85, 8);
  fR.rotateX(-Math.PI / 2);
  fR.translate(0.30, 0.24, -2.68);
  const fMerged = mergeGeometries([fL.toNonIndexed(), fR.toNonIndexed()], false);
  fL.dispose(); fR.dispose();
  const nitroFlame = new THREE.Mesh(fMerged, flameMat);
  nitroFlame.visible = false;
  chassisPivot.add(nitroFlame);

  // 8. Real Low-Profile 0.34m Wheels + Merged 5-Spoke Y-Split Rims + Brake Rotors & Calipers
  const wheels = [];
  const frontSteerPivots = [];
  const rotorGeo = new THREE.CylinderGeometry(0.185, 0.185, 0.022, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const calGeo = new THREE.BoxGeometry(0.042, 0.095, 0.072);

  for (const wc of wheelCoords) {
    const wheelMount = new THREE.Group();
    wheelMount.position.set(wc.x, wc.y, wc.z);
    chassisPivot.add(wheelMount);

    const spinGroup = new THREE.Group();
    const tyre = new THREE.Mesh(getGtTyreGeometry(), wMats.rubber);
    spinGroup.add(tyre);

    const rim = new THREE.Mesh(getGtRimGeometry(wc.side), alloyMat);
    spinGroup.add(rim);

    if (isHero) {
      const rotor = new THREE.Mesh(rotorGeo, wMats.rotor);
      rotor.position.x = wc.side * 0.055;
      spinGroup.add(rotor);

      const caliper = new THREE.Mesh(calGeo, wMats.caliper);
      caliper.position.set(wc.side * 0.065, 0.06, -0.085);
      wheelMount.add(caliper);
    }

    wheelMount.add(spinGroup);
    wheels.push(spinGroup);
    if (wc.front) frontSteerPivots.push(wheelMount);
  }

  // 9. Connected Detailed GT Cockpit Rig (Hero only, visible in COCKPIT mode)
  let cockpitRig = null;
  let exteriorHideInCockpit = [glassCanopy, roofStrip];
  if (isHero) {
    cockpitRig = createCockpitRig(tintHex);
    cockpitRig.visible = false;
    chassisPivot.add(cockpitRig);
  }

  root.userData.rig = {
    chassisPivot,
    wheels,
    frontSteerPivots,
    brakeMeshes: [tailLightMat],
    underglow,
    nitroFlames: [nitroFlame],
    cockpitRig,
    exteriorHideInCockpit
  };
  return root;
}

/**
 * Connected GT Racing Interior Cockpit:
 * - Sculpted Alcantara dash binnacle + sun-hood
 * - Live canvas-updated digital telemetry cluster (Gear, KM/H, RPM bar, Nitro)
 * - Flat-bottom D-shaped carbon GT steering wheel with thumb grips, dials & paddle shifters
 * - Connected A-pillars meeting an upper windshield sun-visor roof header
 * - Sculpted carbon wing mirrors & hood fender peaks visible forward (hands omitted)
 */
export function createCockpitRig(paintHex = 0x0284c7) {
  const g = new THREE.Group();
  const alcantaraMat = new THREE.MeshStandardMaterial({ color: 0x11141c, metalness: 0.18, roughness: 0.85 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.28 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: paintHex, metalness: 0.76, roughness: 0.16, clearcoat: 1.0 });

  // Sculpted Wrap-Around Alcantara Dashboard + Integrated Gauge Cowl + Center Console + Hood/Fender Peaks
  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.42), alcantaraMat);
  dashBase.position.set(0, 0.84, 0.72);
  dashBase.rotation.x = 0.08;
  g.add(dashBase);

  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.024, 0.04), accentMat);
  dashTrim.position.set(0, 0.89, 0.52);
  g.add(dashTrim);

  // Sculpted hood & front fender peaks visible through lower windshield
  const hoodDeck = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.92), accentMat);
  hoodDeck.position.set(0, 0.78, 1.24);
  hoodDeck.rotation.x = 0.14;
  g.add(hoodDeck);
  for (const side of [-1, 1]) {
    const fenderPeak = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.82), accentMat);
    fenderPeak.position.set(side * 0.72, 0.82, 1.22);
    fenderPeak.rotation.x = 0.12;
    g.add(fenderPeak);
  }

  // Center Console Pod with Engine Start Button & Carbon Switchgear
  const consolePod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.28), carbonMat);
  consolePod.position.set(0.32, 0.87, 0.58);
  consolePod.rotation.y = -0.22;
  g.add(consolePod);
  const startBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.015, 12),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  startBtn.rotation.x = Math.PI / 2;
  startBtn.position.set(0.28, 0.90, 0.44);
  g.add(startBtn);

  const cowlTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.022, 0.16), carbonMat);
  cowlTop.position.set(0, 1.025, 0.62);
  cowlTop.rotation.x = 0.12;
  g.add(cowlTop);
  for (const sx of [-0.18, 0.18]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.15), carbonMat);
    cheek.position.set(sx, 0.96, 0.62);
    g.add(cheek);
  }

  // Live Digital Motorsport Telemetry Screen CanvasTexture (clearly visible through upper steering rim)
  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 256;
  scrCanvas.height = 128;
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: scrTex, side: THREE.DoubleSide });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.13), screenMat);
  screenMesh.position.set(0, 0.96, 0.60);
  screenMesh.rotation.y = Math.PI;
  screenMesh.rotation.x = 0.14;
  g.add(screenMesh);

  // Tapered Connected A-Pillars + Slim Upper Roof Header + Subtle Translucent Sun-Visor
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.055, 0.18), alcantaraMat);
  header.position.set(0, 1.50, 0.48);
  header.rotation.x = 0.24;
  g.add(header);

  const sunStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.30, 0.055),
    new THREE.MeshBasicMaterial({ color: 0x050812, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
  );
  sunStrip.position.set(0, 1.46, 0.54);
  sunStrip.rotation.x = 0.30;
  g.add(sunStrip);

  for (const side of [-1, 1]) {
    // Angled tapered A-pillar bridging dash corner (0.84) cleanly up to roof header (1.50)
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.74, 0.068), alcantaraMat);
    pillar.position.set(side * 0.64, 1.18, 0.64);
    pillar.rotation.z = side * 0.10;
    pillar.rotation.x = 0.48;
    g.add(pillar);

    // Interior door shoulder trim + wing mirror housing
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.72), carbonMat);
    sill.position.set(side * 0.69, 0.83, 0.38);
    g.add(sill);

    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.11), accentMat);
    mirrorHousing.position.set(side * 0.85, 0.92, 0.68);
    mirrorHousing.rotation.y = side * -0.22;
    g.add(mirrorHousing);
  }

  // Flat-Bottom D-Shaped Carbon GT Steering Wheel + Paddle Shifters + Rotary Dials + Sleek 12-O'Clock Ring
  const steerWheel = new THREE.Group();
  steerWheel.position.set(0, 0.90, 0.42);
  steerWheel.rotation.x = -0.22;

  // Upper 260-degree rim arc + flat bottom bar
  const rimArc = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.018, 10, 24, Math.PI * 1.45), alcantaraMat);
  rimArc.rotation.z = -Math.PI * 0.225;
  steerWheel.add(rimArc);

  const flatBottom = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.032, 0.032), carbonMat);
  flatBottom.position.y = -0.105;
  steerWheel.add(flatBottom);

  // Central carbon hub + horizontal spokes + rotary dials
  const centerHub = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.036), carbonMat);
  steerWheel.add(centerHub);

  const spokes = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.034, 0.022), carbonMat);
  spokes.position.y = 0.01;
  steerWheel.add(spokes);

  for (const dx of [-0.045, 0.045]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), metalMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(dx, -0.012, 0.018);
    steerWheel.add(dial);
  }

  // Brushed aluminum paddle shifters behind rim
  for (const sx of [-0.095, 0.095]) {
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.085, 0.012), metalMat);
    paddle.position.set(sx, 0.015, -0.028);
    steerWheel.add(paddle);
  }

  // Sleek thin yellow 12-o'clock center ring stripe (Torus arc instead of chunky cube)
  const topStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.142, 0.019, 10, 8, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  topStripe.rotation.z = Math.PI * 0.5 - 0.11;
  steerWheel.add(topStripe);

  g.userData.cockpitSteer = steerWheel;
  g.userData.scrCanvas = scrCanvas;
  g.userData.scrTex = scrTex;
  g.userData.lastDashTs = 0;
  g.add(steerWheel);
  return g;
}

function updateCockpitTelemetry(cockpitRig, { speedKmh = 0, gear = 'N', rpmRatio = 0.2, nitro = 100 }) {
  if (!cockpitRig?.userData?.scrCanvas) return;
  const now = performance.now();
  if (now - cockpitRig.userData.lastDashTs < 85) return;
  cockpitRig.userData.lastDashTs = now;

  const c = cockpitRig.userData.scrCanvas;
  const ctx = c.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Segmented RPM Shift Bar across top
  const segs = 12;
  const activeSegs = Math.round(rpmRatio * segs);
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i < activeSegs ? (i > 9 ? '#ef4444' : (i > 6 ? '#facc15' : '#38bdf8')) : '#1e293b';
    ctx.fillRect(16 + i * 19, 14, 14, 14);
  }

  // Gear & Speed
  ctx.fillStyle = '#facc15';
  ctx.font = '900 54px "Inter",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(gear), 64, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 42px "JetBrains Mono",monospace';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(speedKmh)), 234, 82);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px "Inter",sans-serif';
  ctx.fillText('KM/H', 234, 102);

  // Nitro bar bottom left
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 106, 104, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(16, 106, Math.max(0, Math.min(104, (nitro / 100) * 104)), 8);

  cockpitRig.userData.scrTex.needsUpdate = true;
}

// ============================================================================
// CC0 VEHICLE UPGRADER (KEEPS REFINED CC0 TAXI / SUV / TRUCK FOR CITY TRAFFIC)
// ============================================================================

const VEHICLE_PAINT_CELLS = {
  'race-future': ['7,2', '7,3'],
  'race': ['6,2', '6,3'],
  'sedan-sports': ['6,2', '6,3'],
  'hatchback-sports': ['3,2', '3,3'],
  'suv-luxury': ['4,2', '4,3'],
  'taxi': ['4,2', '4,3'],
  'truck': ['3,2', '3,3']
};

export async function createGltfVehicle(modelRel = 'cars/taxi.glb', {
  scale = 1.72,
  tintHex = null,
  bodyAccent = 0x38bdf8,
  rimColor = 0xdce4ee,
  addLights = false,
  isTaxi = false,
  fallbackStyle = 'hypercar'
} = {}) {
  const root = new THREE.Group();
  const baseScene = await loadCachedGLTF(modelRel);
  const wheels = [];
  const frontSteerPivots = [];
  const brakeMeshes = [];
  let chassisPivot = null;

  const modelKey = Object.keys(VEHICLE_PAINT_CELLS).find((k) => modelRel.includes(k)) || 'sedan-sports';
  const paintCells = VEHICLE_PAINT_CELLS[modelKey];
  const wMats = getSharedWheelMaterials();

  if (baseScene) {
    const model = baseScene.clone(true);
    model.scale.setScalar(scale);

    chassisPivot = new THREE.Group();
    chassisPivot.add(model);
    root.add(chassisPivot);

    const defaultPaintColor = isTaxi ? 0xfbbf24 : (modelRel.includes('truck') ? 0x0284c7 : (modelRel.includes('suv') ? 0x64748b : 0x94a3b8));
    const finalPaint = tintHex != null ? tintHex : defaultPaintColor;

    const bodyPaintMat = new THREE.MeshPhysicalMaterial({
      color: finalPaint,
      metalness: isTaxi ? 0.3 : 0.65,
      roughness: isTaxi ? 0.28 : 0.2,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x141820, metalness: 0.25, roughness: 0.72 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0a192f, metalness: 0.2, roughness: 0.06, clearcoat: 1.0, opacity: 0.9, transparent: true });
    const headLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8dc, emissiveIntensity: 1.8 });
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0x3b0008, emissive: 0xe11d48, emissiveIntensity: 1.6 });
    brakeMeshes.push(tailLightMat);

    const customAlloyMat = (rimColor !== 0xe2e8f0)
      ? new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.88, roughness: 0.2 })
      : wMats.alloy;

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = false;
      obj.receiveShadow = true;

      if (/^wheel-/i.test(obj.name)) {
        wheels.push(obj);
        obj.geometry = splitGeometryByBuckets(obj.geometry, 2, ({ col, row }) => {
          const cell = `${col},${row}`;
          return (cell === '2,4' || cell === '2,5') ? 0 : 1;
        }, `wheel:${modelKey}:${obj.name}`);
        obj.material = [wMats.rubber, customAlloyMat];
      } else if (/body|spoiler/i.test(obj.name)) {
        obj.geometry = splitGeometryByBuckets(obj.geometry, 5, ({ col, row }) => {
          const cell = `${col},${row}`;
          if (cell === '2,6' || cell === '2,7') return 4;
          if (cell === '1,6' || cell === '1,7') return 3;
          if (cell === '0,6' || cell === '0,7') return 2;
          if (paintCells.includes(cell)) return 0;
          if (isTaxi && (cell === '3,4' || cell === '3,5')) return 1;
          return 1;
        }, `body:${modelKey}:${obj.name}:${isTaxi ? 1 : 0}`);
        obj.material = [bodyPaintMat, trimMat, glassMat, headLightMat, tailLightMat];
      }
    });

    for (const w of wheels) {
      if (/wheel-front/i.test(w.name) && w.parent) {
        const steerPivot = new THREE.Group();
        steerPivot.position.copy(w.position);
        steerPivot.rotation.copy(w.rotation);
        w.parent.add(steerPivot);
        w.position.set(0, 0, 0);
        w.rotation.set(0, 0, 0);
        steerPivot.add(w);
        frontSteerPivots.push(steerPivot);
      }
    }

    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const shadowQuad = new THREE.Mesh(
      new THREE.PlaneGeometry((box.max.x - box.min.x) * 1.15, (box.max.z - box.min.z) * 1.05),
      new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), color: 0x000000, transparent: true, depthWrite: false, fog: false })
    );
    shadowQuad.rotation.x = -Math.PI / 2;
    shadowQuad.position.set(0, 0.025, 0);
    chassisPivot.add(shadowQuad);

    if (isTaxi) {
      const signMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.2), signMat);
      sign.position.set(0, box.max.y + 0.05, 0.14);
      chassisPivot.add(sign);
    }

    if (addLights) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.06), headLightMat);
      hl.position.set(0, 0.45, box.max.z - 0.01);
      chassisPivot.add(hl);
    }
  } else {
    chassisPivot = createVehicleMesh({ bodyColor: tintHex ?? 0x06b6d4, accentColor: bodyAccent, style: fallbackStyle });
    chassisPivot.rotation.y = Math.PI;
    root.add(chassisPivot);
  }

  root.userData.rig = {
    chassisPivot,
    wheels,
    frontSteerPivots,
    brakeMeshes,
    underglow: null,
    nitroFlames: [],
    cockpitRig: null,
    exteriorHideInCockpit: []
  };
  return root;
}

export function animateVehicleRig(vehicleGroup, {
  wheelSpin = 0,
  steer = 0,
  braking = false,
  boosting = false,
  roll = 0,
  pitch = 0,
  bounceY = 0,
  showCockpit = false,
  speedKmh = 0,
  gear = 'N',
  rpmRatio = 0.2,
  nitro = 100
} = {}) {
  const rig = vehicleGroup?.userData?.rig;
  if (!rig) return;
  if (rig.chassisPivot) {
    rig.chassisPivot.rotation.z = roll;
    rig.chassisPivot.rotation.x = pitch;
    rig.chassisPivot.position.y = bounceY;
  }
  for (const sp of rig.frontSteerPivots) {
    sp.rotation.y = steer * 0.42;
  }
  for (const w of rig.wheels) {
    w.rotation.x = wheelSpin;
  }
  for (const bm of rig.brakeMeshes) {
    bm.emissiveIntensity = braking ? 5.4 : 1.7;
  }
  for (const fl of rig.nitroFlames) {
    fl.visible = boosting;
    if (boosting) {
      fl.scale.set(1, 0.85 + Math.random() * 0.7, 1);
    }
  }
  if (rig.exteriorHideInCockpit) {
    for (const m of rig.exteriorHideInCockpit) {
      m.visible = !showCockpit;
    }
  }
  if (rig.cockpitRig) {
    rig.cockpitRig.visible = showCockpit;
    if (showCockpit) {
      if (rig.cockpitRig.userData.cockpitSteer) {
        rig.cockpitRig.userData.cockpitSteer.rotation.z = -steer * 0.78;
      }
      updateCockpitTelemetry(rig.cockpitRig, { speedKmh, gear, rpmRatio, nitro });
    }
  }
}

export async function preloadGlbBatch(paths = []) {
  return Promise.all(paths.map((p) => loadCachedGLTF(p)));
}
