import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class CyberBreachNeonOps extends BaseThreeGame {
  getControls() {
    return 'WASD: Tactical Move • Space: Pulse Rifle • E: EMP Grenade (Stun Drones) • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x050214, fogColor: 0x1e1b4b, fogDensity: 0.007, skyColor: 0x22d3ee, groundColor: 0x0f172a, sunColor: 0xa855f7 };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.pz = 14; this.yaw = 0;
    this.hp = 100; this.empCd = 0; this.shots = [];

    const cyberTex = createSurfaceTexture('cyber', 10, 10);
    const grid = new THREE.Mesh(
      new THREE.PlaneGeometry(84, 84),
      new THREE.MeshStandardMaterial({ map: cyberTex, color: 0x1e1b4b, roughness: 0.35, metalness: 0.35 })
    );
    grid.rotation.x = -Math.PI / 2;
    scene.add(grid);

    // Server Vault Hologram Pillars
    const srvMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7 });
    const neonMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    for (const [sx, sz] of [[-24, -12], [24, -12], [-24, 10], [24, 10], [-14, -28], [14, -28]]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.5, 3.2), srvMat);
      rack.position.set(sx, 3.75, sz);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.25, 3.35), neonMat);
      strip.position.set(sx, 5.8, sz);
      scene.add(rack, strip);
    }

    this.drones = [[-10, -4], [10, -8], [0, -18]].map(([x, z]) => {
      const g = new THREE.Group();
      const pod = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.5 }));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.09, 6, 16), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      halo.rotation.x = Math.PI / 2;
      g.add(pod, halo);
      g.position.set(x, 1.2, z);
      scene.add(g);
      return { mesh: g, x, z, hp: 2, stun: 0, alive: true };
    });

    this.op = new THREE.Group();
    const armor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.65), new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.5 }));
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.68), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    visor.position.y = 0.85;
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.15), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    gun.position.set(0.45, 0.2, -0.5);
    this.op.add(armor, visor, gun);
    this.op.position.y = 0.95;
    scene.add(this.op);
    camera.position.set(0, 18, 22);
  }

  update(dt) {
    if (this.empCd > 0) this.empCd -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    if (mx !== 0 || mz !== 0) {
      this.yaw = Math.atan2(-mx, -mz);
      this.px = THREE.MathUtils.clamp(this.px + mx * 14 * dt, -35, 35);
      this.pz = THREE.MathUtils.clamp(this.pz + mz * 14 * dt, -35, 35);
    }

    if (this.input.consumePress('KeyE') && this.empCd <= 0) {
      this.empCd = 2.0;
      this.fx3d?.spawn(this.px, 0.8, this.pz, { count: 22, color: 0x22d3ee, speed: 12 });
      for (const d of this.drones) {
        if (d.alive && Math.hypot(d.x - this.px, d.z - this.pz) < 18) d.stun = 3.0;
      }
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('Space')) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      b.position.set(this.px, 1.1, this.pz);
      this.ctx3d.scene.add(b);
      this.shots.push({ mesh: b, vx: -Math.sin(this.yaw) * 44, vz: -Math.cos(this.yaw) * 44, life: 1.2 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.mesh.position.x += s.vx * dt; s.mesh.position.z += s.vz * dt;
      for (const d of this.drones) {
        if (d.alive) d.mesh.rotation.y += 2.2 * dt;
        if (d.alive && Math.hypot(d.x - s.mesh.position.x, d.z - s.mesh.position.z) < 2.2) {
          d.hp--; s.life = 0;
          this.fx3d?.spawn(d.x, 1.2, d.z, { count: 12, color: 0xf43f5e, speed: 8 });
          if (d.hp <= 0) { d.alive = false; d.mesh.visible = false; this.reportScore(this.score + 350); if (this.sound?.score) this.sound.score(); }
        }
      }
      if (s.life <= 0) s.mesh.visible = false;
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    for (const d of this.drones) {
      if (!d.alive) continue;
      if (d.stun > 0) { d.stun -= dt; continue; }
      const dist = Math.hypot(this.px - d.x, this.pz - d.z);
      if (dist > 2) { d.x += ((this.px - d.x) / dist) * 5.5 * dt; d.z += ((this.pz - d.z) / dist) * 5.5 * dt; d.mesh.position.set(d.x, 1, d.z); }
      else this.hp = Math.max(0, this.hp - 15 * dt);
    }

    this.op.position.set(this.px, 0.95, this.pz);
    this.op.rotation.y = this.yaw;
    this.ctx3d.camera.position.set(this.px, 18, this.pz + 16);
    this.ctx3d.camera.lookAt(this.px, 0, this.pz);

    if (this.drones.every((d) => !d.alive)) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#22d3ee;">CYBER BREACH</div><div style="font-size:18px;font-weight:800;">DRONES LEFT: ${this.drones.filter((d) => d.alive).length}/3</div>`,
      topCenter: `EMP ${this.empCd <= 0 ? 'READY (E)' : 'RECHARGING'}`,
      topRight: `<div style="font-size:11px;color:#4ade80;">HP ${Math.round(this.hp)}%</div>`,
      bottomLeft: `WASD: Move • Space: Pulse Rifle • E: EMP Grenade`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default CyberBreachNeonOps;
