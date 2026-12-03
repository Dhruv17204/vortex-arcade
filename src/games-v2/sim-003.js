import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class OrbitalHabitat2150 extends BaseThreeGame {
  getControls() {
    return '1: Boost O2 Scrubber • 2: Hydroponics Harvest • 3: Solar Array Align • E: Repair Meteor Breach • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x020617, fogColor: 0x020617, fogDensity: 0.004, skyColor: 0x1e293b, groundColor: 0x0f172a, sunColor: 0xe0f2fe };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const sg = new THREE.BufferGeometry();
    const pos = new Float32Array(500 * 3);
    for (let i = 0; i < 1500; i++) pos[i] = (Math.random() - 0.5) * 140;
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.4 })));

    const cyberTex = createSurfaceTexture('cyber', 8, 2);
    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(6, 1.15, 16, 48),
      new THREE.MeshStandardMaterial({ map: cyberTex, color: 0x94a3b8, metalness: 0.65, roughness: 0.3 })
    );
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.55, roughness: 0.2 });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.8, 0.14), solarMat);
    wingL.position.x = -9.5;
    const wingR = wingL.clone(); wingR.position.x = 9.5;
    scene.add(this.ring, wingL, wingR);

    this.core = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 4.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.7 })
    );
    scene.add(this.core);
    this.o2 = 85; this.power = 80; this.food = 75; this.hull = 100;
    this.breach = false; this.elapsed = 0; this.meteorTimer = 4;
    camera.position.set(0, 7, 15);
    camera.lookAt(0, 0, 0);
  }
  update(dt) {
    this.ring.rotation.z += dt * 0.45;
    this.elapsed += dt;
    this.meteorTimer -= dt;
    if (this.meteorTimer <= 0) {
      this.meteorTimer = 7;
      this.breach = true;
      this.hull = Math.max(0, this.hull - 18);
      this.fx3d?.spawn(0, 0, 0, { count: 16, color: 0xef4444, speed: 9 });
      this.sound?.hit?.();
    }
    if (this.input.consumePress('Digit1')) { this.o2 = Math.min(100, this.o2 + 18); this.power = Math.max(0, this.power - 8); this.fx3d?.spawn(0, 1, 0, { count: 10, color: 0x38bdf8, speed: 6 }); this.sound?.click?.(); }
    if (this.input.consumePress('Digit2')) { this.food = Math.min(100, this.food + 18); this.o2 = Math.max(0, this.o2 - 5); this.fx3d?.spawn(0, 1, 0, { count: 10, color: 0x4ade80, speed: 6 }); this.sound?.collect?.(); }
    if (this.input.consumePress('Digit3')) { this.power = Math.min(100, this.power + 22); this.fx3d?.spawn(0, 1, 0, { count: 10, color: 0xfacc15, speed: 6 }); this.sound?.score?.(); }
    if (this.input.consumePress('KeyE')) { this.breach = false; this.hull = Math.min(100, this.hull + 20); this.fx3d?.spawn(0, 0, 0, { count: 14, color: 0x4ade80, speed: 8 }); this.sound?.collect?.(); }

    this.o2 -= (this.breach ? 4.5 : 2.0) * dt;
    this.power -= 1.8 * dt;
    this.food -= 1.6 * dt;
    this.core.material.emissive.setHex(this.breach ? 0xef4444 : 0x0369a1);

    this.reportScore(Math.round(this.elapsed * 25 + this.hull));
    this.renderHud(`ORBITAL 2150 | O2:${Math.round(this.o2)}% PWR:${Math.round(this.power)}% FOOD:${Math.round(this.food)}% HULL:${Math.round(this.hull)}%${this.breach ? ' [BREACH! E]' : ''}`);
    if (this.o2 <= 0 || this.power <= 0 || this.food <= 0 || this.hull <= 0) {
      this.failGame('Habitat life support failed!'); return;
    }
    if (this.elapsed >= 25) this.finishStage(this.hull >= 80 ? 3 : 2);
  }
}
export default OrbitalHabitat2150;
