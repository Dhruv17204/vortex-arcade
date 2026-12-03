import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class AquaRushArchipelagoGP extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • A/D: Steer • Space: Trim Jump / Wake Boost • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0ea5e9,
      fogColor: 0x38bdf8,
      fogDensity: 0.004,
      skyColor: 0xe0f2fe,
      groundColor: 0x0369a1,
      sunColor: 0xfef9c3
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2200 + this.level * 200;
    this.z = 0;
    this.x = 0;
    this.y = 0;
    this.vy = 0;
    this.speed = 0;
    this.slalomChain = 0;
    this.timeLeft = 78;

    const waterTex = createSurfaceTexture('water', 24, 95);
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(420, this.trackLength + 400),
      new THREE.MeshStandardMaterial({ map: waterTex, color: 0x0ea5e9, roughness: 0.16, metalness: 0.45 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, 0, -this.trackLength / 2);
    scene.add(ocean);

    // Coral islands & floating buoys
    const islandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
    const palmMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
    for (let z = -100; z > -this.trackLength; z -= 140) {
      for (const side of [-28, 28]) {
        const isl = new THREE.Mesh(new THREE.CylinderGeometry(8, 12, 3, 7), islandMat);
        isl.position.set(side, 1, z);
        const top = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 5), palmMat);
        top.position.set(side, 5, z);
        scene.add(isl, top);
      }
    }

    this.buoys = [];
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.35 });
    for (let i = 1; i <= 18; i++) {
      const bz = -i * (this.trackLength / 19);
      const bx = Math.sin(i * 1.2) * 8;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.2, 10), buoyMat);
      b.position.set(bx, 1, bz);
      scene.add(b);
      this.buoys.push({ mesh: b, x: bx, z: bz, cleared: false });
    }

    // Hydroplane speedboat
    this.boat = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.65, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.5 })
    );
    hull.position.y = 0.45;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.5, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 })
    );
    canopy.position.set(0, 0.9, -0.2);
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.14, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e })
    );
    fin.position.set(0, 1.0, -2.2);
    this.boat.add(hull, canopy, fin);
    scene.add(this.boat);

    camera.position.set(0, 4.6, 10);
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const jump = this.input.consumePress('Space');
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (throttle) this.speed = Math.min(78, this.speed + 35 * dt);
    else if (brake) this.speed = Math.max(0, this.speed - 52 * dt);
    else this.speed = Math.max(0, this.speed - 12 * dt);

    if (jump && this.y <= 0.1 && this.speed > 20) {
      this.vy = 8.5;
      this.fx3d?.spawn(this.x, 0.4, this.z + 2, { count: 14, color: '#e0f2fe', speed: 8 });
      if (this.sound?.jump) this.sound.jump();
    }
    this.vy -= 22 * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (this.y === 0) this.vy = 0;

    this.x = Math.max(-14, Math.min(14, this.x + steer * 19 * dt));
    this.z -= this.speed * dt;

    const waveBob = Math.sin(performance.now() * 0.008 + this.z * 0.1) * 0.16;
    if (this.y <= 0.15 && this.speed > 28 && Math.random() < 0.45) {
      this.fx3d?.spawn(this.x, 0.25, this.z + 2.6, { count: 2, color: '#bae6fd', speed: 5 });
    }
    this.boat.position.set(this.x, this.y + waveBob, this.z);
    this.boat.rotation.z = -steer * 0.18;
    this.boat.rotation.x = this.y > 0 ? this.vy * 0.03 : 0.04;

    for (const b of this.buoys) {
      if (!b.cleared && Math.abs(b.z - this.z) < 4 && Math.abs(b.x - this.x) < 4.5) {
        b.cleared = true;
        b.mesh.material.color.setHex(0x22c55e);
        this.slalomChain++;
        this.speed = Math.min(96, this.speed + 12);
        this.fx3d?.spawn(this.x, 1.0, this.z, { count: 14, color: '#facc15', speed: 10 });
        if (this.sound?.score) this.sound.score();
      }
    }

    this.ctx3d.camera.position.set(this.x * 0.6, 4.5 + this.y * 0.4, this.z + 10);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.2, this.z - 22);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.45 + this.slalomChain * 130);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.slalomChain >= 10 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">ARCHIPELAGO GP</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 1.9)} KNOTS</div><div style="font-size:11px;">Buoy Slalom: ${this.slalomChain}/18</div>`,
      topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100))}% LAGOON`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Pass near orange buoys for Slalom Boost • Space: Wave Jump`,
      bottomRight: `<div style="font-size:11px;">Hydroplane Trim: ${this.y > 0.2 ? 'AIRBORNE' : 'PLANING'}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default AquaRushArchipelagoGP;
