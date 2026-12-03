import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class AshfallCitadel extends BaseThreeGame {
  getControls() {
    return 'WASD: Move • Space: Sword Strike • F: Shield Bash (Stagger Boss) • Shift: Dodge Roll • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x1c0a0a,
      fogColor: 0x450a0a,
      fogDensity: 0.009,
      skyColor: 0xf97316,
      groundColor: 0x18181b,
      sunColor: 0xfb923c
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.pz = 22;
    this.yaw = 0;
    this.hp = 100;
    this.stamina = 100;
    this.rollTimer = 0;

    // Obsidian textured arena + pulsing magma ring
    const obsTex = createSurfaceTexture('stone', 8, 8);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 36, 1, 24),
      new THREE.MeshStandardMaterial({ map: obsTex, color: 0x27272a, roughness: 0.7 })
    );
    floor.position.y = -0.5;
    const magma = new THREE.Mesh(
      new THREE.RingGeometry(36, 65, 24),
      new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide })
    );
    magma.rotation.x = -Math.PI / 2;
    magma.position.y = -0.3;
    scene.add(floor, magma);

    // Citadel Boss
    this.boss = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 5.2, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.6 })
    );
    body.position.y = 2.6;
    this.core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0 })
    );
    this.core.position.set(0, 3.2, 1.8);
    this.boss.add(body, this.core);
    this.bossX = 0;
    this.bossZ = -10;
    this.bossHp = 100;
    this.bossStagger = 0;
    scene.add(this.boss);

    this.player = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 2.2, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.4 })
    );
    this.player.position.y = 1.1;
    scene.add(this.player);

    camera.position.set(0, 12, 34);
  }

  update(dt) {
    if (this.rollTimer > 0) this.rollTimer -= dt;
    if (this.bossStagger > 0) this.bossStagger -= dt;

    if (this.input.consumePress('ShiftLeft') && this.stamina >= 25 && this.rollTimer <= 0) {
      this.stamina -= 25;
      this.rollTimer = 0.35;
      this.fx3d?.spawn(this.px, 0.8, this.pz, { count: 12, color: '#fb923c', speed: 8 });
    } else {
      this.stamina = Math.min(100, this.stamina + 22 * dt);
    }

    if (this.input.consumePress('KeyF') && this.stamina >= 20) {
      this.stamina -= 20;
      if (Math.hypot(this.bossX - this.px, this.bossZ - this.pz) < 6.5) {
        this.bossStagger = 2.5;
        this.fx3d?.spawn(this.bossX, 2.5, this.bossZ, { count: 22, color: '#38bdf8', speed: 12 });
        this.reportScore(this.score + 120);
        if (this.sound?.hit) this.sound.hit();
      }
    }

    if (this.input.consumePress('Space')) {
      if (Math.hypot(this.bossX - this.px, this.bossZ - this.pz) < 6.5) {
        const dmg = this.bossStagger > 0 ? 22 : 10;
        this.bossHp = Math.max(0, this.bossHp - dmg);
        this.fx3d?.spawn(this.bossX, 2.2, this.bossZ, { count: 18, color: '#f97316', speed: 11 });
        this.reportScore(this.score + dmg * 10);
        if (this.sound?.score) this.sound.score();
      }
    }

    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.8 * dt;
    const spd = this.rollTimer > 0 ? 32 : 16;
    this.px -= Math.sin(this.yaw) * fwd * spd * dt;
    this.pz -= Math.cos(this.yaw) * fwd * spd * dt;
    const r = Math.hypot(this.px, this.pz);
    if (r > 33) { this.px *= 33 / r; this.pz *= 33 / r; }

    this.player.position.set(this.px, 1.1, this.pz);
    this.player.rotation.y = this.yaw;

    if (this.bossStagger <= 0) {
      const d = Math.hypot(this.px - this.bossX, this.pz - this.bossZ);
      if (d > 3.2) {
        this.bossX += ((this.px - this.bossX) / d) * 6.5 * dt;
        this.bossZ += ((this.pz - this.bossZ) / d) * 6.5 * dt;
      } else if (this.rollTimer <= 0) {
        this.hp = Math.max(0, this.hp - 18 * dt);
      }
    }
    this.boss.position.set(this.bossX, 0, this.bossZ);
    this.boss.lookAt(this.px, 0, this.pz);
    this.core.material.emissive.setHex(this.bossStagger > 0 ? 0x38bdf8 : 0xea580c);

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 13, 8.5, this.pz + Math.cos(this.yaw) * 13);
    this.ctx3d.camera.lookAt(this.px, 2.2, this.pz);

    if (this.bossHp <= 0) {
      this.finishStage(this.hp >= 60 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#f97316;">ASHFALL CITADEL</div><div style="font-size:18px;font-weight:800;">BOSS HP ${Math.round(this.bossHp)}%</div><div style="font-size:11px;">${this.bossStagger > 0 ? 'STAGGERED (2.2x DMG!)' : 'Use F (Shield Bash)'}</div>`,
      topCenter: `OBSIDIAN CRUCIBLE`,
      topRight: `<div style="font-size:11px;color:#4ade80;">KNIGHT HP ${Math.round(this.hp)}%</div><div style="font-size:11px;color:#facc15;">STAMINA ${Math.round(this.stamina)}%</div>`,
      bottomLeft: `Space: Sword • F: Shield Bash • Shift: Dodge Roll`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default AshfallCitadel;
