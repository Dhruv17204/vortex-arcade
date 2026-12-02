import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class ZenithPinball3D extends BaseThreeGame {
  getControls() {
    return 'A/D or Left/Right: Flippers • Space: Launch Plunger • Hit Neon Bumpers • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x090d16, fogColor: 0x1e1b4b, fogDensity: 0.008, skyColor: 0x38bdf8, groundColor: 0x090d16, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const table = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 22), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    table.position.y = -0.25; scene.add(table);
    this.bumpers = [-3, 0, 3].map((x, i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 16), new THREE.MeshStandardMaterial({ color: i === 1 ? 0xfacc15 : 0xf43f5e, emissive: 0x7f1d1d }));
      m.position.set(x, 0.5, -4 + (i % 2) * 3); scene.add(m);
      return { x, z: -4 + (i % 2) * 3, mesh: m };
    });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.2 }));
    scene.add(this.ball);
    this.bx = 0; this.bz = 8; this.vx = 0; this.vz = 0; this.launched = false;
    this.flipL = 0; this.flipR = 0; this.pts = 0;
    camera.position.set(0, 16, 16); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    if (this.input.consumePress('Space') && !this.launched) { this.launched = true; this.vz = -18; this.vx = 3.5; this.sound?.jump?.(); }
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) { this.flipL = 0.25; this.sound?.click?.(); }
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) { this.flipR = 0.25; this.sound?.click?.(); }
    if (this.flipL > 0) this.flipL -= dt;
    if (this.flipR > 0) this.flipR -= dt;
    if (this.launched) {
      this.vz += 9 * dt;
      this.bx += this.vx * dt; this.bz += this.vz * dt;
      if (this.bx < -6.2 || this.bx > 6.2) { this.vx *= -1; this.bx = Math.sign(this.bx) * 6.2; }
      if (this.bz < -10) { this.vz = Math.abs(this.vz); this.bz = -10; }
      for (const b of this.bumpers) {
        if (Math.hypot(this.bx - b.x, this.bz - b.z) < 1.8) {
          this.vz = -14; this.vx += (this.bx - b.x) * 4; this.pts += 150; this.sound?.score?.();
        }
      }
      if (this.bz > 7.5 && (this.flipL > 0 || this.flipR > 0)) { this.vz = -18; this.pts += 100; this.sound?.collect?.(); }
      if (this.bz > 10.5) { this.launched = false; this.bx = 0; this.bz = 8; this.vx = 0; this.vz = 0; }
    }
    this.ball.position.set(this.bx, 0.6, this.bz);
    this.reportScore(this.pts);
    this.renderHud(`ZENITH PINBALL 3D | SCORE:${this.pts}/600 | SPACE: LAUNCH | A/D: FLIPPERS`);
    if (this.pts >= 600) this.finishStage(3);
  }
}
export default ZenithPinball3D;
