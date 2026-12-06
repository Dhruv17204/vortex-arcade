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

function getSharedWheelMaterials() {
  if (_sharedWheelMats) return _sharedWheelMats;
  _sharedWheelMats = {
    rubber: new THREE.MeshStandardMaterial({ color: 0x13161c, metalness: 0.05, roughness: 0.88 }),
    alloy: new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.9, roughness: 0.16, envMapIntensity: 1.1 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.32, emissive: 0x450a0a, emissiveIntensity: 0.25 })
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
    g.addColorStop(0, 'rgba(4,6,12,0.82)');
    g.addColorStop(0.65, 'rgba(4,6,12,0.45)');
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
    g.lineTo && null;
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

const VEHICLE_PAINT_CELLS = {
  'race-future': ['7,2', '7,3'],
  'race': ['6,2', '6,3'],
  'sedan-sports': ['6,2', '6,3'],
  'hatchback-sports': ['3,2', '3,3'],
  'suv-luxury': ['4,2', '4,3'],
  'taxi': ['4,2', '4,3'],
  'truck': ['3,2', '3,3']
};

const _rimGeoCache = new Map();
function getMergedRimGeometry(sideSign) {
  if (_rimGeoCache.has(sideSign)) return _rimGeoCache.get(sideSign);
  const parts = [];
  // Outer rim lip sits flush at x = sideSign * 0.295 (in unscaled GLB wheel coords where radius=0.3, x in [0..0.3])
  const outerX = sideSign * 0.292;
  const lip = new THREE.TorusGeometry(0.165, 0.015, 6, 16);
  lip.rotateY(Math.PI / 2);
  lip.translate(outerX, 0, 0);
  parts.push(lip.toNonIndexed());

  const cap = new THREE.CylinderGeometry(0.042, 0.046, 0.025, 10);
  cap.rotateZ(Math.PI / 2);
  cap.translate(outerX, 0, 0);
  parts.push(cap.toNonIndexed());

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.BoxGeometry(0.014, 0.145, 0.024);
    sp.rotateX(-a);
    sp.translate(outerX - sideSign * 0.008, Math.sin(a) * 0.088, Math.cos(a) * 0.088);
    parts.push(sp.toNonIndexed());
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  _rimGeoCache.set(sideSign, merged);
  return merged;
}

let _rotorGeo = null;
let _caliperGeo = null;

/**
 * Attaches a single merged 5-spoke metallic alloy rim + tucked steel rotor + tucked miniature crimson caliper
 * inside the unscaled GLB wheel space so it rotates/steers cleanly inside the wheel arch (only 3 draw calls!).
 */
function buildWheelAssembly(wheelMesh, sideSign, rimMat) {
  const wMats = getSharedWheelMaterials();
  const alloyMatToUse = rimMat || wMats.alloy;

  const rimMesh = new THREE.Mesh(getMergedRimGeometry(sideSign), alloyMatToUse);
  wheelMesh.add(rimMesh);

  if (!_rotorGeo) {
    _rotorGeo = new THREE.CylinderGeometry(0.142, 0.142, 0.018, 14);
    _rotorGeo.rotateZ(Math.PI / 2);
  }
  const rotor = new THREE.Mesh(_rotorGeo, wMats.rotor);
  rotor.position.x = sideSign * 0.22;
  wheelMesh.add(rotor);

  // Compact Brembo brake caliper cleanly tucked INSIDE rim barrel (x = sideSign * 0.215, never poking out tyre!)
  if (!_caliperGeo) {
    _caliperGeo = new THREE.BoxGeometry(0.036, 0.078, 0.058);
  }
  const caliper = new THREE.Mesh(_caliperGeo, wMats.caliper);
  caliper.position.set(
    wheelMesh.position.x + sideSign * 0.218,
    wheelMesh.position.y + 0.055,
    wheelMesh.position.z - 0.065
  );
  if (wheelMesh.parent) wheelMesh.parent.add(caliper);
}

/**
 * Clones a loaded CC0 Kenney GLB vehicle, splits materials cleanly into:
 * [clearcoat body paint, dark carbon trim, tinted glass, emissive headlights, emissive taillights]
 * + matte rubber tyres, merged 5-spoke rims, brake calipers, rear GT wing, front splitter & twin exhausts.
 */
export async function createGltfVehicle(modelRel = 'cars/race-future.glb', {
  scale = 1.82,
  tintHex = null,
  bodyAccent = 0x38bdf8,
  rimColor = 0xe2e8f0,
  addLights = true,
  isHero = false,
  isRival = false,
  isTaxi = false,
  fallbackStyle = 'hypercar'
} = {}) {
  const root = new THREE.Group();
  const baseScene = await loadCachedGLTF(modelRel);
  const wheels = [];
  const frontSteerPivots = [];
  const brakeMeshes = [];
  let chassisPivot = null;
  let nitroFlames = [];
  let underglow = null;
  let cockpitRig = null;
  let canopyMesh = null;

  const modelKey = Object.keys(VEHICLE_PAINT_CELLS).find((k) => modelRel.includes(k)) || 'race-future';
  const paintCells = VEHICLE_PAINT_CELLS[modelKey];
  const wMats = getSharedWheelMaterials();

  if (baseScene) {
    const model = baseScene.clone(true);
    model.scale.setScalar(scale);

    chassisPivot = new THREE.Group();
    chassisPivot.add(model);
    root.add(chassisPivot);

    const defaultPaintColor = isTaxi ? 0xfbbf24 : (modelRel.includes('truck') ? 0x0ea5e9 : (modelRel.includes('suv') ? 0x94a3b8 : 0x06b6d4));
    const finalPaint = tintHex != null ? tintHex : defaultPaintColor;

    const bodyPaintMat = new THREE.MeshPhysicalMaterial({
      color: finalPaint,
      metalness: isTaxi ? 0.35 : 0.72,
      roughness: isTaxi ? 0.28 : 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.15
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x141820, metalness: 0.25, roughness: 0.68 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a192f,
      metalness: 0.22,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.45
    });
    const headLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8dc, emissiveIntensity: 2.2, roughness: 0.1 });
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0x3b0008, emissive: 0xdc0024, emissiveIntensity: 2.0, roughness: 0.2 });
    brakeMeshes.push(tailLightMat);

    const customAlloyMat = (rimColor !== 0xdce4ee)
      ? new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.9, roughness: 0.18, envMapIntensity: 1.1 })
      : wMats.alloy;

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = isHero || (isRival && !/^wheel-/i.test(obj.name));
      obj.receiveShadow = true;

      if (/^wheel-/i.test(obj.name)) {
        wheels.push(obj);
        obj.geometry = splitGeometryByBuckets(obj.geometry, 2, ({ col, row }) => {
          const cell = `${col},${row}`;
          return (cell === '2,4' || cell === '2,5') ? 0 : 1;
        }, `wheel:${modelKey}:${obj.name}`);
        obj.material = [wMats.rubber, customAlloyMat];
      } else if (/body|spoiler/i.test(obj.name)) {
        obj.geometry = splitGeometryByBuckets(obj.geometry, 5, ({ col, row, cy, cz, ny }) => {
          const cell = `${col},${row}`;
          if (cell === '2,6' || cell === '2,7') return 4;
          if (cell === '1,6' || cell === '1,7') return 3;
          if (cell === '0,6' || cell === '0,7') return 2;
          if (modelKey.startsWith('race') && (cell === '3,4' || cell === '3,5') && cy > 0.34 && Math.abs(cz) < 0.72 && Math.abs(ny) > 0.18) {
            return 2;
          }
          if (paintCells.includes(cell)) return 0;
          if (isTaxi && (cell === '3,4' || cell === '3,5')) return 1;
          return 1;
        }, `body:${modelKey}:${obj.name}:${isTaxi ? 1 : 0}`);
        obj.material = [bodyPaintMat, trimMat, glassMat, headLightMat, tailLightMat];
      }
    });

    // Reparent front wheels into steering pivots cleanly, and add custom spokes+caliper ONLY on Hero & Rivals (saves 500+ draw calls on distant traffic!)
    for (const w of wheels) {
      const sideSign = w.name.includes('left') ? 1 : -1;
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
      if (isHero || isRival) {
        const wMats = getSharedWheelMaterials();
        const alloyMatToUse = customAlloyMat || wMats.alloy;
        w.add(new THREE.Mesh(getMergedRimGeometry(sideSign), alloyMatToUse));
        if (isHero) {
          buildWheelAssembly(w, sideSign, alloyMatToUse);
        }
      }
    }

    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const minX = box.min.x;
    const maxX = box.max.x;
    const maxY = box.max.y;
    const minZ = box.min.z;
    const maxZ = box.max.z;
    const width = maxX - minX;

    // Ground Contact Shadow beneath chassis (fog:false keeps dark contact crisp instead of fog-grey!)
    const shadowQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 1.12, (maxZ - minZ) * 1.04),
      new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), color: 0x000000, transparent: true, depthWrite: false, fog: false })
    );
    shadowQuad.rotation.x = -Math.PI / 2;
    shadowQuad.position.set(0, 0.025, 0);
    chassisPivot.add(shadowQuad);

    // Custom Sculpted Carbon Aero Kit (Hero Hypercar & Race Challengers) — tight flush fit
    if (isHero || modelKey.startsWith('race') || modelKey === 'sedan-sports') {
      const carbonMat = new THREE.MeshStandardMaterial({ color: 0x11141a, metalness: 0.45, roughness: 0.35 });
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.14 });
      const accentMat = new THREE.MeshPhysicalMaterial({ color: finalPaint, metalness: 0.72, roughness: 0.16, clearcoat: 1.0 });

      const aeroParts = [];
      // Front carbon splitter lip tucked flush under nose
      const sGeo = new THREE.BoxGeometry(width * 0.88, 0.05, 0.32);
      sGeo.translate(0, 0.13, maxZ - 0.06);
      aeroParts.push(sGeo);

      // Sleek inner side skirts hugged tightly to central cockpit sill (inside wheel track)
      for (const sx of [minX * 0.68, maxX * 0.68]) {
        const sk = new THREE.BoxGeometry(0.06, 0.06, (maxZ - minZ) * 0.40);
        sk.translate(sx, 0.12, 0);
        aeroParts.push(sk);
      }

      // Rear lower carbon diffuser tucked neatly inside rear bumper
      const diff = new THREE.BoxGeometry(width * 0.72, 0.10, 0.16);
      diff.translate(0, 0.20, minZ + 0.18);
      aeroParts.push(diff);

      // Connected Swan-Neck GT Rear Wing anchored down into rear deck (zero floating gap!)
      if (modelKey !== 'sedan-sports') {
        const wingY = maxY + 0.12;
        const wingZ = minZ + 0.30;
        for (const px of [-0.42, 0.42]) {
          const pylon = new THREE.BoxGeometry(0.05, 0.34, 0.16);
          pylon.rotateX(-0.18);
          pylon.translate(px, maxY - 0.02, wingZ);
          aeroParts.push(pylon);
        }
        const airfoil = new THREE.BoxGeometry(width * 0.88, 0.045, 0.32);
        airfoil.rotateX(0.06);
        airfoil.translate(0, wingY, wingZ - 0.03);
        aeroParts.push(airfoil);
      }

      const mergedCarbon = mergeGeometries(aeroParts.map((g) => g.toNonIndexed()), false);
      aeroParts.forEach((g) => g.dispose());
      const carbonMesh = new THREE.Mesh(mergedCarbon, carbonMat);
      carbonMesh.castShadow = isHero || isRival;
      chassisPivot.add(carbonMesh);

      if (modelKey !== 'sedan-sports') {
        const endParts = [];
        for (const sx of [-width * 0.44, width * 0.44]) {
          const ep = new THREE.BoxGeometry(0.03, 0.18, 0.38);
          ep.translate(sx, maxY + 0.11, minZ + 0.27);
          endParts.push(ep.toNonIndexed());
        }
        const epMesh = new THREE.Mesh(mergeGeometries(endParts, false), accentMat);
        endParts.forEach((g) => g.dispose());
        chassisPivot.add(epMesh);
      }

      // Quad chrome/titanium exhaust tips tucked into rear diffuser
      const exParts = [];
      for (const ex of [-0.38, -0.24, 0.24, 0.38]) {
        const pipe = new THREE.CylinderGeometry(0.062, 0.07, 0.18, 10);
        pipe.rotateX(Math.PI / 2);
        pipe.translate(ex, 0.20, minZ + 0.04);
        exParts.push(pipe.toNonIndexed());
      }
      const exMesh = new THREE.Mesh(mergeGeometries(exParts, false), chromeMat);
      exParts.forEach((g) => g.dispose());
      chassisPivot.add(exMesh);

      // Smoked transparent canopy windscreen dome for open/race hero hulls
      if (modelKey.startsWith('race')) {
        canopyMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
          glassMat
        );
        canopyMesh.scale.set(0.84, 0.58, 1.75);
        canopyMesh.position.set(0, maxY - 0.14, 0.05);
        chassisPivot.add(canopyMesh);
      }
    }

    if (isTaxi) {
      const signMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.2), signMat);
      sign.position.set(0, maxY + 0.05, 0.14);
      chassisPivot.add(sign);
    }

    if (addLights) {
      const hlLeft = new THREE.BoxGeometry(0.30, 0.06, 0.07);
      hlLeft.translate(minX * 0.58, 0.45, maxZ - 0.01);
      const hlRight = new THREE.BoxGeometry(0.30, 0.06, 0.07);
      hlRight.translate(maxX * 0.58, 0.45, maxZ - 0.01);
      const hlMerged = mergeGeometries([hlLeft.toNonIndexed(), hlRight.toNonIndexed()], false);
      hlLeft.dispose();
      hlRight.dispose();
      chassisPivot.add(new THREE.Mesh(hlMerged, headLightMat));

      if (isHero) {
        const beamMat = new THREE.MeshBasicMaterial({
          map: getHeadBeamTexture(),
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const b1 = new THREE.PlaneGeometry(1.35, 6.8);
        b1.rotateX(-Math.PI / 2);
        b1.translate(minX * 0.56, 0.04, maxZ + 3.5);
        const b2 = new THREE.PlaneGeometry(1.35, 6.8);
        b2.rotateX(-Math.PI / 2);
        b2.translate(maxX * 0.56, 0.04, maxZ + 3.5);
        const bMerged = mergeGeometries([b1.toNonIndexed(), b2.toNonIndexed()], false);
        b1.dispose();
        b2.dispose();
        chassisPivot.add(new THREE.Mesh(bMerged, beamMat));
      }

      // Slim recessed ruby-red LED taillight blade
      const tailBlade = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 0.045, 0.05), tailLightMat);
      tailBlade.position.set(0, isHero ? 0.50 : 0.64, minZ + 0.01);
      chassisPivot.add(tailBlade);

      if (isHero || isRival) {
        underglow = new THREE.Mesh(
          new THREE.PlaneGeometry(width * 1.15, (maxZ - minZ) * 1.08),
          new THREE.MeshBasicMaterial({ map: getUnderglowTexture(), color: bodyAccent, transparent: true, opacity: isHero ? 0.55 : 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        underglow.rotation.x = -Math.PI / 2;
        underglow.position.y = 0.032;
        chassisPivot.add(underglow);

        const flameMat = new THREE.MeshBasicMaterial({
          color: bodyAccent,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const fL = new THREE.ConeGeometry(0.10, 0.85, 8);
        fL.rotateX(-Math.PI / 2);
        fL.translate(-0.31, 0.20, minZ - 0.42);
        const fR = new THREE.ConeGeometry(0.10, 0.85, 8);
        fR.rotateX(-Math.PI / 2);
        fR.translate(0.31, 0.20, minZ - 0.42);
        const fMerged = mergeGeometries([fL.toNonIndexed(), fR.toNonIndexed()], false);
        fL.dispose();
        fR.dispose();
        const flame = new THREE.Mesh(fMerged, flameMat);
        flame.visible = false;
        chassisPivot.add(flame);
        nitroFlames.push(flame);
      }
    }

    if (isHero) {
      cockpitRig = createCockpitRig();
      cockpitRig.visible = false;
      chassisPivot.add(cockpitRig);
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
    underglow,
    nitroFlames,
    cockpitRig,
    canopyMesh
  };
  return root;
}

/**
 * Cockpit Dashboard + Rotating Carbon Yoke Steering Wheel + LED Shift Cluster + A-Pillars
 * Framed directly in front of the driver camera at y=1.18..1.25 looking toward +Z forward!
 */
export function createCockpitRig() {
  const g = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x0d1118, metalness: 0.45, roughness: 0.45 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.24 });

  // Cowl hood sits cleanly above exterior nose height (y=1.16) so exterior shell never clips dash
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.34), dashMat);
  dash.position.set(0, 1.18, 0.86);
  dash.rotation.x = 0.12;
  g.add(dash);

  const cluster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.10),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide })
  );
  cluster.position.set(0, 1.28, 0.70);
  cluster.rotation.x = -0.22;
  g.add(cluster);

  // Connected A-pillar struts anchored firmly into dash corners
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.055), carbonMat);
    pillar.position.set(side * 0.64, 1.40, 0.80);
    pillar.rotation.z = side * 0.14;
    pillar.rotation.x = 0.38;
    g.add(pillar);
  }

  // Rotating Carbon GT Steering Wheel framed cleanly ahead of driver eye
  const steerWheel = new THREE.Group();
  steerWheel.position.set(0, 1.26, 0.60);
  steerWheel.rotation.x = -0.22;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.019, 8, 22), carbonMat);
  steerWheel.add(rim);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.022), dashMat);
  steerWheel.add(spoke);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.026), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  ledStrip.position.y = 0.132;
  steerWheel.add(ledStrip);
  g.add(steerWheel);

  g.userData.cockpitSteer = steerWheel;
  return g;
}

export function animateVehicleRig(vehicleGroup, {
  wheelSpin = 0,
  steer = 0,
  braking = false,
  boosting = false,
  roll = 0,
  pitch = 0,
  bounceY = 0,
  showCockpit = false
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
    bm.emissiveIntensity = braking ? 5.2 : 1.5;
  }
  for (const fl of rig.nitroFlames) {
    fl.visible = boosting;
    if (boosting) {
      fl.scale.set(1, 0.85 + Math.random() * 0.7, 1);
    }
  }
  if (rig.canopyMesh) rig.canopyMesh.visible = !showCockpit;
  if (rig.cockpitRig) {
    rig.cockpitRig.visible = showCockpit;
    if (showCockpit && rig.cockpitRig.userData.cockpitSteer) {
      rig.cockpitRig.userData.cockpitSteer.rotation.z = -steer * 0.78;
    }
  }
}

export async function preloadGlbBatch(paths = []) {
  return Promise.all(paths.map((p) => loadCachedGLTF(p)));
}
