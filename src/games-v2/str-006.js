import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import {
  createPBRTextureSet,
  createArticulatedCharacter,
  animateCharacter,
  buildTerrainPlane,
  buildForestProps,
  createWeatherSystem
} from '../shared/v2/three-kit.js';

export class FrostholdSiege extends BaseThreeGame {
  getControls() {
    return 'Space: Fire Ballista • E: Pour Boiling Oil at Gate • Hold Frosthold Gate • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.012, skyColor: 0x94a3b8, groundColor: 0x334155, sunColor: 0xe0f2fe };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.gateHp = 100; this.kills = 0; this.oilCd = 0; this.t = 0;

    // Snowy pass + PBR stone road
    buildTerrainPlane(scene, { width: 160, depth: 140, groundKind: 'stone', hillHeight: 8, flatRadius: 16 });
    buildForestProps(scene, { count: 28, minRadius: 20, maxRadius: 56 });
    this.weather = createWeatherSystem(scene, { type: 'snow', count: 320, area: 46 });

    const stonePbr = createPBRTextureSet('stone', 4, 2);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(32, 0.25, 5.2),
      new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, color: 0x94a3b8, roughness: 0.65 })
    );
    road.position.set(-2, 0.02, 0);
    road.receiveShadow = true;
    scene.add(road);

    // 3D Stone Castle Gatehouse + Battlements + Boiling Oil Cauldron
    const wallMat = new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, color: 0x475569, roughness: 0.78 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.5, 8.5), wallMat);
    tower.position.set(12.5, 3.75, 0);
    tower.castShadow = true; tower.receiveShadow = true;
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 3.4), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 }));
    gate.position.set(10.5, 1.8, 0);
    const cauldron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.5, 0.8, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.5 })
    );
    cauldron.position.set(10.6, 5.4, 0);
    scene.add(tower, gate, cauldron);

    this.raiders = [-14, -10, -6, -2].map((x) => {
      const m = createArticulatedCharacter({
        primaryColor: 0xb91c1c,
        secondaryColor: 0x1e293b,
        accentColor: 0xf59e0b,
        weapon: 'sword',
        hasCape: true,
        scale: 1.0
      });
      m.rotation.y = Math.PI / 2;
      m.position.set(x, 0, 0);
      scene.add(m);
      return { x, hp: 30, dead: false, mesh: m };
    });

    camera.position.set(0, 10.5, 16.5);
    camera.lookAt(2, 2.2, 0);
  }
  update(dt) {
    this.t += dt;
    this.weather?.update(dt, this.t);
    if (this.oilCd > 0) this.oilCd -= dt;

    if (this.input.consumePress('Space')) {
      const r = this.raiders.find(x => !x.dead);
      if (r) {
        r.hp -= 15; this.sound?.score?.();
        this.fx3d?.spawn(r.x, 1.5, 0, { count: 16, color: 0x38bdf8, speed: 7 });
        if (r.hp <= 0) {
          r.dead = true; r.mesh.visible = false; this.kills++; this.sound?.collect?.();
          this.fx3d?.spawn(r.x, 1.4, 0, { count: 22, color: 0xfacc15, speed: 9 });
        }
      }
    }
    if (this.input.consumePress('KeyE') && this.oilCd <= 0) {
      this.oilCd = 2.0;
      this.fx3d?.spawn(9.5, 1.6, 0, { count: 32, color: 0xf97316, speed: 10 });
      for (const r of this.raiders) if (!r.dead && r.x > 5) {
        r.hp -= 30;
        if (r.hp <= 0) { r.dead = true; r.mesh.visible = false; this.kills++; }
      }
      this.sound?.collect?.();
    }

    for (const r of this.raiders) {
      if (r.dead) continue;
      r.x += (1.7 + this.level * 0.25) * dt;
      r.mesh.position.x = r.x;
      animateCharacter(r.mesh, { time: this.t + r.x, speed: 4.5, grounded: true });
      if (r.x >= 9.6) {
        r.dead = true; r.mesh.visible = false; this.gateHp -= 30; this.sound?.hit?.();
        this.fx3d?.spawn(10.2, 1.8, 0, { count: 20, color: 0xef4444, speed: 8 });
      }
    }

    this.reportScore(this.kills * 200 + this.gateHp * 2);
    this.renderHud(`FROSTHOLD SIEGE 3D | GATE ${this.gateHp}% | KILLS ${this.kills}/4 | OIL ${this.oilCd <= 0 ? 'READY (E)' : this.oilCd.toFixed(1) + 's'}`);
    if (this.gateHp <= 0) { this.failGame('Frosthold Gate breached!'); return; }
    if (this.raiders.every(r => r.dead)) this.finishStage(this.gateHp >= 80 ? 3 : 2);
  }
}
export default FrostholdSiege;
