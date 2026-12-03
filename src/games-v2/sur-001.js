import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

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

    // Multi-depth Starfield + Nebula Halo
    const sg = new THREE.BufferGeometry();
    const pos = new Float32Array(700 * 3);
    for (let i = 0; i < 2100; i++) pos[i] = (Math.random() - 0.5) * 320;
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.8 })));

    // Capital Dreadnought Cruiser with Bridge & Twin Thrusters
    const hullTex = createSurfaceTexture('cyber', 4, 10);
    const hullMat = new THREE.MeshStandardMaterial({ map: hullTex, color: 0x475569, metalness: 0.72, roughness: 0.35 });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 38), hullMat);
    cap.position.set(0, 0, -40);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(6, 4.5, 9), hullMat);
    bridge.position.set(0, 4.2, -48);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(7, 14, 4), hullMat);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0, -21);
    for (const ex of [-4, 4]) {
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      glow.rotation.x = Math.PI / 2;
      glow.position.set(ex, 0, -59.5);
      scene.add(glow);
    }
    scene.add(cap, bridge, prow);

    // Floating orbital asteroid belt accents
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    for (const [ax, ay, az, ar] of [[-32, 8, -28, 3.2], [30, -6, -34, 4.1], [-26, -9, 6, 2.6], [28, 11, -8, 3.5]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(ar, 0), rockMat);
      rock.position.set(ax, ay, az);
      scene.add(rock);
    }

    // Glowing Subsystem Reactor Cores inside Containment Rings
    this.targets = [];
    for (const [tx, ty, tz] of [[-12, 2, -10], [12, -2, -15], [-4, 4, -36], [4, 4, -44]]) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.9, 0),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.65 })
      );
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 8, 20), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      g.add(core, ring);
      g.position.set(tx, ty, tz);
      scene.add(g);
      this.targets.push({ mesh: g, x: tx, y: ty, z: tz, hp: 2, alive: true });
    }

    // Articulated Delta-Wing Vanguard Starfighter
    this.ship = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.0, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.25 }));
    fuselage.rotation.x = -Math.PI / 2;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 1.5), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6 }));
    wing.position.set(0, -0.1, 0.5);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.1 }));
    canopy.position.set(0, 0.45, -0.2);
    const thruster = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    thruster.position.set(0, 0, 2.0);
    this.ship.add(fuselage, wing, canopy, thruster);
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
    this.ship.rotation.z = yawIn * 0.35;

    if (this.input.consumePress('Space') || this.input.consumePress('KeyF')) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      bolt.rotation.x = Math.PI / 2;
      bolt.rotation.z = -this.yaw;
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
        if (t.alive) t.mesh.rotation.y += 1.6 * dt;
        if (t.alive && Math.hypot(t.x - l.mesh.position.x, t.z - l.mesh.position.z) < 4.5) {
          t.hp--; l.life = 0;
          this.fx3d?.spawn(t.x, t.y, t.z, { count: 10, color: 0xfacc15, speed: 9 });
          if (t.hp <= 0) {
            t.alive = false; t.mesh.visible = false;
            this.reportScore(this.score + 350);
            this.fx3d?.spawn(t.x, t.y, t.z, { count: 22, color: 0xef4444, speed: 12 });
            if (this.sound?.score) this.sound.score();
          }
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
