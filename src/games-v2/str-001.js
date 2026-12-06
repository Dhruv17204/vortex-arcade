import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet, createArticulatedCharacter, animateCharacter, buildTerrainPlane, buildForestProps, createWeatherSystem } from '../shared/v2/three-kit.js';

export class BastionOfTheAncients extends BaseThreeGame {
  getControls() {
    return '1/2/3: Build Arcane Tower at Slot 1/2/3 • Space: Bastion Pulse • Defend the Core • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.007, skyColor: 0x38bdf8, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const stonePbr = createPBRTextureSet('stone', 8, 3);
    const lane = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.5, 6),
      new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, roughnessMap: stonePbr.roughnessMap, color: 0x475569, roughness: 0.78 })
    );
    lane.position.y = -0.25; lane.receiveShadow = true;
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 }));
    dais.position.set(12, 0.3, 0); dais.receiveShadow = true;
    scene.add(lane, dais);
    buildTerrainPlane(scene, { width: 160, depth: 160, groundKind: 'turf', hillHeight: 6, flatRadius: 18 });
    buildForestProps(scene, { count: 26, minRadius: 19, maxRadius: 55 });
    this.weather = createWeatherSystem(scene, { type: 'embers', count: 180, area: 40 });
    this.t = 0;
    this.core = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4, metalness: 0.4, roughness: 0.1, clearcoat: 1 }));
    this.core.position.set(12, 1.9, 0); scene.add(this.core);

    this.slots = [-6, 0, 6];
    this.towers = [false, false, false];
    this.towerMeshes = this.slots.map(x => {
      const g = new THREE.Group();
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.45 }));
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
      orb.position.y = 1.75;
      g.add(col, orb);
      g.position.set(x, 1.25, -4); g.visible = false; scene.add(g); return g;
    });
    this.gold = 180; this.coreHp = 100; this.kills = 0; this.fireCd = 0;
    this.enemies = [0, 1, 2, 3].map(i => {
      const g = createArticulatedCharacter({
        primaryColor: 0xdc2626,
        secondaryColor: 0x1e293b,
        accentColor: 0xfacc15,
        weapon: 'sword',
        hasCape: false,
        scale: 0.95
      });
      g.rotation.y = Math.PI / 2;
      g.position.set(-14 - i * 5, 0, 0); scene.add(g);
      return { mesh: g, x: -14 - i * 5, hp: 40, dead: false };
    });
    camera.position.set(0, 14, 16);
    camera.lookAt(0, 0, 0);
  }
  buildTower(idx) {
    if (this.towers[idx] || this.gold < 70) return;
    this.gold -= 70; this.towers[idx] = true; this.towerMeshes[idx].visible = true;
    this.fx3d?.spawn(this.slots[idx], 2.2, -4, { count: 14, color: 0xe879f9, speed: 7 });
    this.sound?.collect?.();
  }
  update(dt) {
    this.t += dt;
    this.weather?.update(dt, this.t);
    this.core.rotation.y += 1.4 * dt;
    if (this.input.consumePress('Digit1')) this.buildTower(0);
    if (this.input.consumePress('Digit2')) this.buildTower(1);
    if (this.input.consumePress('Digit3')) this.buildTower(2);
    if (this.input.consumePress('Space')) {
      for (const e of this.enemies) if (!e.dead) e.hp -= 12;
      this.fx3d?.spawn(12, 2.0, 0, { count: 16, color: 0x38bdf8, speed: 9 });
      this.sound?.score?.();
    }
    this.fireCd -= dt;
    if (this.fireCd <= 0) {
      this.fireCd = 0.6;
      for (let i = 0; i < 3; i++) {
        if (!this.towers[i]) continue;
        const target = this.enemies.find(e => !e.dead && Math.abs(e.x - this.slots[i]) < 7);
        if (target) {
          target.hp -= 18;
          this.fx3d?.spawn(target.x, 1.0, 0, { count: 6, color: 0xe879f9, speed: 5 });
        }
      }
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.hp <= 0) {
        e.dead = true; e.mesh.visible = false; this.kills++; this.gold += 50;
        this.fx3d?.spawn(e.x, 1.0, 0, { count: 16, color: 0xef4444, speed: 8 });
        this.sound?.collect?.(); continue;
      }
      e.x += 2.6 * dt; e.mesh.position.x = e.x;
      animateCharacter(e.mesh, { time: this.t + e.x, speed: 4.5, grounded: true });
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
