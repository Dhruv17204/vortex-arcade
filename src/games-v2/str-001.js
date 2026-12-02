import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class BastionOfTheAncients extends BaseThreeGame {
  getControls() {
    return '1/2/3: Build Arcane Tower at Slot 1/2/3 • Space: Bastion Pulse • Defend the Core • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.008, skyColor: 0x38bdf8, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const lane = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    lane.position.y = -0.25; scene.add(lane);
    this.core = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }));
    this.core.position.set(12, 1.5, 0); scene.add(this.core);

    this.slots = [-6, 0, 6];
    this.towers = [false, false, false];
    this.towerMeshes = this.slots.map(x => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0xa855f7 }));
      m.position.set(x, 1.3, -4); m.visible = false; scene.add(m); return m;
    });
    this.gold = 180; this.coreHp = 100; this.kills = 0; this.fireCd = 0;
    this.enemies = [0, 1, 2, 3].map(i => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.1), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      m.position.set(-14 - i * 5, 0.7, 0); scene.add(m);
      return { mesh: m, x: -14 - i * 5, hp: 40, dead: false };
    });
    camera.position.set(0, 14, 16);
    camera.lookAt(0, 0, 0);
  }
  buildTower(idx) {
    if (this.towers[idx] || this.gold < 70) return;
    this.gold -= 70; this.towers[idx] = true; this.towerMeshes[idx].visible = true;
    this.sound?.collect?.();
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.buildTower(0);
    if (this.input.consumePress('Digit2')) this.buildTower(1);
    if (this.input.consumePress('Digit3')) this.buildTower(2);
    if (this.input.consumePress('Space')) {
      for (const e of this.enemies) if (!e.dead) e.hp -= 12;
      this.sound?.score?.();
    }
    this.fireCd -= dt;
    if (this.fireCd <= 0) {
      this.fireCd = 0.6;
      for (let i = 0; i < 3; i++) {
        if (!this.towers[i]) continue;
        const target = this.enemies.find(e => !e.dead && Math.abs(e.x - this.slots[i]) < 7);
        if (target) target.hp -= 18;
      }
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.hp <= 0) { e.dead = true; e.mesh.visible = false; this.kills++; this.gold += 50; this.sound?.collect?.(); continue; }
      e.x += 2.6 * dt; e.mesh.position.x = e.x;
      if (e.x >= 11) {
        e.dead = true; e.mesh.visible = false; this.coreHp -= 30; this.sound?.hit?.();
      }
    }
    this.reportScore(this.kills * 200 + this.gold);
    this.renderHud(`BASTION ANCIENTS | KILLS:${this.kills}/4 | CORE:${this.coreHp}% | GOLD:$${this.gold} | 1/2/3: TOWER • SPACE: PULSE`);
    if (this.coreHp <= 0) { this.failGame('Bastion core shattered!'); return; }
    if (this.enemies.every(e => e.dead)) this.finishStage(this.coreHp >= 80 ? 3 : 2);
  }
}
export default BastionOfTheAncients;
