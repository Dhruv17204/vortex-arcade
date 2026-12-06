import * as THREE from 'three';
import { loadCachedGLTF, loadCachedTexture } from './racing-assets.js';

/**
 * Procedural + CC0 GLB curved & elevated 3D highway track builder powered by CatmullRomCurve3.
 */
export function createStageSplinePoints(stageIndex = 1, totalLength = 2400) {
  const numPts = 28;
  const pts = [];
  const seed = stageIndex * 1.37;
  const ampX = 28 + (stageIndex % 5) * 18;
  const ampY = (stageIndex >= 6 && stageIndex <= 10) || stageIndex >= 26 ? 18 : 8 + (stageIndex % 4) * 3;
  const freq1 = 2.0 + (stageIndex % 3) * 0.65;
  const freq2 = 3.5 + (stageIndex % 4) * 0.5;

  let z = 0;
  const stepZ = totalLength / (numPts - 1);
  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    // Keep start & finish straight for clean grid launch & finish gate
    const env = Math.sin(t * Math.PI);
    const x = env * (Math.sin(t * Math.PI * freq1 + seed) * ampX + Math.cos(t * Math.PI * freq2 + seed * 0.5) * (ampX * 0.45));
    // Bridge hill bulge + coastal elevation undulation
    const bridgeBump = Math.exp(-Math.pow((t - 0.48) / 0.14, 2)) * ampY;
    const hill = env * (Math.sin(t * Math.PI * 3 + seed) * 3.5 + bridgeBump);
    pts.push(new THREE.Vector3(x, Math.max(0, hill), z));
    z -= stepZ;
  }
  return pts;
}

export class SplineTrack {
  constructor(points, { roadWidth = 18, segments = 320 } = {}) {
    this.curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.45);
    this.roadWidth = roadWidth;
    this.segments = segments;
    this.totalLength = this.curve.getLength();

    // Pre-sample lookup table for O(1) physics & AI frame queries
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
      // Signed horizontal curvature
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

  getMinimapPoints(steps = 48) {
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
  bridgeStart = 0.36,
  bridgeEnd = 0.6,
  tunnelStart = 0.68,
  tunnelEnd = 0.82
} = {}) {
  const group = new THREE.Group();
  const N = spline.segments;
  const hw = spline.roadWidth * 0.5;

  // Build ribbon vertex attributes (road deck + raised curb edges)
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= N; i++) {
    const s = spline.samples[i];
    const bank = THREE.MathUtils.clamp(-s.curvature * 0.12, -0.14, 0.14);
    const rightTilted = s.right.clone();
    rightTilted.y += bank;
    rightTilted.normalize();

    const pL = s.pos.clone().addScaledVector(rightTilted, -hw);
    const pR = s.pos.clone().addScaledVector(rightTilted, hw);
    const nrm = new THREE.Vector3().crossVectors(rightTilted, s.tangent).normalize();

    positions.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
    normals.push(nrm.x, nrm.y, nrm.z, nrm.x, nrm.y, nrm.z);
    const vCoord = (i / N) * (spline.totalLength / 22);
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

  // Poly Haven CC0 1K Asphalt PBR Maps + overlaid crisp road lane dashes canvas
  const asphaltDiff = loadCachedTexture('asphalt_diff_1k.jpg', { isColor: true, repeatX: 2, repeatY: 1 });
  const asphaltNor = loadCachedTexture('asphalt_nor_1k.jpg', { isColor: false, repeatX: 2, repeatY: 1 });
  const asphaltRough = loadCachedTexture('asphalt_rough_1k.jpg', { isColor: false, repeatX: 2, repeatY: 1 });

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltDiff,
    normalMap: asphaltNor,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: asphaltRough,
    roughness: isRain ? 0.22 : 0.72,
    metalness: isRain ? 0.35 : 0.1
  });

  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Crisp 4-Lane Dashed Markings & Coral/White Curbs built as elevated ribbons
  const stripPositions = [];
  const stripIndices = [];
  const laneOffsets = [-hw + 0.35, -hw * 0.5, 0, hw * 0.5, hw - 0.35];
  let vOff = 0;

  for (let lIdx = 0; lIdx < laneOffsets.length; lIdx++) {
    const ox = laneOffsets[lIdx];
    const isEdge = lIdx === 0 || lIdx === laneOffsets.length - 1;
    const sw = isEdge ? 0.32 : 0.16;
    for (let i = 0; i < N; i++) {
      if (!isEdge && (i % 4 >= 2)) continue;
      const s0 = spline.samples[i];
      const s1 = spline.samples[i + 1];
      const c0L = s0.pos.clone().addScaledVector(s0.right, ox - sw);
      const c0R = s0.pos.clone().addScaledVector(s0.right, ox + sw);
      const c1L = s1.pos.clone().addScaledVector(s1.right, ox - sw);
      const c1R = s1.pos.clone().addScaledVector(s1.right, ox + sw);
      stripPositions.push(
        c0L.x, c0L.y + 0.04, c0L.z,
        c0R.x, c0R.y + 0.04, c0R.z,
        c1L.x, c1L.y + 0.04, c1L.z,
        c1R.x, c1R.y + 0.04, c1R.z
      );
      stripIndices.push(vOff, vOff + 1, vOff + 2, vOff + 1, vOff + 3, vOff + 2);
      vOff += 4;
    }
  }
  const laneGeo = new THREE.BufferGeometry();
  laneGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripPositions, 3));
  laneGeo.setIndex(stripIndices);
  const laneMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  group.add(new THREE.Mesh(laneGeo, laneMat));

  // Continuous Metallic Side Guardrails
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.32 });
  for (const side of [-1, 1]) {
    const rPos = [];
    const rIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = spline.samples[i];
      const p = s.pos.clone().addScaledVector(s.right, side * (hw + 0.65));
      rPos.push(p.x, p.y, p.z, p.x, p.y + 0.9, p.z);
      if (i < N) {
        const b = i * 2;
        rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    rGeo.setIndex(rIdx);
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ color: side === -1 ? 0x38bdf8 : 0xf97316, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }));
    group.add(rMesh);
  }

  // Suspension Bridge Pylons + Harp Cables
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.3 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (const uPylon of [bridgeStart + 0.06, bridgeEnd - 0.06]) {
    const s = spline.sampleAt(uPylon * spline.totalLength);
    for (const side of [-1, 1]) {
      const base = s.pos.clone().addScaledVector(s.right, side * (hw + 1.8));
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.6, 36, 1.8), pylonMat);
      tower.position.set(base.x, base.y + 12, base.z);
      tower.castShadow = true;
      group.add(tower);

      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 4, 1.4, 1.4), pylonMat);
      crossbar.position.set(s.pos.x, s.pos.y + 26, s.pos.z);
      crossbar.lookAt(crossbar.position.clone().add(s.tangent));
      group.add(crossbar);

      for (let c = 1; c <= 5; c++) {
        const span = c * 18;
        for (const dir of [-1, 1]) {
          const anchor = spline.sampleAt(uPylon * spline.totalLength + dir * span);
          const aPos = anchor.pos.clone().addScaledVector(anchor.right, side * (hw + 0.8));
          const topPos = new THREE.Vector3(base.x, base.y + 28 - c * 2.2, base.z);
          const cableLen = topPos.distanceTo(aPos);
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, cableLen, 5), cableMat);
          cable.position.copy(topPos).lerp(aPos, 0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aPos.clone().sub(topPos).normalize());
          group.add(cable);
        }
      }
    }
  }

  // Illuminated Coastal Tunnel Ribs (shared geometry across every arch & light bar)
  const tunnelArchGeo = new THREE.TorusGeometry(hw + 1.6, 0.65, 8, 20, Math.PI);
  const tunnelArchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xffb36d });
  const lampGeo = new THREE.BoxGeometry(3.2, 0.22, 1.2);
  const startIdx = Math.floor(tunnelStart * N);
  const endIdx = Math.floor(tunnelEnd * N);
  for (let i = startIdx; i <= endIdx; i += 2) {
    const s = spline.samples[i];
    const arch = new THREE.Mesh(tunnelArchGeo, tunnelArchMat);
    arch.position.copy(s.pos);
    arch.lookAt(s.pos.clone().add(s.tangent));
    group.add(arch);

    const lamp = new THREE.Mesh(lampGeo, lightStripMat);
    lamp.position.copy(s.pos).add(new THREE.Vector3(0, hw + 0.5, 0));
    lamp.lookAt(lamp.position.clone().add(s.tangent));
    group.add(lamp);
  }

  // Left Coastal Beach Ribbon (-hw..-36m tapering down) + Right Urban Park Embankment (+hw..+190m)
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
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colorHex, roughness: rough, metalness: 0.05 }));
    m.receiveShadow = true;
    return m;
  };

  group.add(makeSideRibbon(-hw - 0.5, -hw - 16, -0.05, -2.6, 0xd6b888, 0.92)); // Coastal promenade sand bank
  group.add(makeSideRibbon(hw + 0.5, hw + 14, -0.04, -0.08, 0x334155, 0.85));  // City sidewalk apron
  group.add(makeSideRibbon(hw + 14, hw + 220, -0.08, -1.2, 0x1e293b, 0.92));  // Continuous urban ground

  // Shimmering Bay Ocean stretching out from shoreline (single-pass PBR for high fillrate FPS)
  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.16,
    metalness: 0.58,
    envMapIntensity: 0.72
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(1600, spline.totalLength + 1200), bayMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-420, -2.5, -spline.totalLength * 0.5);
  group.add(ocean);

  scene.add(group);

  // Async populate CC0 Kenney 3D Skyscrapers, Palms, Streetlights, Grandstands & Finish Gantry
  populateKenneyEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd });

  return { group, roadMat, ocean, railMat };
}

async function populateKenneyEnvironment(group, spline, { bridgeStart, bridgeEnd, tunnelStart, tunnelEnd }) {
  const [skyA, skyB, skyC, skyD, palm, treeD, stand, lightPost, overhead, flagCheck] = await Promise.all([
    loadCachedGLTF('city/skyscraper-a.glb'),
    loadCachedGLTF('city/skyscraper-b.glb'),
    loadCachedGLTF('city/skyscraper-c.glb'),
    loadCachedGLTF('city/skyscraper-d.glb'),
    loadCachedGLTF('nature/tree_palm.glb'),
    loadCachedGLTF('nature/tree_detailed.glb'),
    loadCachedGLTF('racing/grandStandCovered.glb'),
    loadCachedGLTF('racing/lightPostModern.glb'),
    loadCachedGLTF('racing/overhead.glb'),
    loadCachedGLTF('racing/flagCheckers.glb')
  ]);

  const skyscrapers = [skyA, skyB, skyC, skyD].filter(Boolean);
  for (const proto of skyscrapers) {
    proto.traverse((m) => {
      if (m.isMesh && m.material && !m.material.userData.__tuned) {
        m.material.roughness = 0.65;
        m.material.metalness = 0.15;
        m.material.envMapIntensity = 0.16;
        m.material.userData.__tuned = true;
      }
    });
  }
  if (stand) {
    stand.traverse((m) => {
      if (m.isMesh && m.material && !m.material.userData.__tuned) {
        m.material.envMapIntensity = 0.18;
        m.material.userData.__tuned = true;
      }
    });
  }
  const hw = spline.roadWidth * 0.5;

  // Start & Finish Overhead Gantries (centered via Box3 so legs span outside ±9m highway) + Checkered Flags
  for (const distPos of [48, spline.totalLength - 18]) {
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
      const sx = (hw * 2 + 4.5) / span;
      pivot.scale.set(sx, 11, 8);
      pivot.position.copy(s.pos);
      pivot.lookAt(s.pos.clone().add(s.tangent));
      group.add(pivot);
    }
    if (flagCheck) {
      for (const side of [-1, 1]) {
        const f = flagCheck.clone(true);
        f.scale.setScalar(5.5);
        f.position.copy(s.pos).addScaledVector(s.right, side * (hw + 2.2));
        group.add(f);
      }
    }
  }

  // Roadside Skyscrapers, Grandstands, Coastal Palms & Modern Light Posts along the spline
  for (let d = 70; d < spline.totalLength - 40; d += 85) {
    const u = d / spline.totalLength;
    const inTunnel = u >= tunnelStart && u <= tunnelEnd;
    if (inTunnel) continue;

    const s = spline.sampleAt(d);
    const inBridge = u >= bridgeStart && u <= bridgeEnd;

    if (lightPost) {
      for (const side of [-1, 1]) {
        const lp = lightPost.clone(true);
        lp.scale.setScalar(5.5);
        lp.position.copy(s.pos).addScaledVector(s.right, side * (hw + 1.5));
        lp.lookAt(lp.position.clone().add(s.tangent));
        group.add(lp);
      }
    }

    if (inBridge) continue;

    // Right side: City Skyline Towers & Covered Grandstands with shared prototype materials
    if (skyscrapers.length > 0 && d % 170 < 86) {
      const sky = skyscrapers[Math.floor(d / 85) % skyscrapers.length].clone(true);
      const scl = 10 + ((d * 7) % 8);
      sky.scale.set(scl * 0.85, scl * 1.15, scl * 0.85);
      sky.position.copy(s.pos).addScaledVector(s.right, hw + 22 + (d % 10));
      sky.position.y -= 0.15;
      sky.lookAt(s.pos.x, sky.position.y, s.pos.z);
      group.add(sky);
    } else if (stand) {
      const st = stand.clone(true);
      st.scale.setScalar(6.2);
      st.position.copy(s.pos).addScaledVector(s.right, hw + 13);
      st.position.y -= 0.05;
      st.lookAt(s.pos.x, st.position.y, s.pos.z);
      group.add(st);
    }

    // Left / Bay Side: Coastal Palms & Detailed Trees
    const treeSrc = (u < 0.36 ? palm : treeD) || palm || treeD;
    if (treeSrc) {
      const tr = treeSrc.clone(true);
      tr.scale.setScalar(4.8);
      tr.position.copy(s.pos).addScaledVector(s.right, -(hw + 4.2));
      tr.position.y -= 0.35;
      tr.rotation.y = d * 0.3;
      group.add(tr);
    }
  }
}
