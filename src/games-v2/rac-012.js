import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class CargoKingsSummitHaul extends BaseThreeGame {
  getControls() {
    return 'W/S: Throttle/Brake • A/D: Steer • E: Low-Gear Winch Torque • Keep Cargo Balanced! • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x334155,
      fogColor: 0x475569,
      fogDensity: 0.007,
      skyColor: 0xcbd5e1,
      groundColor: 0x3f2e21,
      sunColor: 0xfef3c7
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 1900 + this.level * 180;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.lowGear = false;
    this.cargoIntegrity = 100;
    this.cargoTilt = 0;
    this.timeLeft = 92;

    const valleyTex = createSurfaceTexture('turf', 16, 90);
    const valley = new THREE.Mesh(
      new THREE.PlaneGeometry(280, this.trackLength + 300),
      new THREE.MeshStandardMaterial({ map: valleyTex, color: 0x365314, roughness: 0.92 })
    );
    valley.rotation.x = -Math.PI / 2;
    valley.position.set(0, -0.05, -this.trackLength / 2);
    scene.add(valley);

    const roadTex = createRoadTexture({ asphalt: '#44403c', edge: '#f59e0b', dash: '#a8a29e', lanes: 2, repeatY: 95 });
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.trackLength / 2);
    scene.add(road);

    // Timber bridges & mountain depots
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
    for (let z = -90; z > -this.trackLength; z -= 110) {
      for (const side of [-10, 10]) {
        const pine = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 6), pineMat);
        pine.position.set(side, 5, z);
        scene.add(pine);
      }
      if (Math.abs(z) % 330 === 0) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 32), timberMat);
        bridge.position.set(0, 0.05, z);
        scene.add(bridge);
      }
    }

    this.truck = createVehicleMesh({ bodyColor: 0xd97706, accentColor: 0x1e293b, style: 'monster' });
    this.crate = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.4, 2.4),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })
    );
    this.crate.position.set(0, 2.5, -0.7);
    this.truck.add(this.crate);
    scene.add(this.truck);

    camera.position.set(0, 5.8, 11.5);
  }

  update(dt) {
    if (this.input.consumePress('KeyE')) {
      this.lowGear = !this.lowGear;
      if (this.sound?.click) this.sound.click();
    }

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    const maxSpd = this.lowGear ? 42 : 66;
    const accel = this.lowGear ? 40 : 26;
    if (throttle) this.speed = Math.min(maxSpd, this.speed + accel * dt);
    else if (brake) this.speed = Math.max(0, this.speed - 52 * dt);
    else this.speed = Math.max(0, this.speed - 12 * dt);

    this.x = Math.max(-5.8, Math.min(5.8, this.x + steer * 13 * dt));
    this.z -= this.speed * dt;

    // Cargo center-of-gravity tilt physics
    const targetTilt = steer * (this.speed / 55) * (this.lowGear ? 0.45 : 1.0);
    this.cargoTilt = THREE.MathUtils.lerp(this.cargoTilt, targetTilt, 6 * dt);
    if (Math.abs(this.cargoTilt) > 0.65) {
      this.cargoIntegrity = Math.max(0, this.cargoIntegrity - 18 * dt);
    }

    this.truck.position.set(this.x, 0, this.z);
    this.crate.rotation.z = -this.cargoTilt * 0.4;
    if (this.lowGear && this.speed > 10 && Math.random() < 0.4) {
      this.fx3d?.spawn(this.x, 0.35, this.z + 2.4, { count: 2, color: '#d97706', speed: 5, gravity: 5 });
    }

    this.ctx3d.camera.position.set(this.x * 0.6, 5.8, this.z + 11.5);
    this.ctx3d.camera.lookAt(this.x * 0.85, 2.0, this.z - 18);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.45 + this.cargoIntegrity * 6);

    if (this.cargoIntegrity <= 0 || this.timeLeft <= 0) {
      this.failGame();
    } else if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.cargoIntegrity >= 75 ? 3 : 2);
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">SUMMIT HAUL</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 2.1)} KM/H</div><div style="font-size:11px;">Gear: ${this.lowGear ? 'LOW TORQUE' : 'HIGH RANGE'} (E)</div>`,
      topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100))}% TO DEPOT`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `E: Toggle Low-Gear Torque • Smooth steering protects cargo`,
      bottomRight: `<div style="font-size:11px;color:#4ade80;">CARGO INTEGRITY</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.cargoIntegrity)}%;height:100%;background:${this.cargoIntegrity > 50 ? '#22c55e' : '#ef4444'};"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default CargoKingsSummitHaul;
