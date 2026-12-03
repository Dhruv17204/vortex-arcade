import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class MetroDriverRushDispatch extends BaseThreeGame {
  getControls() {
    return 'W/S: Drive/Brake • A/D: Steer • Stop in Glowing Zones to Pick Up & Drop Off Passengers • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0f172a,
      fogColor: 0x1e293b,
      fogDensity: 0.006,
      skyColor: 0x93c5fd,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.faresDelivered = 0;
    this.targetFares = 5 + Math.min(4, Math.floor(this.level / 2));
    this.hasPassenger = false;
    this.patience = 100;
    this.combo = 1;
    this.timeLeft = 90;

    const roadTex = createRoadTexture({ asphalt: '#1e293b', edge: '#facc15', dash: '#f8fafc', lanes: 4, repeatY: 140 });
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 3200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.5 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -1500);
    scene.add(road);

    // Midtown buildings & stone sidewalks
    const sideTex = createSurfaceTexture('stone', 14, 120);
    const sidewalk = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 3200),
      new THREE.MeshStandardMaterial({ map: sideTex, color: 0x475569, roughness: 0.85 })
    );
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(0, -0.05, -1500);
    scene.add(sidewalk);

    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    for (let z = -50; z > -3000; z -= 90) {
      for (const side of [-18, 18]) {
        const h = 18 + (Math.abs(z) % 28);
        const b = new THREE.Mesh(new THREE.BoxGeometry(12, h, 16), bldgMat);
        b.position.set(side, h / 2, z);
        scene.add(b);
      }
    }

    // Traffic
    this.traffic = [];
    for (let i = 0; i < 18; i++) {
      const m = createVehicleMesh({ bodyColor: 0x94a3b8, accentColor: 0xef4444, style: 'hypercar' });
      const lx = [-6, -2, 2, 6][i % 4];
      const lz = -120 - i * 140;
      m.position.set(lx, 0, lz);
      scene.add(m);
      this.traffic.push({ mesh: m, x: lx, z: lz, speed: 16 + (i % 3) * 4 });
    }

    // Active pickup / dropoff beacon
    this.zoneMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 0.25, 20),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.75 })
    );
    scene.add(this.zoneMesh);
    this.spawnNextZone();

    this.player = createVehicleMesh({ bodyColor: 0xfacc15, accentColor: 0x111827, style: 'hypercar' });
    scene.add(this.player);
    camera.position.set(0, 5.2, 10.5);
  }

  spawnNextZone() {
    this.zoneX = [-6, 6][Math.floor(Math.random() * 2)];
    this.zoneZ = this.z - (160 + Math.random() * 110);
    this.zoneMesh.position.set(this.zoneX, 0.14, this.zoneZ);
    this.zoneMesh.material.color.setHex(this.hasPassenger ? 0x38bdf8 : 0x22c55e);
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (throttle) this.speed = Math.min(70, this.speed + 34 * dt);
    else if (brake) this.speed = Math.max(0, this.speed - 65 * dt);
    else this.speed = Math.max(0, this.speed - 14 * dt);

    this.x = Math.max(-8.2, Math.min(8.2, this.x + steer * 19 * dt));
    this.z -= this.speed * dt;
    this.player.position.set(this.x, 0, this.z);

    if (this.hasPassenger) {
      this.patience = Math.max(0, this.patience - 4.5 * dt);
    }

    for (const tr of this.traffic) {
      tr.z -= tr.speed * dt;
      if (tr.z > this.z + 25) tr.z -= 2400;
      tr.mesh.position.z = tr.z;
      if (Math.abs(tr.z - this.z) < 3.5 && Math.abs(tr.x - this.x) < 1.8) {
        this.speed *= 0.4;
        this.patience = Math.max(0, this.patience - 15);
        tr.z -= 120;
        this.fx3d?.spawn(this.x, 0.9, this.z - 1, { count: 16, color: '#f97316', speed: 11 });
        if (this.sound?.hit) this.sound.hit();
      }
    }

    // Zone pickup/dropoff
    if (Math.abs(this.z - this.zoneZ) < 6 && Math.abs(this.x - this.zoneX) < 4.5) {
      if (!this.hasPassenger) {
        this.hasPassenger = true;
        this.patience = 100;
        this.fx3d?.spawn(this.x, 1.2, this.z, { count: 16, color: '#4ade80', speed: 10 });
        this.spawnNextZone();
        if (this.sound?.score) this.sound.score();
      } else {
        this.hasPassenger = false;
        this.faresDelivered++;
        this.combo = Math.min(5, this.combo + 1);
        this.timeLeft += 8;
        this.fx3d?.spawn(this.x, 1.3, this.z, { count: 22, color: '#38bdf8', speed: 12 });
        this.reportScore(this.score + Math.round(250 * this.combo * (0.5 + this.patience / 200)));
        if (this.sound?.score) this.sound.score();
        if (this.faresDelivered >= this.targetFares) {
          this.finishStage(this.patience >= 50 ? 3 : 2);
          return;
        }
        this.spawnNextZone();
      }
    } else if (this.z < this.zoneZ - 25) {
      // Missed zone -> respawn ahead
      this.combo = 1;
      this.spawnNextZone();
    }

    this.ctx3d.camera.position.set(this.x * 0.6, 5.2, this.z + 10.5);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.4, this.z - 20);

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    const distToZone = Math.max(0, Math.round(this.z - this.zoneZ));
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#facc15;">METRO DISPATCH</div><div style="font-size:18px;font-weight:800;">FARES ${this.faresDelivered}/${this.targetFares} (x${this.combo})</div><div style="font-size:11px;color:${this.hasPassenger ? '#38bdf8' : '#4ade80'};">${this.hasPassenger ? 'DROP-OFF' : 'PICK-UP'} IN ${distToZone}M</div>`,
      topCenter: `${Math.round(this.speed * 2.7)} KM/H`,
      topRight: `<div style="font-size:11px;color:#facc15;">SHIFT TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Enter ${this.hasPassenger ? 'Cyan' : 'Green'} Beacon Zone`,
      bottomRight: `<div style="font-size:11px;color:#4ade80;">PASSENGER PATIENCE</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.patience)}%;height:100%;background:${this.patience > 40 ? '#22c55e' : '#ef4444'};"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default MetroDriverRushDispatch;
