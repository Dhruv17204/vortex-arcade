import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class CyberBreachNeonOps extends BaseThreeGame {
  getControls() {
    return 'WASD: Tactical Move • Space: Pulse Rifle • E: EMP Grenade (Stun Drones) • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x050214, fogColor: 0x1e1b4b, fogDensity: 0.008, skyColor: 0x22d3ee, groundColor: 0x0f172a, sunColor: 0xa855f7 };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.pz = 14; this.yaw = 0;
    this.hp = 100; this.empCd = 0; this.shots = [];

    const grid = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
    grid.rotation.x = -Math.PI / 2;
    scene.add(grid);

    this.drones = [[-10, -4], [10, -8], [0, -18]].map(([x, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48 }));
      m.position.set(x, 1, z);
      scene.add(m);
      return { mesh: m, x, z, hp: 2, stun: 0, alive: true };
    });

    this.op = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1.1), new THREE.MeshStandardMaterial({ color: 0x22d3ee }));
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
      for (const d of this.drones) {
        if (d.alive && Math.hypot(d.x - this.px, d.z - this.pz) < 18) d.stun = 3.0;
      }
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('Space')) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      b.position.set(this.px, 1.1, this.pz);
      this.ctx3d.scene.add(b);
      this.shots.push({ mesh: b, vx: -Math.sin(this.yaw) * 44, vz: -Math.cos(this.yaw) * 44, life: 1.2 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.mesh.position.x += s.vx * dt; s.mesh.position.z += s.vz * dt;
      for (const d of this.drones) {
        if (d.alive && Math.hypot(d.x - s.mesh.position.x, d.z - s.mesh.position.z) < 2.2) {
          d.hp--; s.life = 0;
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
