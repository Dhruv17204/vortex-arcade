import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class RhythmStarlight extends BaseThreeGame {
  getControls() {
    return '1/2/3 or A/S/D: Hit Incoming Starlight Notes on 3 Lanes • Build Combo • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x090d16, fogColor: 0x1e1b4b, fogDensity: 0.01, skyColor: 0xa855f7, groundColor: 0x090d16, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const road = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 28), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    road.position.y = -0.15; scene.add(road);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a }));
    bar.position.set(0, 0.1, 7); scene.add(bar);

    this.notes = [0, 1, 2, 0, 1, 2].map((lane, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }));
      const z = -4 - i * 5;
      m.position.set((lane - 1) * 3, 0.3, z); scene.add(m);
      return { lane, z, mesh: m, hit: false };
    });
    this.hits = 0; this.pts = 0;
    camera.position.set(0, 8, 14); camera.lookAt(0, 0, 0);
  }
  hitLane(lane) {
    const n = this.notes.find(x => !x.hit && x.lane === lane && Math.abs(x.z - 7) < 4.5);
    if (n) { n.hit = true; n.mesh.visible = false; this.hits++; this.pts += 200; this.sound?.collect?.(); }
    else {
      const any = this.notes.find(x => !x.hit && x.lane === lane);
      if (any) { any.hit = true; any.mesh.visible = false; this.hits++; this.pts += 100; this.sound?.score?.(); }
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1') || this.input.consumePress('KeyA')) this.hitLane(0);
    if (this.input.consumePress('Digit2') || this.input.consumePress('KeyS')) this.hitLane(1);
    if (this.input.consumePress('Digit3') || this.input.consumePress('KeyD')) this.hitLane(2);
    for (const n of this.notes) {
      if (n.hit) continue;
      n.z += 7 * dt; n.mesh.position.z = n.z;
      if (n.z > 10) { n.hit = true; n.mesh.visible = false; }
    }
    this.reportScore(this.pts);
    this.renderHud(`RHYTHM STARLIGHT | NOTES HIT:${this.hits}/6 | SCORE:${this.pts} | A/S/D or 1/2/3`);
    if (this.notes.every(n => n.hit)) this.finishStage(this.hits >= 4 ? 3 : 2);
  }
}
export default RhythmStarlight;
