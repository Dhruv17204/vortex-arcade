import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class SandsOfSolara extends BaseThreeGame {
  getControls() {
    return 'WASD: Move/Sail • E: Toggle Sand-Skiff / Activate Mirror • Space: Blade Parry/Strike • F: Grapple Pull • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0xd97706,
      fogColor: 0xf59e0b,
      fogDensity: 0.005,
      skyColor: 0xfef3c7,
      groundColor: 0x92400e,
      sunColor: 0xfffbeb
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.pz = 25;
    this.yaw = 0;
    this.hp = 100;
    this.onSkiff = false;
    this.mirrorsLit = 0;
    this.totalMirrors = 3;
    this.swingCd = 0;

    // Sandstone archipelago ground with procedural desert sand texture
    const sandTex = createSurfaceTexture('sand', 16, 16);
    const sand = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: sandTex, color: 0xe68a3c, roughness: 0.9 })
    );
    sand.rotation.x = -Math.PI / 2;
    scene.add(sand);

    // Oasis pool with procedural water shader texture
    const oasisTex = createSurfaceTexture('water', 3, 3);
    const oasis = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshStandardMaterial({ map: oasisTex, color: 0x38bdf8, roughness: 0.16, metalness: 0.4 })
    );
    oasis.rotation.x = -Math.PI / 2;
    oasis.position.set(-28, 0.05, 10);
    scene.add(oasis);

    // Sandstone obelisks & light-mirror pedestals
    this.mirrors = [];
    const obeliskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const mirrorCoords = [[-22, -18], [24, -22], [0, -45]];
    for (const [mx, mz] of mirrorCoords) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.5, 3.2), obeliskMat);
      base.position.set(mx, 3.25, mz);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1, 0),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x92400e, emissiveIntensity: 0.4 })
      );
      crystal.position.set(mx, 7.6, mz);
      scene.add(base, crystal);
      this.mirrors.push({ x: mx, z: mz, crystal, lit: false });
    }

    // Sandstone Sentinels
    this.enemies = [];
    const enemyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    for (const [ex, ez] of [[-16, -12], [18, -16], [0, -34], [10, -42]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 1.8), enemyMat);
      m.position.set(ex, 1.4, ez);
      scene.add(m);
      this.enemies.push({ mesh: m, x: ex, z: ez, hp: 2, alive: true });
    }

    // Player + Sand-skiff
    this.player = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.1, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    body.position.y = 1.25;
    const scarf = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.4, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    scarf.position.y = 2.0;
    this.skiffMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.35, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.5, roughness: 0.3 })
    );
    this.skiffMesh.position.y = 0.2;
    this.skiffMesh.visible = false;
    this.player.add(body, scarf, this.skiffMesh);
    scene.add(this.player);

    camera.position.set(0, 9, 38);
  }

  update(dt) {
    if (this.swingCd > 0) this.swingCd -= dt;

    if (this.input.consumePress('KeyE')) {
      let interacted = false;
      for (const m of this.mirrors) {
        if (!m.lit && Math.hypot(m.x - this.px, m.z - this.pz) < 7) {
          m.lit = true;
          m.crystal.material.emissive.setHex(0xfacc15);
          m.crystal.material.emissiveIntensity = 1.2;
          this.mirrorsLit++;
          interacted = true;
          this.fx3d?.spawn(m.x, 7.6, m.z, { count: 24, color: '#facc15', speed: 12 });
          this.reportScore(this.score + 400);
          if (this.sound?.score) this.sound.score();
        }
      }
      if (!interacted) {
        this.onSkiff = !this.onSkiff;
        this.skiffMesh.visible = this.onSkiff;
        this.fx3d?.spawn(this.px, 1.0, this.pz, { count: 14, color: '#38bdf8', speed: 9 });
        if (this.sound?.click) this.sound.click();
      }
    }

    // Grapple hook toward nearest unlit mirror
    if (this.input.consumePress('KeyF')) {
      const target = this.mirrors.find((m) => !m.lit && Math.hypot(m.x - this.px, m.z - this.pz) < 28);
      if (target) {
        this.px += (target.x - this.px) * 0.55;
        this.pz += (target.z - this.pz) * 0.55;
        if (this.sound?.jump) this.sound.jump();
      }
    }

    // Melee parry / strike
    if (this.input.consumePress('Space') && this.swingCd <= 0) {
      this.swingCd = 0.32;
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - this.px, e.z - this.pz) < 5.5) {
          e.hp--;
          if (e.hp <= 0) {
            e.alive = false;
            e.mesh.visible = false;
            this.fx3d?.spawn(e.x, 1.8, e.z, { count: 20, color: '#ef4444', speed: 11 });
            this.reportScore(this.score + 200);
          }
          if (this.sound?.hit) this.sound.hit();
        }
      }
    }

    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const moveSpd = this.onSkiff ? 28 : 15;
    this.yaw -= turn * 2.6 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * moveSpd * dt, -95, 95);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * moveSpd * dt, -95, 95);

    this.player.position.set(this.px, this.onSkiff ? 0.25 : 0, this.pz);
    this.player.rotation.y = this.yaw;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(this.px - e.x, this.pz - e.z);
      if (d < 22 && d > 2.2) {
        e.x += ((this.px - e.x) / d) * 6.5 * dt;
        e.z += ((this.pz - e.z) / d) * 6.5 * dt;
        e.mesh.position.set(e.x, 1.4, e.z);
      } else if (d <= 2.2) {
        this.hp = Math.max(0, this.hp - 16 * dt);
      }
    }

    for (const m of this.mirrors) {
      m.crystal.rotation.y += 1.6 * dt;
    }

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, 7.5, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px, 2.0, this.pz);

    if (this.mirrorsLit >= this.totalMirrors) {
      this.finishStage(this.hp >= 60 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">SANDS OF SOLARA</div><div style="font-size:18px;font-weight:800;">MIRRORS ${this.mirrorsLit}/${this.totalMirrors}</div><div style="font-size:11px;">Mode: ${this.onSkiff ? 'SAND-SKIFF' : 'ON FOOT'} (E)</div>`,
      topCenter: `WIND TEMPLE ARCHIPELAGO`,
      topRight: `<div style="font-size:11px;color:#4ade80;">HEALTH</div><div style="font-size:18px;font-weight:800;">${Math.round(this.hp)}%</div>`,
      bottomLeft: `E: Sand-Skiff / Light Mirror • F: Grapple • Space: Strike`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default SandsOfSolara;
