import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class VanguardRigCanyonSiege extends BaseThreeGame {
  getControls() {
    return 'WASD: Mech Walk • Space: Railgun • E: Salvo Missiles • Shift: Jump-Jets • Q: Vent Heat • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x451a03, fogColor: 0x78350f, fogDensity: 0.006, skyColor: 0xfde68a, groundColor: 0x7c2d12, sunColor: 0xfef08a };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.py = 0; this.vy = 0; this.pz = 20; this.yaw = 0;
    this.heat = 0; this.titanHp = 100; this.shots = [];

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    this.titan = new THREE.Mesh(new THREE.BoxGeometry(5, 8, 4), new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.6 }));
    this.titan.position.set(0, 4, -22);
    scene.add(this.titan);

    this.mech = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 2.0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6 }));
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

    if (this.input.anyDown(['ShiftLeft', 'ShiftRight']) && this.py < 12) this.vy = 10;
    this.vy -= 20 * dt;
    this.py = Math.max(0, this.py + this.vy * dt);
    if (this.py === 0) this.vy = 0;

    if (this.input.consumePress('KeyQ')) this.heat = Math.max(0, this.heat - 45);
    this.heat = Math.max(0, this.heat - 8 * dt);

    if ((this.input.consumePress('Space') || this.input.consumePress('KeyE')) && this.heat < 90) {
      const isMissile = this.input.isDown('KeyE');
      this.heat = Math.min(100, this.heat + (isMissile ? 24 : 14));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), new THREE.MeshBasicMaterial({ color: isMissile ? 0xfacc15 : 0x22d3ee }));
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
