import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class NeonVelocityHyperloop extends BaseThreeGame {
  getControls() {
    return 'W/Up: Accelerate • A/D: Steer • Space: Air-Brake • Ride Cyan Rails to Charge • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x050214,
      fogColor: 0x1e1b4b,
      fogDensity: 0.0085,
      skyColor: 0x818cf8,
      groundColor: 0x0f172a,
      sunColor: 0x38bdf8
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2500 + this.level * 220;
    this.z = 0;
    this.x = 0;
    this.speed = 32;
    this.energy = 60;
    this.chain = 0;
    this.timeLeft = 75;

    const cyberTex = createSurfaceTexture('cyber', 18, 95);
    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(340, this.trackLength + 300),
      new THREE.MeshStandardMaterial({ map: cyberTex, color: 0x1e1b4b, roughness: 0.55 })
    );
    abyss.rotation.x = -Math.PI / 2;
    abyss.position.set(0, -1.2, -this.trackLength / 2);
    scene.add(abyss);

    const roadTex = createRoadTexture({ asphalt: '#090d1f', edge: '#06b6d4', dash: '#a855f7', lanes: 3, repeatY: 130 });
    const tube = new THREE.Mesh(
      new THREE.PlaneGeometry(16, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.25, metalness: 0.6 })
    );
    tube.rotation.x = -Math.PI / 2;
    tube.position.set(0, 0, -this.trackLength / 2);
    scene.add(tube);

    // Energy rails + Cyberpunk towers
    const railMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const rx of [-5.2, 0, 5.2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, this.trackLength), railMat);
      rail.position.set(rx, 0.03, -this.trackLength / 2);
      scene.add(rail);
    }

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x312e81, emissiveIntensity: 0.5 });
    for (let z = -100; z > -this.trackLength; z -= 110) {
      for (const sx of [-18, 18]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(8, 36 + (Math.abs(z) % 25), 8), towerMat);
        b.position.set(sx, 10, z);
        scene.add(b);
      }
    }

    // Boost pads
    this.pads = [];
    const padMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 1; i <= 18; i++) {
      const px = [-5.2, 0, 5.2][i % 3];
      const pz = -i * (this.trackLength / 19);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 6), padMat);
      pad.position.set(px, 0.07, pz);
      scene.add(pad);
      this.pads.push({ x: px, z: pz, hit: false });
    }

    this.player = createVehicleMesh({ bodyColor: 0x38bdf8, accentColor: 0xf43f5e, style: 'hover' });
    scene.add(this.player);
    camera.position.set(0, 4.4, 9.6);
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const airBrake = this.input.anyDown(['Space', 'KeyS', 'ArrowDown']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    // Charging on rails
    const onRail = Math.min(Math.abs(this.x + 5.2), Math.abs(this.x), Math.abs(this.x - 5.2)) < 0.85;
    if (onRail) this.energy = Math.min(100, this.energy + 22 * dt);

    const maxSpd = 88 + (this.energy > 40 ? 12 : 0);
    if (airBrake) this.speed = Math.max(18, this.speed - 75 * dt);
    else if (throttle) this.speed = Math.min(maxSpd, this.speed + 42 * dt);
    else this.speed = Math.max(24, this.speed - 10 * dt);

    const turnRate = airBrake ? 28 : 20;
    this.x = Math.max(-6.8, Math.min(6.8, this.x + steer * turnRate * dt));
    this.z -= this.speed * dt;

    for (const p of this.pads) {
      if (!p.hit && Math.abs(p.z - this.z) < 4.5 && Math.abs(p.x - this.x) < 2.2) {
        p.hit = true;
        this.chain++;
        this.speed = Math.min(115, this.speed + 22);
        this.energy = Math.min(100, this.energy + 18);
        this.fx3d?.spawn(this.x, 0.8, this.z, { count: 16, color: '#22d3ee', speed: 12 });
        if (this.sound?.score) this.sound.score();
      }
    }

    if (onRail && Math.random() < 0.45) {
      this.fx3d?.spawn(this.x, 0.3, this.z + 1.9, { count: 2, color: '#22d3ee', speed: 6, gravity: 2 });
    }
    this.player.position.set(this.x, 0.15 + Math.sin(performance.now() * 0.008) * 0.1, this.z);
    this.player.rotation.z = -steer * 0.14;

    this.ctx3d.camera.position.set(this.x * 0.6, 4.4, this.z + 9.6);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.3, this.z - 22);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.45 + this.chain * 140);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.chain >= 10 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#22d3ee;">HYPERLOOP MAG-TUBE</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 3.8)} KM/H</div><div style="font-size:11px;">Pad Chain: x${this.chain}</div>`,
      topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100))}% TUBE CLEARED`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Ride Cyan Rails to Charge • Space: Air-Brake`,
      bottomRight: `<div style="font-size:11px;color:#22d3ee;">MAG ENERGY</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.energy)}%;height:100%;background:linear-gradient(90deg,#22d3ee,#a855f7);"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default NeonVelocityHyperloop;
