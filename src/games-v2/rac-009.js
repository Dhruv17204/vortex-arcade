import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class RallyMastersCountryside extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Brake • A/D: Steer • Space: Handbrake Hairpin • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0xb45309,
      fogColor: 0xd97706,
      fogDensity: 0.005,
      skyColor: 0xfef3c7,
      groundColor: 0x3f6212,
      sunColor: 0xfde68a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2100 + this.level * 180;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.sector = 1;
    this.timeLeft = 80;

    const turfTex = createSurfaceTexture('turf', 22, 95);
    const meadow = new THREE.Mesh(
      new THREE.PlaneGeometry(300, this.trackLength + 300),
      new THREE.MeshStandardMaterial({ map: turfTex, color: 0x65a30d, roughness: 0.9 })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(0, -0.04, -this.trackLength / 2);
    scene.add(meadow);

    const roadTex = createRoadTexture({ asphalt: '#57534e', edge: '#facc15', dash: '#e7e5e4', lanes: 2, repeatY: 110 });
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.75 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.trackLength / 2);
    scene.add(road);

    // Stone cottages & autumn vineyard trees
    const cottageMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
    const vineMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.85 });
    for (let z = -70; z > -this.trackLength; z -= 85) {
      for (const side of [-13, 13]) {
        if (Math.abs(z) % 170 === 0) {
          const house = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 8), cottageMat);
          house.position.set(side, 2.5, z);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(6, 3, 4), roofMat);
          roof.position.set(side, 6.5, z);
          roof.rotation.y = Math.PI / 4;
          scene.add(house, roof);
        } else {
          const tree = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6), vineMat);
          tree.position.set(side, 2.6, z);
          scene.add(tree);
        }
      }
    }

    this.player = createVehicleMesh({ bodyColor: 0x2563eb, accentColor: 0xf8fafc, style: 'hypercar' });
    scene.add(this.player);
    camera.position.set(0, 4.6, 9.4);
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const handbrake = this.input.anyDown(['Space']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    const sectorIdx = Math.min(3, Math.floor((Math.abs(this.z) / this.trackLength) * 3) + 1);
    this.sector = sectorIdx;
    const isCobble = sectorIdx === 2;
    const grip = isCobble ? 0.78 : 1.0;

    if (handbrake) {
      this.speed = Math.max(12, this.speed - 42 * dt);
      if (Math.random() < 0.55) this.fx3d?.spawn(this.x, 0.25, this.z + 1.8, { count: 3, color: '#d6d3d1', speed: 5.5, gravity: 4 });
    } else if (throttle) {
      this.speed = Math.min(76, this.speed + 34 * dt);
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 58 * dt);
    } else {
      this.speed = Math.max(0, this.speed - 12 * dt);
    }

    const turnMult = handbrake ? 24 : 17;
    this.x = Math.max(-6.2, Math.min(6.2, this.x + steer * turnMult * grip * dt));
    this.z -= this.speed * dt;

    this.player.position.set(this.x, 0, this.z);
    this.player.rotation.y = handbrake ? -steer * 0.35 : -steer * 0.08;

    this.ctx3d.camera.position.set(this.x * 0.6, 4.6, this.z + 9.4);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.4, this.z - 20);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.55);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.timeLeft > 15 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    const surface = this.sector === 1 ? 'GRAVEL' : (this.sector === 2 ? 'COBBLESTONE VILLAGE' : 'VINEYARD TARMAC');
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">SECTOR ${this.sector}/3 • ${surface}</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 2.9)} KM/H</div>`,
      topCenter: `RALLY MASTERS`,
      topRight: `<div style="font-size:11px;color:#facc15;">SPLIT TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Space: Handbrake Hairpin • A/D: Counter-Steer`,
      bottomRight: `<div style="font-size:11px;">Progress: ${Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100))}%</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default RallyMastersCountryside;
