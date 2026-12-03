import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class MotoHorizonCoastalRidge extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • A/D: Lean Steer • Shift: Aero Tuck • Space: Wheelie Burst • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0284c7,
      fogColor: 0x38bdf8,
      fogDensity: 0.004,
      skyColor: 0xe0f2fe,
      groundColor: 0x0369a1,
      sunColor: 0xfef08a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2300 + this.level * 200;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.lean = 0;
    this.wheelie = 0;
    this.tucking = false;
    this.timeLeft = 78;

    const waterTex = createSurfaceTexture('water', 22, 95);
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(400, this.trackLength + 400),
      new THREE.MeshStandardMaterial({ map: waterTex, color: 0x0ea5e9, roughness: 0.18, metalness: 0.45 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(140, -1.5, -this.trackLength / 2);
    scene.add(sea);

    const roadTex = createRoadTexture({ asphalt: '#27303f', edge: '#f8fafc', dash: '#fbbf24', lanes: 2, repeatY: 120 });
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.trackLength / 2);
    scene.add(road);

    // Cliffside rock wall + Coastal Tunnels
    const stoneTex = createSurfaceTexture('stone', 6, 10);
    const cliffMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x9ca3af, roughness: 0.88 });
    const archMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    for (let z = -120; z > -this.trackLength; z -= 140) {
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(16, 26, 90), cliffMat);
      cliff.position.set(-16, 12, z);
      scene.add(cliff);
      if (Math.abs(z) % 420 === 0) {
        const tunnel = new THREE.Mesh(new THREE.TorusGeometry(8.5, 1.3, 6, 12, Math.PI), archMat);
        tunnel.position.set(0, 0, z);
        scene.add(tunnel);
      }
    }

    this.player = createVehicleMesh({ bodyColor: 0xef4444, accentColor: 0xf8fafc, style: 'moto' });
    scene.add(this.player);

    // Coastal traffic
    this.bikes = [];
    for (let i = 0; i < 14; i++) {
      const b = createVehicleMesh({ bodyColor: 0xf59e0b, accentColor: 0x0f172a, style: 'moto' });
      const bx = (i % 2 === 0 ? -3 : 3);
      const bz = -110 - i * 150;
      b.position.set(bx, 0, bz);
      scene.add(b);
      this.bikes.push({ mesh: b, x: bx, z: bz, speed: 24 + (i % 3) * 5 });
    }

    camera.position.set(0, 3.8, 7.8);
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    this.tucking = this.input.anyDown(['ShiftLeft', 'ShiftRight']);
    const wheelieBtn = this.input.anyDown(['Space']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    const maxSpd = this.tucking ? 92 : 78;
    if (wheelieBtn && this.speed > 25) {
      this.wheelie = THREE.MathUtils.lerp(this.wheelie, 0.34, 8 * dt);
      this.speed = Math.min(96, this.speed + 48 * dt);
      if (Math.random() < 0.5) this.fx3d?.spawn(this.x, 0.25, this.z + 1.8, { count: 3, color: '#f97316', speed: 6 });
    } else {
      this.wheelie = THREE.MathUtils.lerp(this.wheelie, 0, 8 * dt);
      if (throttle) this.speed = Math.min(maxSpd, this.speed + 38 * dt);
      else if (brake) this.speed = Math.max(0, this.speed - 65 * dt);
      else this.speed = Math.max(0, this.speed - 12 * dt);
    }

    this.lean = THREE.MathUtils.lerp(this.lean, steer * 0.42, 9 * dt);
    const steerGain = this.tucking ? 14 : 20;
    this.x = Math.max(-6.2, Math.min(6.2, this.x + steer * steerGain * dt));
    this.z -= this.speed * dt;

    this.player.position.set(this.x, 0, this.z);
    this.player.rotation.z = -this.lean;
    this.player.rotation.x = this.wheelie;

    for (const b of this.bikes) {
      b.z -= b.speed * dt;
      if (b.z > this.z + 20) b.z -= 2000;
      b.mesh.position.z = b.z;
      if (Math.abs(b.z - this.z) < 2.6 && Math.abs(b.x - this.x) < 1.2) {
        this.speed *= 0.48;
        b.z -= 90;
        this.fx3d?.spawn(this.x, 0.9, this.z, { count: 16, color: '#facc15', speed: 12 });
        if (this.sound?.hit) this.sound.hit();
      }
    }

    this.ctx3d.camera.position.set(this.x * 0.65, 3.6, this.z + 7.6);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.3, this.z - 20);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.5 + (this.wheelie > 0.15 ? 4 : 0));

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.timeLeft > 15 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">COASTAL RIDGE</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 3.1)} KM/H</div><div style="font-size:11px;">${this.tucking ? 'AERO TUCK' : (this.wheelie > 0.15 ? 'WHEELIE!' : 'UPRIGHT')}</div>`,
      topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100))}% COASTLINE`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Shift: Aero Tuck • Space: Wheelie Burst`,
      bottomRight: `<div style="font-size:11px;">Lean: ${Math.round((this.lean / 0.42) * 45)}°</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default MotoHorizonCoastalRidge;
