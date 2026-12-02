import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class StarfallVanguard extends BaseThreeGame {
  getControls() {
    return 'WASD: Pitch/Yaw • Q/E: Thruster Speed • Space: Twin Lasers • F: Lock-On Subsystem Missile • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x020617, fogColor: 0x090d16, fogDensity: 0.002, skyColor: 0x38bdf8, groundColor: 0x0f172a, sunColor: 0xffffff };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.py = 0; this.pz = 40;
    this.yaw = 0; this.speed = 24; this.hull = 100;
    this.lasers = [];

    // Starfield
    const sg = new THREE.BufferGeometry();
    const pos = new Float32Array(500 * 3);
    for (let i = 0; i < 1500; i++) pos[i] = (Math.random() - 0.5) * 300;
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.7 })));

    // Capital ship + 2 subsystems
    const cap = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 36), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
    cap.position.set(0, 0, -40);
    scene.add(cap);

    this.targets = [];
    for (const [tx, ty, tz] of [[-12, 2, -10], [12, -2, -15], [-4, 4, -36], [4, 4, -44]]) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(2.0, 0), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b }));
      m.position.set(tx, ty, tz);
      scene.add(m);
      this.targets.push({ mesh: m, x: tx, y: ty, z: tz, hp: 2, alive: true });
    }

    this.ship = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.6, 4), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6 }));
    this.ship.rotation.x = -Math.PI / 2;
    scene.add(this.ship);
    camera.position.set(0, 5, 52);
  }

  update(dt) {
    const yawIn = (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0) - (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0);
    const pitchIn = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const thr = (this.input.anyDown(['KeyE']) ? 1 : 0) - (this.input.anyDown(['KeyQ']) ? 1 : 0);

    this.yaw += yawIn * 1.8 * dt;
    this.speed = THREE.MathUtils.clamp(this.speed + thr * 20 * dt, 10, 48);
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * this.speed * dt, -80, 80);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * this.speed * dt, -80, 80);
    this.py = THREE.MathUtils.clamp(this.py + pitchIn * 14 * dt, -25, 25);

    this.ship.position.set(this.px, this.py, this.pz);
    this.ship.rotation.y = this.yaw;

    if (this.input.consumePress('Space') || this.input.consumePress('KeyF')) {
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      bolt.position.set(this.px, this.py, this.pz);
      this.ctx3d.scene.add(bolt);
      this.lasers.push({ mesh: bolt, vx: -Math.sin(this.yaw) * 70, vz: -Math.cos(this.yaw) * 70, life: 1.5 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const l of this.lasers) {
      l.life -= dt;
      l.mesh.position.x += l.vx * dt;
      l.mesh.position.z += l.vz * dt;
      for (const t of this.targets) {
        if (t.alive && Math.hypot(t.x - l.mesh.position.x, t.z - l.mesh.position.z) < 4.5) {
          t.hp--; l.life = 0;
          if (t.hp <= 0) { t.alive = false; t.mesh.visible = false; this.reportScore(this.score + 350); if (this.sound?.score) this.sound.score(); }
        }
      }
      if (l.life <= 0) l.mesh.visible = false;
    }
    this.lasers = this.lasers.filter((l) => l.life > 0);

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, this.py + 4, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px - Math.sin(this.yaw) * 12, this.py, this.pz - Math.cos(this.yaw) * 12);

    if (this.targets.every((t) => !t.alive)) this.finishStage(3);
  }

  renderHud() {
    const rem = this.targets.filter((t) => t.alive).length;
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">STARFALL VANGUARD</div><div style="font-size:18px;font-weight:800;">TARGETS LEFT: ${rem}/4</div>`,
      topCenter: `SPEED ${Math.round(this.speed * 10)} M/S`,
      topRight: `<div style="font-size:11px;color:#4ade80;">HULL ${Math.round(this.hull)}%</div>`,
      bottomLeft: `WASD: Pitch/Yaw • Q/E: Speed • Space: Lasers • F: Missile`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default StarfallVanguard;
