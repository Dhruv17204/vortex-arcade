import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class RhythmStarlight extends BaseThreeGame {
  getControls() {
    return '1/2/3 or A/S/D: Hit Incoming Starlight Notes on 3 Lanes • Build Combo • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x090d16, fogColor: 0x1e1b4b, fogDensity: 0.01, skyColor: 0xa855f7, groundColor: 0x090d16, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const cyberTex = createSurfaceTexture('cyber', 3, 8);
    const road = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.3, 30), new THREE.MeshStandardMaterial({ map: cyberTex, color: 0x1e293b, roughness: 0.35 }));
    road.position.y = -0.15; scene.add(road);
    // Neon lane dividers & receptor pads
    for (const lx of [-1.5, 1.5]) {
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 30), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.6 }));
      div.position.set(lx, 0.05, 0); scene.add(div);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.18, 0.7), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.8 }));
    bar.position.set(0, 0.1, 7); scene.add(bar);
    const padCols = [0x38bdf8, 0xa855f7, 0xfacc15];
    for (let i = 0; i < 3; i++) {
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 20), new THREE.MeshStandardMaterial({ color: padCols[i], emissive: padCols[i], emissiveIntensity: 0.7 }));
      pad.rotation.x = Math.PI / 2; pad.position.set((i - 1) * 3, 0.15, 7); scene.add(pad);
    }

    this.notes = [0, 1, 2, 0, 1, 2].map((lane, i) => {
      const col = padCols[lane];
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.2 }));
      const z = -4 - i * 5;
      m.position.set((lane - 1) * 3, 0.65, z); scene.add(m);
      return { lane, z, mesh: m, hit: false };
    });
    this.hits = 0; this.pts = 0; this.t = 0;
    camera.position.set(0, 8, 14); camera.lookAt(0, 0, 0);
  }
  hitLane(lane) {
    const n = this.notes.find(x => !x.hit && x.lane === lane && Math.abs(x.z - 7) < 4.5);
    if (n) {
      n.hit = true; n.mesh.visible = false; this.hits++; this.pts += 200; this.sound?.collect?.();
      this.fx3d?.spawn((lane - 1) * 3, 0.8, 7, { count: 18, color: 0x22c55e, speed: 7 });
    } else {
      const any = this.notes.find(x => !x.hit && x.lane === lane);
      if (any) {
        any.hit = true; any.mesh.visible = false; this.hits++; this.pts += 100; this.sound?.score?.();
        this.fx3d?.spawn((lane - 1) * 3, 0.8, any.z, { count: 14, color: 0x38bdf8, speed: 6 });
      }
    }
  }
  update(dt) {
    this.t += dt;
    if (this.input.consumePress('Digit1') || this.input.consumePress('KeyA')) this.hitLane(0);
    if (this.input.consumePress('Digit2') || this.input.consumePress('KeyS')) this.hitLane(1);
    if (this.input.consumePress('Digit3') || this.input.consumePress('KeyD')) this.hitLane(2);
    for (const n of this.notes) {
      if (n.hit) continue;
      n.z += 7 * dt; n.mesh.position.z = n.z; n.mesh.rotation.y = this.t * 3;
      if (n.z > 10) { n.hit = true; n.mesh.visible = false; }
    }
    this.reportScore(this.pts);
    this.renderHud(`RHYTHM STARLIGHT | NOTES HIT:${this.hits}/6 | SCORE:${this.pts} | A/S/D or 1/2/3`);
    if (this.notes.every(n => n.hit)) this.finishStage(this.hits >= 4 ? 3 : 2);
  }
}
export default RhythmStarlight;
