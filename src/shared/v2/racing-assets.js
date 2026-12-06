import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createVehicleMesh } from './three-kit.js';

const _gltfLoader = new GLTFLoader();
const _texLoader = new THREE.TextureLoader();
const _gltfCache = new Map();
const _texCache = new Map();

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
 * Clones a loaded CC0 Kenney GLB car model, wraps front wheels in steering pivots,
 * upgrades body paint to clearcoat PBR, and attaches dynamic headlights/taillights/sparks.
 */
export async function createGltfVehicle(modelRel = 'cars/race-future.glb', {
  scale = 1.78,
  tintHex = null,
  bodyAccent = 0x38bdf8,
  addLights = true,
  fallbackStyle = 'hypercar'
} = {}) {
  const root = new THREE.Group();
  const baseScene = await loadCachedGLTF(modelRel);
  const wheels = [];
  const frontSteerPivots = [];
  const brakeMeshes = [];
  let chassisPivot = null;

  if (baseScene) {
    const model = baseScene.clone(true);
    model.scale.setScalar(scale);
    // Align Kenney +Z forward cleanly inside chassisPivot (we orient root along -tangent or +tangent)
    chassisPivot = new THREE.Group();
    chassisPivot.add(model);
    root.add(chassisPivot);

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.material) {
        const oldMat = obj.material;
        const isBody = /body|spoiler/i.test(obj.name);
        const isWheel = /wheel/i.test(obj.name);
        const newMat = new THREE.MeshPhysicalMaterial({
          map: oldMat.map || null,
          color: (isBody && tintHex != null)
            ? new THREE.Color(tintHex)
            : (isWheel ? new THREE.Color(0x9ca3af) : (oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff))),
          metalness: isBody ? 0.58 : (isWheel ? 0.15 : 0.25),
          roughness: isBody ? 0.22 : (isWheel ? 0.72 : 0.65),
          clearcoat: isBody ? 1.0 : 0.0,
          clearcoatRoughness: 0.08,
          envMapIntensity: isBody ? 0.72 : 0.2
        });
        obj.material = newMat;
      }
      if (/^wheel-/i.test(obj.name)) {
        wheels.push(obj);
      }
    });

    // Reparent front wheels into steering pivots so X spin & Y steer stay gimbal-free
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
  } else {
    chassisPivot = createVehicleMesh({ bodyColor: tintHex ?? 0x06b6d4, accentColor: bodyAccent, style: fallbackStyle });
    chassisPivot.rotation.y = Math.PI;
    root.add(chassisPivot);
  }

  // Headlight emissive lenses + rear LED brake strip + underglow strip (oriented for +Z forward in local space)
  let underglow = null;
  let nitroFlames = [];
  if (addLights) {
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    for (const hx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.08), headMat);
      hl.position.set(hx, 0.56, 2.25);
      chassisPivot.add(hl);
    }
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff1e4d, emissive: 0xff1e4d, emissiveIntensity: 1.8 });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.08), tailMat);
    tail.position.set(0, 0.66, -2.26);
    chassisPivot.add(tail);
    brakeMeshes.push(tailMat);

    underglow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 4.1),
      new THREE.MeshBasicMaterial({ color: bodyAccent, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    underglow.rotation.x = -Math.PI / 2;
    underglow.position.y = 0.04;
    chassisPivot.add(underglow);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    for (const ex of [-0.36, 0.36]) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, 0.36, -2.65);
      flame.visible = false;
      chassisPivot.add(flame);
      nitroFlames.push(flame);
    }
  }

  root.userData.rig = {
    chassisPivot,
    wheels,
    frontSteerPivots,
    brakeMeshes,
    underglow,
    nitroFlames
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
  bounceY = 0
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
    bm.emissiveIntensity = braking ? 4.2 : 1.4;
  }
  for (const fl of rig.nitroFlames) {
    fl.visible = boosting;
    if (boosting) {
      fl.scale.set(1, 0.8 + Math.random() * 0.65, 1);
    }
  }
}

export async function preloadGlbBatch(paths = []) {
  return Promise.all(paths.map((p) => loadCachedGLTF(p)));
}
