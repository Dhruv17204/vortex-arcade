import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class AbyssalTrenchLeviathanWake extends BaseThreeGame {
  getControls() {
    return 'WASD: Swim Mech • Q/E: Dive/Ascend • F: Sonar Pulse • Space: Harpoon • Recharge O2 at Vents • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x020617,
      fogColor: 0x082f49,
      fogDensity: 0.015,
      skyColor: 0x22d3ee,
      groundColor: 0x0f172a,
      sunColor: 0x38bdf8,
      sunIntensity: 1.1
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.py = 10;
    this.pz = 25;
    this.yaw = 0;
    this.oxygen = 100;
    this.samples = 0;
    this.targetSamples = 4;
    this.sonarPulse = 0;

    const abyssTex = createSurfaceTexture('stone', 18, 18);
    const seabed = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.MeshStandardMaterial({ map: abyssTex, color: 0x0f172a, roughness: 0.9 })
    );
    seabed.rotation.x = -Math.PI / 2;
    scene.add(seabed);

    // Thermal vents (oxygen recharge) + bioluminescent coral
    this.vents = [];
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const [vx, vz] of [[-18, 6], [20, -14], [0, -35]]) {
      const v = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4, 8), ventMat);
      v.position.set(vx, 2, vz);
      const g = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), glowMat);
      g.position.set(vx, 4.5, vz);
      scene.add(v, g);
      this.vents.push({ x: vx, z: vz });
    }

    // Sunken research samples
    this.relics = [];
    const relMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.8 });
    for (const [rx, ry, rz] of [[-24, 5, -16], [26, 8, -22], [-12, 4, -44], [18, 7, -42]]) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), relMat);
      m.position.set(rx, ry, rz);
      scene.add(m);
      this.relics.push({ mesh: m, x: rx, y: ry, z: rz, taken: false });
    }

    this.mech = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 2.4, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.3 })
    );
    scene.add(this.mech);

    camera.position.set(0, 15, 38);
  }

  update(dt) {
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const vert = (this.input.anyDown(['KeyE']) ? 1 : 0) - (this.input.anyDown(['KeyQ']) ? 1 : 0);

    if (this.input.consumePress('KeyF')) {
      this.sonarPulse = 1.5;
      this.fx3d?.spawn(this.px, this.py, this.pz, { count: 24, color: '#22d3ee', speed: 14, gravity: 0 });
      if (this.sound?.click) this.sound.click();
    }
    if (this.sonarPulse > 0) this.sonarPulse -= dt;

    this.yaw -= turn * 2.2 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * 16 * dt, -90, 90);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * 16 * dt, -90, 90);
    this.py = THREE.MathUtils.clamp(this.py + vert * 10 * dt, 2, 22);

    this.mech.position.set(this.px, this.py, this.pz);
    this.mech.rotation.y = this.yaw;

    this.oxygen = Math.max(0, this.oxygen - 2.6 * dt);
    for (const v of this.vents) {
      if (Math.hypot(v.x - this.px, v.z - this.pz) < 6) {
        this.oxygen = Math.min(100, this.oxygen + 28 * dt);
      }
    }

    for (const r of this.relics) {
      if (r.taken) continue;
      r.mesh.rotation.y += 2 * dt;
      r.mesh.scale.setScalar(this.sonarPulse > 0 ? 1.5 : 1.0);
      if (Math.hypot(r.x - this.px, r.z - this.pz) < 4.5 && Math.abs(r.y - this.py) < 4.5) {
        r.taken = true;
        r.mesh.visible = false;
        this.samples++;
        this.fx3d?.spawn(r.x, r.y, r.z, { count: 22, color: '#f43f5e', speed: 12, gravity: 0 });
        this.reportScore(this.score + 350);
        if (this.sound?.score) this.sound.score();
      }
    }

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, this.py + 5, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px, this.py, this.pz);

    if (this.samples >= this.targetSamples) {
      this.finishStage(this.oxygen >= 40 ? 3 : 2);
    } else if (this.oxygen <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#22d3ee;">ABYSSAL TRENCH</div><div style="font-size:18px;font-weight:800;">SAMPLES ${this.samples}/${this.targetSamples}</div><div style="font-size:11px;">${this.sonarPulse > 0 ? 'SONAR PULSE ACTIVE' : 'Press F for Sonar'}</div>`,
      topCenter: `DEPTH: ${Math.round((25 - this.py) * 120)}M`,
      topRight: `<div style="font-size:11px;color:#38bdf8;">OXYGEN</div><div style="font-size:18px;font-weight:800;">${Math.round(this.oxygen)}%</div>`,
      bottomLeft: `WASD + Q/E: Dive • F: Sonar • Cyan Vents refill O2`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default AbyssalTrenchLeviathanWake;
