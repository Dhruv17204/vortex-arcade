import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet, createArticulatedCharacter, animateCharacter, buildFloatingClouds } from '../shared/v2/three-kit.js';

export class CrownboundRoyale extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Dash) • P2: Arrows (or AI Bot) • Hold Crown 10s • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x1e1b4b, fogColor: 0x312e81, fogDensity: 0.008, skyColor: 0x818cf8, groundColor: 0x1e1b4b, sunColor: 0xfef08a };
  }
  _buildChallenger(color, trimColor) {
    return createArticulatedCharacter({
      primaryColor: color,
      secondaryColor: 0x1e293b,
      accentColor: trimColor,
      weapon: 'sword',
      hasCape: true,
      scale: 0.95
    });
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const stonePbr = createPBRTextureSet('stone', 4, 4);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 12.6, 1.2, 48),
      new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, roughnessMap: stonePbr.roughnessMap, color: 0x64748b, roughness: 0.72 })
    );
    floor.position.y = -0.6; floor.receiveShadow = true; scene.add(floor);
    buildFloatingClouds(scene, { count: 10, radius: 55, yMin: -5, yMax: 14 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(11.4, 12.0, 48), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 1.2, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    // Decorative arena pillars
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 3.2, 12), new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, color: 0x475569 }));
      col.position.set(Math.cos(a) * 11.2, 1.6, Math.sin(a) * 11.2);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8 }));
      orb.position.set(Math.cos(a) * 11.2, 3.4, Math.sin(a) * 11.2);
      scene.add(col, orb);
    }
    this.p1 = { x: -5, z: 0, mesh: this._buildChallenger(0x0284c7, 0x38bdf8) };
    this.p2 = { x: 5, z: 0, mesh: this._buildChallenger(0xe11d48, 0xfda4af) };
    this.crown = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.2 }));
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 8, 20), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.5 }));
    halo.rotation.x = Math.PI / 2;
    this.crown.add(gem, halo);
    this.crown.position.set(0, 1.35, 0);
    scene.add(this.p1.mesh, this.p2.mesh, this.crown);
    this.holder = 0; this.p1Time = 0; this.p2Time = 0; this.dashCd = 0; this.t = 0;
    camera.position.set(0, 14, 15); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    this.t += dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    const p1x = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const p1z = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    const spd = (this.input.consumePress('Space') && this.dashCd <= 0) ? (this.dashCd = 1, this.fx3d?.spawn(this.p1.x, 0.8, this.p1.z, { count: 14, color: 0x38bdf8, speed: 6 }), 32) : 9;
    this.p1.x = Math.max(-10, Math.min(10, this.p1.x + p1x * spd * dt));
    this.p1.z = Math.max(-10, Math.min(10, this.p1.z + p1z * spd * dt));

    const p2x = (this.input.anyDown(['ArrowRight']) ? 1 : 0) - (this.input.anyDown(['ArrowLeft']) ? 1 : 0);
    const p2z = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2x !== 0 || p2z !== 0) {
      this.p2.x = Math.max(-10, Math.min(10, this.p2.x + p2x * 8.5 * dt));
      this.p2.z = Math.max(-10, Math.min(10, this.p2.z + p2z * 8.5 * dt));
    } else {
      const tx = this.holder === 1 ? this.p1.x : 0; const tz = this.holder === 1 ? this.p1.z : 0;
      this.p2.x += Math.sign(tx - this.p2.x) * 4.5 * dt;
      this.p2.z += Math.sign(tz - this.p2.z) * 4.5 * dt;
    }

    this.p1.mesh.position.set(this.p1.x, 0, this.p1.z);
    if (p1x !== 0 || p1z !== 0) this.p1.mesh.rotation.y = Math.atan2(p1x, p1z);
    animateCharacter(this.p1.mesh, { time: this.t, speed: Math.hypot(p1x, p1z) * spd, grounded: true });
    this.p2.mesh.position.set(this.p2.x, 0, this.p2.z);
    animateCharacter(this.p2.mesh, { time: this.t + 1.5, speed: 6, grounded: true });
    this.crown.rotation.y = this.t * 2.4;
    if (this.holder === 0) {
      this.crown.position.y = 1.35 + Math.sin(this.t * 3.5) * 0.2;
      if (Math.hypot(this.p1.x, this.p1.z) < 2.2) { this.holder = 1; this.sound?.collect?.(); this.fx3d?.spawn(this.p1.x, 2, this.p1.z, { count: 16, color: 0xfacc15, speed: 6 }); }
      else if (Math.hypot(this.p2.x, this.p2.z) < 2.2) { this.holder = 2; this.sound?.hit?.(); }
    } else if (Math.hypot(this.p1.x - this.p2.x, this.p1.z - this.p2.z) < 1.6 && this.dashCd > 0.7) {
      this.holder = 1; this.sound?.collect?.();
      this.fx3d?.spawn(this.p1.x, 2, this.p1.z, { count: 16, color: 0xfacc15, speed: 6 });
    }
    if (this.holder === 1) { this.p1Time += dt; this.crown.position.set(this.p1.x, 2.7, this.p1.z); }
    else if (this.holder === 2) { this.p2Time += dt; this.crown.position.set(this.p2.x, 2.7, this.p2.z); }

    this.reportScore(Math.round(this.p1Time * 100));
    this.renderHud(`CROWNBOUND ROYALE (LOCAL 2P/AI) | P1:${this.p1Time.toFixed(1)}s/8s | P2/BOT:${this.p2Time.toFixed(1)}s`);
    if (this.p1Time >= 8) this.finishStage(3);
    else if (this.p2Time >= 8) this.failGame('P2/AI Bot won the Crown!');
  }
}
export default CrownboundRoyale;
