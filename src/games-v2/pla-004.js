import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class KitsuneExpress extends BaseThreeGame {
  getControls() {
    return 'A/D: Switch Rails • Space: Jump • Shift: Fox-Spirit Dash • Collect Spirit Orbs • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x1e1b4b, fogColor: 0x312e81, fogDensity: 0.006, skyColor: 0xf472b6, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.lane = 0; this.z = 0; this.y = 0; this.vy = 0; this.speed = 36; this.orbs = 0;
    for (const rx of [-4, 0, 4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 1800), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      rail.position.set(rx, 0, -900); scene.add(rail);
    }
    this.orbList = Array.from({ length: 12 }, (_, i) => {
      const lx = [-4, 0, 4][i % 3]; const lz = -90 - i * 110;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2 }));
      m.position.set(lx, 1.4, lz); scene.add(m); return { mesh: m, x: lx, z: lz, taken: false };
    });
    this.fox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 2.0), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    scene.add(this.fox); camera.position.set(0, 5, 10);
  }
  update(dt) {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.lane = Math.max(-1, this.lane - 1);
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.lane = Math.min(1, this.lane + 1);
    if (this.input.consumePress('Space') && this.y <= 0.1) { this.vy = 11; if (this.sound?.jump) this.sound.jump(); }
    this.vy -= 26 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (this.y === 0) this.vy = 0;
    const dash = this.input.anyDown(['ShiftLeft', 'ShiftRight']) ? 1.4 : 1.0;
    this.z -= this.speed * dash * dt;
    const px = this.lane * 4;
    this.fox.position.set(px, this.y + 0.7, this.z);
    for (const o of this.orbList) {
      if (!o.taken && Math.abs(o.z - this.z) < 4 && Math.abs(o.x - px) < 1.8) { o.taken = true; o.mesh.visible = false; this.orbs++; if (this.sound?.score) this.sound.score(); }
    }
    this.ctx3d.camera.position.set(px * 0.6, 5 + this.y * 0.4, this.z + 10);
    this.ctx3d.camera.lookAt(px * 0.8, 1.2, this.z - 16);
    this.reportScore(Math.abs(this.z) * 0.4 + this.orbs * 200);
    if (Math.abs(this.z) >= 1400) this.finishStage(3);
  }
  renderHud() {
    this.hud.update({ topLeft: `<div style="font-size:11px;color:#f472b6;">KITSUNE EXPRESS</div><div style="font-size:18px;font-weight:800;">ORBS ${this.orbs}/12</div>`, topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / 1400) * 100))}% RAIL`, topRight: `<div style="font-size:11px;color:#facc15;">SCORE ${this.score}</div>`, bottomLeft: `A/D: Rails • Space: Jump • Shift: Fox Dash`, bottomRight: ``, bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : '' });
  }
}
export default KitsuneExpress;
