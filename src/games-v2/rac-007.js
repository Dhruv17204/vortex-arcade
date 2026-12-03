import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class MonsterCrushQuarryArena extends BaseThreeGame {
  getControls() {
    return 'W/S: Drive • A/D: Steer • Space: Torque Boost • Crush Junk Cars & Clear Ramps • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x3b2f2f,
      fogColor: 0x4b3b34,
      fogDensity: 0.006,
      skyColor: 0xfde68a,
      groundColor: 0x451a03,
      sunColor: 0xfef3c7
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.timeLeft = 75;
    this.crushed = 0;
    this.targetCrush = 8 + this.level * 2;
    this.x = 0;
    this.z = 0;
    this.y = 0;
    this.vy = 0;
    this.yaw = 0;
    this.speed = 0;
    this.torqueBoost = 100;

    // Quarry floor with textured dirt & rocks
    const dirtTex = createSurfaceTexture('sand', 14, 14);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ map: dirtTex, color: 0xa16207, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Quarry walls & ramps
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 10), rockMat);
      wall.position.set(Math.cos(ang) * 78, 7, Math.sin(ang) * 78);
      wall.rotation.y = ang + Math.PI / 2;
      scene.add(wall);
    }

    this.ramps = [];
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
    for (const [rx, rz] of [[-25, -25], [25, -25], [0, 30]]) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(10, 1.4, 12), rampMat);
      ramp.position.set(rx, 0.7, rz);
      ramp.rotation.x = -0.22;
      scene.add(ramp);
      this.ramps.push({ x: rx, z: rz });
    }

    // Crushable junk cars
    this.junkCars = [];
    const cols = [0xef4444, 0x3b82f6, 0xeab308, 0xa855f7];
    for (let i = 0; i < this.targetCrush + 4; i++) {
      const ang = (i / (this.targetCrush + 4)) * Math.PI * 2;
      const rad = 18 + (i % 3) * 16;
      const car = createVehicleMesh({ bodyColor: cols[i % cols.length], accentColor: 0x111827, style: 'hypercar' });
      car.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      car.rotation.y = ang;
      scene.add(car);
      this.junkCars.push({ mesh: car, x: car.position.x, z: car.position.z, crushed: false });
    }

    this.player = createVehicleMesh({ bodyColor: 0x22c55e, accentColor: 0xfacc15, style: 'monster' });
    scene.add(this.player);

    camera.position.set(0, 9, 16);
  }

  update(dt) {
    const throttle = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const boost = this.input.anyDown(['Space', 'ShiftLeft']) && this.torqueBoost > 5;

    if (boost) {
      this.speed = Math.min(46, this.speed + 42 * dt);
      this.torqueBoost = Math.max(0, this.torqueBoost - 30 * dt);
      if (Math.random() < 0.45) this.fx3d?.spawn(this.x, this.y + 0.4, this.z, { count: 3, color: '#facc15', speed: 7, gravity: 7 });
    } else {
      this.torqueBoost = Math.min(100, this.torqueBoost + 14 * dt);
      if (throttle !== 0) this.speed = THREE.MathUtils.clamp(this.speed + throttle * 32 * dt, -20, 34);
      else this.speed *= Math.pow(0.25, dt);
    }

    this.yaw -= steer * 2.2 * dt * (this.speed >= 0 ? 1 : -1);
    this.x = THREE.MathUtils.clamp(this.x - Math.sin(this.yaw) * this.speed * dt, -68, 68);
    this.z = THREE.MathUtils.clamp(this.z - Math.cos(this.yaw) * this.speed * dt, -68, 68);

    // Ramp jump
    for (const r of this.ramps) {
      if (this.y <= 0.1 && Math.abs(this.x - r.x) < 5.5 && Math.abs(this.z - r.z) < 6 && Math.abs(this.speed) > 15) {
        this.vy = 11;
      }
    }
    this.vy -= 24 * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (this.y === 0) this.vy = 0;

    this.player.position.set(this.x, this.y, this.z);
    this.player.rotation.y = this.yaw;
    this.player.rotation.x = this.y > 0 ? this.vy * 0.03 : 0;

    // Crush cars
    for (const jc of this.junkCars) {
      if (jc.crushed) continue;
      if (Math.hypot(jc.x - this.x, jc.z - this.z) < 3.6) {
        jc.crushed = true;
        jc.mesh.scale.y = 0.25;
        this.crushed++;
        this.fx3d?.spawn(jc.x, 1.0, jc.z, { count: 22, color: '#f97316', speed: 14 });
        this.reportScore(this.crushed * 250);
        if (this.sound?.score) this.sound.score();
      }
    }

    const camX = this.x + Math.sin(this.yaw) * 14;
    const camZ = this.z + Math.cos(this.yaw) * 14;
    this.ctx3d.camera.position.set(camX, 7.5 + this.y * 0.5, camZ);
    this.ctx3d.camera.lookAt(this.x, 1.5 + this.y, this.z);

    this.timeLeft -= dt;
    if (this.crushed >= this.targetCrush) {
      this.finishStage(this.timeLeft > 25 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#f59e0b;">QUARRY ARENA</div><div style="font-size:18px;font-weight:800;">CRUSHED ${this.crushed}/${this.targetCrush}</div>`,
      topCenter: `MONSTER CRUSH`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Hit Ramps & Crush Junk Cars • Space: Torque Boost`,
      bottomRight: `<div style="font-size:11px;color:#22c55e;">AXLE TORQUE</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.torqueBoost)}%;height:100%;background:#22c55e;"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default MonsterCrushQuarryArena;
