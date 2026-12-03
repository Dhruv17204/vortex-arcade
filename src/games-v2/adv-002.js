import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class VerdantCrownWildsOfAethel extends BaseThreeGame {
  getControls() {
    return 'WASD: Move • E: Switch Bow / Blade • Space: Attack / Jump • Shift: Canopy Glider • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x064e3b,
      fogColor: 0x065f46,
      fogDensity: 0.007,
      skyColor: 0xa7f3d0,
      groundColor: 0x14532d,
      sunColor: 0xfef3c7
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.py = 0;
    this.vy = 0;
    this.pz = 28;
    this.yaw = 0;
    this.stance = 'BLADE'; // BLADE or BOW
    this.gliding = false;
    this.coresCollected = 0;
    this.targetCores = 4;
    this.hp = 100;
    this.arrows = [];

    const turfTex = createSurfaceTexture('turf', 16, 16);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.MeshStandardMaterial({ map: turfTex, color: 0x16a34a, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Giant Redwoods
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const rad = 22 + (i % 3) * 18;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.4, 24, 8), trunkMat);
      trunk.position.set(Math.cos(ang) * rad, 12, Math.sin(ang) * rad);
      const top = new THREE.Mesh(new THREE.ConeGeometry(7, 12, 7), leafMat);
      top.position.set(trunk.position.x, 24, trunk.position.z);
      scene.add(trunk, top);
    }

    // Clockwork Relics
    this.cores = [];
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.8 });
    for (const [cx, cz] of [[-20, -15], [22, -12], [-14, -40], [16, -38]]) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), coreMat);
      c.position.set(cx, 1.6, cz);
      scene.add(c);
      this.cores.push({ mesh: c, x: cx, z: cz, taken: false });
    }

    // Clockwork Stalkers
    this.stalkers = [];
    const sMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.6, roughness: 0.4 });
    for (const [sx, sz] of [[-12, -8], [15, -18], [0, -32]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 1.8), sMat);
      m.position.set(sx, 1.2, sz);
      scene.add(m);
      this.stalkers.push({ mesh: m, x: sx, z: sz, hp: 2, alive: true });
    }

    this.player = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 })
    );
    this.player.position.y = 1;
    scene.add(this.player);

    camera.position.set(0, 8, 40);
  }

  update(dt) {
    if (this.input.consumePress('KeyE')) {
      this.stance = this.stance === 'BLADE' ? 'BOW' : 'BLADE';
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('Space')) {
      if (this.stance === 'BOW') {
        const arrow = new THREE.Mesh(
          new THREE.BoxGeometry(0.25, 0.25, 1.4),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        arrow.position.set(this.px, this.py + 1.4, this.pz);
        arrow.rotation.y = this.yaw;
        this.ctx3d.scene.add(arrow);
        this.fx3d?.spawn(this.px, this.py + 1.4, this.pz, { count: 8, color: '#facc15', speed: 7, gravity: 2 });
        this.arrows.push({ mesh: arrow, vx: -Math.sin(this.yaw) * 42, vz: -Math.cos(this.yaw) * 42, life: 1.5 });
      } else {
        if (this.py <= 0.05) this.vy = 9;
        for (const s of this.stalkers) {
          if (s.alive && Math.hypot(s.x - this.px, s.z - this.pz) < 5.5) {
            s.hp--;
            if (s.hp <= 0) { s.alive = false; s.mesh.visible = false; this.reportScore(this.score + 250); }
            if (this.sound?.hit) this.sound.hit();
          }
        }
      }
    }

    this.gliding = this.py > 0.4 && this.input.anyDown(['ShiftLeft', 'ShiftRight']);
    this.vy -= (this.gliding ? 5 : 22) * dt;
    this.py = Math.max(0, this.py + this.vy * dt);
    if (this.py === 0) this.vy = 0;

    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.5 * dt;
    const spd = this.gliding ? 24 : 16;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * spd * dt, -90, 90);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * spd * dt, -90, 90);

    this.player.position.set(this.px, this.py + 1, this.pz);
    this.player.rotation.y = this.yaw;

    for (const a of this.arrows) {
      a.life -= dt;
      a.mesh.position.x += a.vx * dt;
      a.mesh.position.z += a.vz * dt;
      for (const s of this.stalkers) {
        if (s.alive && Math.hypot(s.x - a.mesh.position.x, s.z - a.mesh.position.z) < 2.2) {
          s.hp--;
          a.life = 0;
          this.fx3d?.spawn(s.x, 1.5, s.z, { count: 16, color: '#22d3ee', speed: 10 });
          if (s.hp <= 0) { s.alive = false; s.mesh.visible = false; this.reportScore(this.score + 250); }
        }
      }
      if (a.life <= 0) a.mesh.visible = false;
    }
    this.arrows = this.arrows.filter((a) => a.life > 0);

    for (const c of this.cores) {
      if (c.taken) continue;
      c.mesh.rotation.y += 2 * dt;
      if (Math.hypot(c.x - this.px, c.z - this.pz) < 3.4) {
        c.taken = true;
        c.mesh.visible = false;
        this.coresCollected++;
        this.reportScore(this.score + 350);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const s of this.stalkers) {
      if (!s.alive) continue;
      const d = Math.hypot(this.px - s.x, this.pz - s.z);
      if (d < 20 && d > 2) {
        s.x += ((this.px - s.x) / d) * 5.8 * dt;
        s.z += ((this.pz - s.z) / d) * 5.8 * dt;
        s.mesh.position.set(s.x, 1.2, s.z);
      } else if (d <= 2) {
        this.hp = Math.max(0, this.hp - 14 * dt);
      }
    }

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, 7.5 + this.py, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px, this.py + 2, this.pz);

    if (this.coresCollected >= this.targetCores) {
      this.finishStage(this.hp >= 60 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#4ade80;">WILDS OF AETHEL</div><div style="font-size:18px;font-weight:800;">CORES ${this.coresCollected}/${this.targetCores}</div><div style="font-size:11px;">Stance: ${this.stance} (E)</div>`,
      topCenter: `${this.gliding ? 'GLIDING' : 'CANOPY FLOOR'}`,
      topRight: `<div style="font-size:11px;color:#4ade80;">HEALTH</div><div style="font-size:18px;font-weight:800;">${Math.round(this.hp)}%</div>`,
      bottomLeft: `E: Bow/Blade • Space: Attack/Jump • Shift: Glider`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default VerdantCrownWildsOfAethel;
