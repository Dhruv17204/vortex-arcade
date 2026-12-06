import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet, buildCitySkyline } from '../shared/v2/three-kit.js';

export class ZenithPinball3D extends BaseThreeGame {
  getControls() {
    return 'A/D or Left/Right: Flippers • Space: Launch Plunger • Hit Neon Bumpers • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x090d16, fogColor: 0x1e1b4b, fogDensity: 0.008, skyColor: 0x38bdf8, groundColor: 0x090d16, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const cyberPbr = createPBRTextureSet('cyber', 4, 6);
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.5, 22),
      new THREE.MeshPhysicalMaterial({ map: cyberPbr.map, normalMap: cyberPbr.normalMap, roughnessMap: cyberPbr.roughnessMap, color: 0x1e293b, roughness: 0.22, metalness: 0.55, clearcoat: 0.9 })
    );
    table.position.y = -0.25; table.receiveShadow = true; scene.add(table);
    buildCitySkyline(scene, { count: 24, minRadius: 34, maxRadius: 72, neon: true, corridorHalfWidth: 16 });
    // Arcade cabinet side rails & backglass arch
    const railMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.25 });
    for (const sx of [-7.1, 7.1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 22.4), railMat);
      rail.position.set(sx, 0.4, 0); scene.add(rail);
    }
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.8, 0.6), railMat);
    backWall.position.set(0, 0.6, -11); scene.add(backWall);
    // Visible 3D flippers
    const flipMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.3, roughness: 0.25 });
    this.paddleL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 0.5), flipMat);
    this.paddleR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 0.5), flipMat);
    this.paddleL.position.set(-2.3, 0.35, 8.2);
    this.paddleR.position.set(2.3, 0.35, 8.2);
    scene.add(this.paddleL, this.paddleR);
    this.bumpers = [-3, 0, 3].map((x, i) => {
      const m = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 1.0, 20), new THREE.MeshStandardMaterial({ color: i === 1 ? 0xfacc15 : 0xf43f5e, emissive: i === 1 ? 0xca8a04 : 0x7f1d1d, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.25 }));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 8, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.6 }));
      halo.rotation.x = Math.PI / 2; halo.position.y = 0.5;
      m.add(cap, halo);
      m.position.set(x, 0.5, -4 + (i % 2) * 3); scene.add(m);
      return { x, z: -4 + (i % 2) * 3, mesh: m };
    });
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, metalness: 0.95, roughness: 0.06, clearcoat: 1.0 })
    );
    this.ball.castShadow = true;
    scene.add(this.ball);
    this.bx = 0; this.bz = 8; this.vx = 0; this.vz = 0; this.launched = false;
    this.flipL = 0; this.flipR = 0; this.pts = 0;
    camera.position.set(0, 16, 16); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    if (this.input.consumePress('Space') && !this.launched) {
      this.launched = true; this.vz = -18; this.vx = 3.5; this.sound?.jump?.();
      this.fx3d?.spawn(this.bx, 0.8, this.bz, { count: 14, color: 0x38bdf8, speed: 6 });
    }
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) { this.flipL = 0.25; this.sound?.click?.(); }
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) { this.flipR = 0.25; this.sound?.click?.(); }
    if (this.flipL > 0) this.flipL -= dt;
    if (this.flipR > 0) this.flipR -= dt;
    this.paddleL.rotation.y = this.flipL > 0 ? 0.55 : -0.35;
    this.paddleR.rotation.y = this.flipR > 0 ? -0.55 : 0.35;
    if (this.launched) {
      this.vz += 9 * dt;
      this.bx += this.vx * dt; this.bz += this.vz * dt;
      if (this.bx < -6.2 || this.bx > 6.2) { this.vx *= -1; this.bx = Math.sign(this.bx) * 6.2; }
      if (this.bz < -10) { this.vz = Math.abs(this.vz); this.bz = -10; }
      for (const b of this.bumpers) {
        if (Math.hypot(this.bx - b.x, this.bz - b.z) < 1.8) {
          this.vz = -14; this.vx += (this.bx - b.x) * 4; this.pts += 150; this.sound?.score?.();
          this.fx3d?.spawn(b.x, 1.1, b.z, { count: 16, color: 0xfacc15, speed: 7 });
        }
      }
      if (this.bz > 7.5 && (this.flipL > 0 || this.flipR > 0)) {
        this.vz = -18; this.pts += 100; this.sound?.collect?.();
        this.fx3d?.spawn(this.bx, 0.8, 7.8, { count: 12, color: 0x38bdf8, speed: 6 });
      }
      if (this.bz > 10.5) { this.launched = false; this.bx = 0; this.bz = 8; this.vx = 0; this.vz = 0; }
    }
    this.ball.position.set(this.bx, 0.6, this.bz);
    this.reportScore(this.pts);
    this.renderHud(`ZENITH PINBALL 3D | SCORE:${this.pts}/600 | SPACE: LAUNCH | A/D: FLIPPERS`);
    if (this.pts >= 600) this.finishStage(3);
  }
}
export default ZenithPinball3D;
