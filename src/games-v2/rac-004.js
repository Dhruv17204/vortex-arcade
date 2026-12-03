import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class WildlandsRallyBeyondLimits extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Brake • A/D: Steer • E: Field Repair • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x334155,
      fogColor: 0x64748b,
      fogDensity: 0.008,
      skyColor: 0xe2e8f0,
      groundColor: 0x3f2e21,
      sunColor: 0xfff7ed
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2200 + this.level * 200;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.suspension = 100;
    this.repairsLeft = 2;
    this.timeLeft = 86;

    // Alpine ground with procedural PBR stone texture
    const stoneTex = createSurfaceTexture('stone', 18, 90);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(320, this.trackLength + 300),
      new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x64748b, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, -this.trackLength / 2);
    scene.add(ground);

    const roadTex = createRoadTexture({ asphalt: '#5c4033', edge: '#cbd5e1', dash: '#a8a29e', lanes: 2, repeatY: 100 });
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(15, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.trackLength / 2);
    scene.add(road);

    // Pine trees & glacial bridges
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.2 });
    this.hazards = [];
    for (let z = -60; z > -this.trackLength; z -= 80) {
      for (const side of [-11, 11]) {
        const pine = new THREE.Mesh(new THREE.ConeGeometry(2.5, 9, 6), pineMat);
        pine.position.set(side, 4.5, z);
        scene.add(pine);
      }
      if (Math.abs(z) % 240 === 0) {
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(8, 22), iceMat);
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(((Math.abs(z) / 80) % 3 - 1) * 3.2, 0.02, z);
        scene.add(patch);
        this.hazards.push({ type: 'BLACK ICE', x: patch.position.x, z });
      }
    }

    this.player = createVehicleMesh({ bodyColor: 0x22c55e, accentColor: 0xfacc15, style: 'hypercar' });
    scene.add(this.player);

    camera.position.set(0, 4.8, 9.8);
  }

  getSurface() {
    const d = Math.abs(this.z);
    if (d > this.trackLength * 0.65) return 'SNOW & ICE';
    if (d > this.trackLength * 0.35) return 'ALPINE MUD';
    return 'GRAVEL TRAIL';
  }

  update(dt) {
    if (this.input.consumePress('KeyE') && this.repairsLeft > 0 && this.suspension < 95) {
      this.repairsLeft--;
      this.suspension = 100;
      this.fx3d?.spawn(this.x, 1.1, this.z, { count: 16, color: '#4ade80', speed: 10 });
      if (this.sound?.score) this.sound.score();
    }

    const surf = this.getSurface();
    const gripFactor = surf === 'SNOW & ICE' ? 0.62 : (surf === 'ALPINE MUD' ? 0.78 : 1.0);
    const dmgPenalty = 0.55 + 0.45 * (this.suspension / 100);
    const maxSpd = 76 * dmgPenalty;

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);

    if (throttle) this.speed = Math.min(maxSpd, this.speed + 32 * dt);
    else if (brake) this.speed = Math.max(0, this.speed - 56 * dt);
    else this.speed = Math.max(0, this.speed - 14 * dt);

    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.x = Math.max(-6.8, Math.min(6.8, this.x + steer * 17 * gripFactor * dt));
    this.z -= this.speed * dt;

    // Check ice hazards
    this.paceCall = 'CLEAR STRAIGHT';
    for (const h of this.hazards) {
      const dz = this.z - h.z;
      if (dz > 0 && dz < 75) this.paceCall = `CAUTION: ${h.type} AHEAD`;
      if (Math.abs(dz) < 10 && Math.abs(this.x - h.x) < 4) {
        this.suspension = Math.max(20, this.suspension - 16 * dt);
      }
    }

    this.player.position.set(this.x, Math.sin(this.z * 0.25) * 0.08, this.z);
    this.player.rotation.z = -steer * 0.09;
    if (this.speed > 20 && Math.random() < 0.4) {
      this.fx3d?.spawn(this.x, 0.25, this.z + 2.1, { count: 2, color: surf === 'SNOW & ICE' ? '#e0f2fe' : '#a8a29e', speed: 4.5, gravity: 5 });
    }

    this.ctx3d.camera.position.set(this.x * 0.6, 4.8, this.z + 9.8);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.4, this.z - 20);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.5 + this.suspension * 5);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.suspension >= 65 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">${this.getSurface()}</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 2.8)} KM/H</div><div style="font-size:11px;">Repairs: ${this.repairsLeft} (Press E)</div>`,
      topCenter: `CO-DRIVER: ${this.paceCall}`,
      topRight: `<div style="font-size:11px;color:#facc15;">STAGE TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `A/D: Counter-Steer • E: Field Repair`,
      bottomRight: `<div style="font-size:11px;color:#4ade80;">SUSPENSION</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.suspension)}%;height:100%;background:${this.suspension > 50 ? '#22c55e' : '#ef4444'};"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default WildlandsRallyBeyondLimits;
