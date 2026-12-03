import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class VanguardRigCanyonSiege extends BaseThreeGame {
  getControls() {
    return 'WASD: Mech Walk • Space: Railgun • E: Salvo Missiles • Shift: Jump-Jets • Q: Vent Heat • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x451a03, fogColor: 0x78350f, fogDensity: 0.0055, skyColor: 0xfde68a, groundColor: 0x7c2d12, sunColor: 0xfef08a };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.py = 0; this.vy = 0; this.pz = 20; this.yaw = 0;
    this.heat = 0; this.titanHp = 100; this.shots = [];

    const canyonTex = createSurfaceTexture('sand', 16, 16);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ map: canyonTex, color: 0x92400e, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Towering Martian Canyon Mesa Cliffs
    const mesaMat = new THREE.MeshStandardMaterial({ map: canyonTex, color: 0x7c2d12, roughness: 0.95 });
    for (const [mx, mz, mw, mh, md] of [[-46, 0, 18, 22, 130], [46, 0, 18, 22, 130], [-18, -32, 10, 7, 6], [18, -28, 9, 6, 7]]) {
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, md), mesaMat);
      cliff.position.set(mx, mh * 0.5, mz);
      scene.add(cliff);
    }

    // Armored Siege Titan Boss Mech
    this.titan = new THREE.Group();
    const tHull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.5, 4.2), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.65, roughness: 0.35 }));
    tHull.position.y = 4.5;
    const tCore = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    tCore.position.set(0, 4.5, 1.9);
    const tPodL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 2.5), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.7 }));
    tPodL.position.set(-3.4, 6.2, 0);
    const tPodR = tPodL.clone();
    tPodR.position.x = 3.4;
    for (const lx of [-1.6, 1.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
      leg.position.set(lx, 1.5, 0);
      this.titan.add(leg);
    }
    this.titan.add(tHull, tCore, tPodL, tPodR);
    this.titan.position.set(0, 0, -22);
    scene.add(this.titan);

    // Player Vanguard Mech
    this.mech = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.1, 1.9), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.3 }));
    torso.position.y = 0.6;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.4), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    visor.position.set(0, 0.9, -0.9);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 2.6), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 }));
    rail.position.set(1.45, 0.7, -0.6);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 1.2), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    pod.position.set(-1.35, 1.55, 0.1);
    this.mech.add(torso, visor, rail, pod);
    this.mech.position.y = 1.8;
    scene.add(this.mech);
    camera.position.set(0, 11, 34);
  }

  update(dt) {
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.2 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * 16 * dt, -55, 55);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * 16 * dt, -55, 55);

    if (this.input.anyDown(['ShiftLeft', 'ShiftRight']) && this.py < 12) {
      this.vy = 10;
      this.fx3d?.spawn(this.px, this.py + 0.5, this.pz, { count: 4, color: 0xf97316, speed: 5 });
    }
    this.vy -= 20 * dt;
    this.py = Math.max(0, this.py + this.vy * dt);
    if (this.py === 0) this.vy = 0;

    if (this.input.consumePress('KeyQ')) {
      this.heat = Math.max(0, this.heat - 45);
      this.fx3d?.spawn(this.px, this.py + 2.8, this.pz, { count: 10, color: 0xe0f2fe, speed: 6 });
    }
    this.heat = Math.max(0, this.heat - 8 * dt);

    if ((this.input.consumePress('Space') || this.input.consumePress('KeyE')) && this.heat < 90) {
      const isMissile = this.input.isDown('KeyE');
      this.heat = Math.min(100, this.heat + (isMissile ? 24 : 14));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: isMissile ? 0xfacc15 : 0x22d3ee }));
      b.position.set(this.px, this.py + 2.4, this.pz);
      this.ctx3d.scene.add(b);
      this.shots.push({ mesh: b, vx: -Math.sin(this.yaw) * 55, vz: -Math.cos(this.yaw) * 55, dmg: isMissile ? 20 : 12, life: 1.5 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.mesh.position.x += s.vx * dt; s.mesh.position.z += s.vz * dt;
      if (Math.hypot(s.mesh.position.x - this.titan.position.x, s.mesh.position.z - this.titan.position.z) < 4.5) {
        this.titanHp = Math.max(0, this.titanHp - s.dmg);
        s.life = 0;
        this.reportScore(this.score + s.dmg * 15);
        this.fx3d?.spawn(this.titan.position.x, 4.5, this.titan.position.z + 1.5, { count: 16, color: 0xfacc15, speed: 10 });
        if (this.sound?.score) this.sound.score();
      }
      if (s.life <= 0) s.mesh.visible = false;
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    this.mech.position.set(this.px, this.py + 1.8, this.pz);
    this.mech.rotation.y = this.yaw;
    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 14, this.py + 9, this.pz + Math.cos(this.yaw) * 14);
    this.ctx3d.camera.lookAt(this.px, this.py + 2, this.pz - 10);

    if (this.titanHp <= 0) this.finishStage(3);
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">VANGUARD RIG</div><div style="font-size:18px;font-weight:800;">TITAN HP ${Math.round(this.titanHp)}%</div>`,
      topCenter: `HEAT ${Math.round(this.heat)}% (Q: VENT)`,
      topRight: `<div style="font-size:11px;color:#38bdf8;">SCORE ${this.score}</div>`,
      bottomLeft: `Space: Railgun • E: Missiles • Shift: Jump-Jets • Q: Vent`,
      bottomRight: `<div style="font-size:11px;">Canyon Siege</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default VanguardRigCanyonSiege;
