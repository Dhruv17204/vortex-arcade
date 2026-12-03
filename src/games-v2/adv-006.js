import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class WhisperingFjord extends BaseThreeGame {
  getControls() {
    return 'WASD: Row/Move • Space: Frost-Axe Throw • E: Light Ice Shrine • Stay Warm Near Braziers • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0f172a,
      fogColor: 0x1e293b,
      fogDensity: 0.008,
      skyColor: 0x93c5fd,
      groundColor: 0x1e293b,
      sunColor: 0xe0f2fe
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.pz = 25;
    this.yaw = 0;
    this.warmth = 100;
    this.shrines = 0;
    this.targetShrines = 3;
    this.axes = [];

    const fjordTex = createSurfaceTexture('water', 18, 18);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: fjordTex, color: 0x0284c7, roughness: 0.18, metalness: 0.45 })
    );
    water.rotation.x = -Math.PI / 2;
    scene.add(water);

    // Braziers (warmth) & Ice Shrines
    this.braziers = [];
    this.shrineList = [];
    const brazierMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const shrineMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 });
    for (const [bx, bz] of [[-12, 12], [14, -8], [-6, -28]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), brazierMat);
      b.position.set(bx, 1.5, bz);
      scene.add(b);
      this.braziers.push({ x: bx, z: bz });
    }
    for (const [sx, sz] of [[-24, -18], [24, -20], [0, -44]]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5, 2.8), shrineMat);
      s.position.set(sx, 2.5, sz);
      scene.add(s);
      this.shrineList.push({ mesh: s, x: sx, z: sz, lit: false });
    }

    // Ice Guardians
    this.enemies = [];
    const eMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.3 });
    for (const [ex, ez] of [[-14, -12], [16, -16], [0, -34]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 1.8), eMat);
      m.position.set(ex, 1.4, ez);
      scene.add(m);
      this.enemies.push({ mesh: m, x: ex, z: ez, hp: 2, alive: true });
    }

    this.boat = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.8, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
    );
    this.boat.position.y = 0.4;
    scene.add(this.boat);

    camera.position.set(0, 9, 38);
  }

  update(dt) {
    if (this.input.consumePress('Space')) {
      const axe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 1.2), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      axe.position.set(this.px, 1.4, this.pz);
      this.ctx3d.scene.add(axe);
      this.fx3d?.spawn(this.px, 1.4, this.pz, { count: 8, color: '#bae6fd', speed: 7 });
      this.axes.push({ mesh: axe, vx: -Math.sin(this.yaw) * 38, vz: -Math.cos(this.yaw) * 38, life: 1.4 });
    }

    if (this.input.consumePress('KeyE')) {
      for (const s of this.shrineList) {
        if (!s.lit && Math.hypot(s.x - this.px, s.z - this.pz) < 6.5) {
          s.lit = true;
          s.mesh.material.emissive.setHex(0xf97316);
          this.shrines++;
          this.warmth = Math.min(100, this.warmth + 35);
          this.fx3d?.spawn(s.x, 4.0, s.z, { count: 22, color: '#f97316', speed: 12 });
          this.reportScore(this.score + 400);
          if (this.sound?.score) this.sound.score();
        }
      }
    }

    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.4 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * 18 * dt, -90, 90);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * 18 * dt, -90, 90);

    this.boat.position.set(this.px, 0.4, this.pz);
    this.boat.rotation.y = this.yaw;

    this.warmth = Math.max(0, this.warmth - 2.4 * dt);
    for (const b of this.braziers) {
      if (Math.hypot(b.x - this.px, b.z - this.pz) < 6) {
        this.warmth = Math.min(100, this.warmth + 26 * dt);
      }
    }

    for (const a of this.axes) {
      a.life -= dt;
      a.mesh.position.x += a.vx * dt;
      a.mesh.position.z += a.vz * dt;
      a.mesh.rotation.y += 12 * dt;
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - a.mesh.position.x, e.z - a.mesh.position.z) < 2.5) {
          e.hp--;
          a.life = 0;
          if (e.hp <= 0) { e.alive = false; e.mesh.visible = false; this.reportScore(this.score + 200); }
          if (this.sound?.hit) this.sound.hit();
        }
      }
      if (a.life <= 0) a.mesh.visible = false;
    }
    this.axes = this.axes.filter((a) => a.life > 0);

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, 7.5, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px, 1.5, this.pz);

    if (this.shrines >= this.targetShrines) {
      this.finishStage(this.warmth >= 50 ? 3 : 2);
    } else if (this.warmth <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">WHISPERING FJORD</div><div style="font-size:18px;font-weight:800;">SHRINES ${this.shrines}/${this.targetShrines}</div>`,
      topCenter: `FROST-AXE & TORCHLIGHT`,
      topRight: `<div style="font-size:11px;color:#f97316;">TORCH WARMTH</div><div style="font-size:18px;font-weight:800;">${Math.round(this.warmth)}%</div>`,
      bottomLeft: `Space: Throw Frost-Axe • E: Light Ice Shrine • Braziers warm you`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default WhisperingFjord;
