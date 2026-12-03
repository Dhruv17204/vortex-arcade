import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class TougeLegendsMidnightRun extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Brake • A/D: Steer • Space: Drift / Gutter-Hook • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x050814,
      fogColor: 0x0b1324,
      fogDensity: 0.014,
      skyColor: 0x312e81,
      groundColor: 0x0f172a,
      sunColor: 0x93c5fd,
      sunIntensity: 1.1
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2100 + this.level * 200;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.driftAngle = 0;
    this.tireTemp = 35;
    this.brakeFade = 0;
    this.driftPoints = 0;
    this.timeLeft = 82;

    const forestTex = createSurfaceTexture('turf', 14, 90);
    const forestFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(240, this.trackLength + 300),
      new THREE.MeshStandardMaterial({ map: forestTex, color: 0x0f2e1f, roughness: 0.95 })
    );
    forestFloor.rotation.x = -Math.PI / 2;
    forestFloor.position.set(0, -0.05, -this.trackLength / 2);
    scene.add(forestFloor);

    const roadTex = createRoadTexture({ asphalt: '#141821', edge: '#ef4444', dash: '#e2e8f0', lanes: 2, repeatY: 110 });
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.5 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.trackLength / 2);
    scene.add(road);

    // Cedar trees, volcanic rocks & glowing lanterns
    const cedarMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.9 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let z = -30; z > -this.trackLength; z -= 42) {
      for (const side of [-9.5, 9.5]) {
        const tree = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 6), cedarMat);
        tree.position.set(side * 1.3, 5, z);
        scene.add(tree);
      }
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.45), lanternMat);
      lantern.position.set(z % 84 === 0 ? -7.6 : 7.6, 1.8, z);
      scene.add(lantern);
    }

    this.player = createVehicleMesh({ bodyColor: 0xf8fafc, accentColor: 0x111827, style: 'hypercar' });
    scene.add(this.player);

    // Tandem cat-and-mouse rival
    this.rival = createVehicleMesh({ bodyColor: 0xfacc15, accentColor: 0xef4444, style: 'hypercar' });
    this.rivalZ = -18;
    scene.add(this.rival);

    camera.position.set(0, 4.4, 9.2);
  }

  curveOffset(z) {
    return Math.sin(z * 0.012) * 3.8;
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const drifting = this.input.anyDown(['Space', 'ShiftLeft']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    const maxSpd = 74;
    if (throttle) {
      this.speed = Math.min(maxSpd, this.speed + 33 * dt);
    } else if (brake) {
      const effBrake = 60 * (1 - this.brakeFade * 0.45);
      this.speed = Math.max(0, this.speed - effBrake * dt);
      this.brakeFade = Math.min(1, this.brakeFade + 0.35 * dt);
    } else {
      this.speed = Math.max(0, this.speed - 12 * dt);
    }
    if (!brake) this.brakeFade = Math.max(0, this.brakeFade - 0.2 * dt);

    // Gutter-hook drift bonus near road edges (|x| > 4.2)
    const inGutter = Math.abs(this.x) > 4.2 && Math.abs(this.x) < 6.4;
    if (drifting && steer !== 0 && this.speed > 20) {
      this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, steer * 0.35, 8 * dt);
      this.tireTemp = Math.min(100, this.tireTemp + 16 * dt);
      const mult = inGutter ? 2.2 : 1;
      this.driftPoints += this.speed * 1.4 * mult * dt;
      if (Math.random() < 0.65) {
        this.fx3d?.spawn(this.x, 0.3, this.z + 1.8, { count: 3, color: inGutter ? '#f97316' : '#e2e8f0', speed: 5.5, gravity: 1.5 });
      }
    } else {
      this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, 0, 8 * dt);
      this.tireTemp = Math.max(30, this.tireTemp - 10 * dt);
    }

    const curveForce = Math.cos(this.z * 0.012) * 6.5;
    this.x = Math.max(-6.4, Math.min(6.4, this.x + (steer * 16 - curveForce * 0.35) * dt));
    this.z -= this.speed * dt;

    this.player.position.set(this.x, 0, this.z);
    this.player.rotation.y = -this.driftAngle;

    this.rivalZ -= (60 + this.level * 1.2) * dt;
    this.rival.position.set(Math.sin(this.rivalZ * 0.025) * 3.5, 0, this.rivalZ);

    this.ctx3d.camera.position.set(this.x * 0.65, 4.3, this.z + 9.2);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.3, this.z - 18);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.4 + this.driftPoints + (this.z < this.rivalZ ? 300 : 0));

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.z <= this.rivalZ ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    const inGutter = Math.abs(this.x) > 4.2 && Math.abs(this.x) < 6.4;
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#f97316;">TOUGE VOLCANIC PASS</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 2.9)} KM/H</div><div style="font-size:11px;color:${inGutter ? '#4ade80' : '#94a3b8'};">${inGutter ? 'GUTTER HOOK ACTIVE (2.2x)' : 'Tire Temp: ' + Math.round(this.tireTemp) + '°C'}</div>`,
      topCenter: `DRIFT PTS ${Math.round(this.driftPoints)} • ${this.z <= this.rivalZ ? 'LEADING' : 'CHASING'}`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Space + A/D: Gutter-Hook Drift • Stay near edges`,
      bottomRight: `<div style="font-size:11px;color:#f97316;">BRAKE FADE</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.brakeFade * 100)}%;height:100%;background:#ef4444;"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default TougeLegendsMidnightRun;
