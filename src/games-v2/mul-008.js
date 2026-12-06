import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet } from '../shared/v2/three-kit.js';

export class AirHockeyNeon extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD • P2: Arrows (or AI Bot) • First to 3 Goals • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x080c18, fogColor: 0x0f172a, fogDensity: 0.008, skyColor: 0x38bdf8, groundColor: 0x080c18, sunColor: 0xe0f2fe };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const cyberPbr = createPBRTextureSet('cyber', 6, 4);
    const rink = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.5, 13),
      new THREE.MeshPhysicalMaterial({ map: cyberPbr.map, normalMap: cyberPbr.normalMap, color: 0x0f172a, roughness: 0.12, metalness: 0.65, clearcoat: 1.0 })
    );
    rink.position.y = -0.25; rink.receiveShadow = true; scene.add(rink);

    // Neon side rails & goal frames
    const cyanRail = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2 });
    const roseRail = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2 });
    for (const sz of [-6.6, 6.6]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.7, 0.35), cyanRail);
      r.position.set(0, 0.25, sz); scene.add(r);
    }
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 12.6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    centerLine.rotation.x = -Math.PI / 2; centerLine.position.y = 0.02;
    const centerRing = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.9, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    centerRing.rotation.x = -Math.PI / 2; centerRing.position.y = 0.02;
    scene.add(centerLine, centerRing);

    const makeMallet = (mat) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.36, 24), mat);
      base.position.y = 0.18; base.castShadow = true;
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.55, 16), mat);
      knob.position.y = 0.52; knob.castShadow = true;
      g.add(base, knob);
      scene.add(g);
      return g;
    };
    this.m1 = makeMallet(cyanRail);
    this.m2 = makeMallet(roseRail);
    this.puckMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.28, 24),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.2 })
    );
    this.puckMesh.position.y = 0.15; this.puckMesh.castShadow = true;
    scene.add(this.puckMesh);

    this.p1 = { x: -7.5, z: 0 };
    this.p2 = { x: 7.5, z: 0 };
    this.puck = { x: 0, z: 0, vx: -8.5, vz: 4.5 };
    this.s1 = 0; this.s2 = 0;
    camera.position.set(0, 15, 13);
    camera.lookAt(0, 0, 0);
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.x = Math.max(-10, Math.min(-0.8, this.p1.x + mx * 11 * dt));
    this.p1.z = Math.max(-5.5, Math.min(5.5, this.p1.z + mz * 11 * dt));

    const p2z = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2z !== 0) this.p2.z = Math.max(-5.5, Math.min(5.5, this.p2.z + p2z * 11 * dt));
    else this.p2.z += Math.sign(this.puck.z - this.p2.z) * 7.2 * dt;

    this.puck.x += this.puck.vx * dt;
    this.puck.z += this.puck.vz * dt;
    if (this.puck.z < -5.8 || this.puck.z > 5.8) {
      this.puck.vz *= -1;
      this.puck.z = Math.sign(this.puck.z) * 5.8;
      this.fx3d?.spawn(this.puck.x, 0.3, this.puck.z, { count: 10, color: 0x38bdf8, speed: 6 });
    }
    if (Math.hypot(this.puck.x - this.p1.x, this.puck.z - this.p1.z) < 1.55) {
      this.puck.vx = Math.abs(this.puck.vx) + 1.8;
      this.puck.vz += (this.puck.z - this.p1.z) * 2.5;
      this.sound?.score?.();
      this.fx3d?.spawn(this.puck.x, 0.4, this.puck.z, { count: 14, color: 0x38bdf8, speed: 7 });
    }
    if (Math.hypot(this.puck.x - this.p2.x, this.puck.z - this.p2.z) < 1.55) {
      this.puck.vx = -Math.abs(this.puck.vx) - 1.2;
      this.puck.vz += (this.puck.z - this.p2.z) * 2.2;
      this.sound?.click?.();
      this.fx3d?.spawn(this.puck.x, 0.4, this.puck.z, { count: 14, color: 0xf43f5e, speed: 7 });
    }
    if (this.puck.x > 10.8) {
      this.s1++;
      this.fx3d?.spawn(10.5, 0.5, this.puck.z, { count: 24, color: 0x38bdf8, speed: 9 });
      this.puck = { x: 0, z: 0, vx: -8.5, vz: 3.5 };
      this.sound?.collect?.();
    }
    if (this.puck.x < -10.8) {
      this.s2++;
      this.fx3d?.spawn(-10.5, 0.5, this.puck.z, { count: 24, color: 0xf43f5e, speed: 9 });
      this.puck = { x: 0, z: 0, vx: 8.5, vz: -3.5 };
      this.sound?.hit?.();
    }

    this.m1.position.set(this.p1.x, 0, this.p1.z);
    this.m2.position.set(this.p2.x, 0, this.p2.z);
    this.puckMesh.position.set(this.puck.x, 0.15, this.puck.z);
    this.reportScore(this.s1 * 350);
    this.renderHud(`AIR HOCKEY NEON 3D | P1: ${this.s1}/3 | P2/BOT: ${this.s2}/3`);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 scored 3 goals!');
  }
}
export default AirHockeyNeon;
