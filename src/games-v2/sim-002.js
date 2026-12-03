import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class HarvestHorizonValley extends BaseThreeGame {
  getControls() {
    return 'WASD: Move Farmer • 1: Plant Wheat • 2: Plant Berry • E: Irrigate/Harvest • Watch Market Price • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0284c7, fogColor: 0xbae6fd, fogDensity: 0.0055, skyColor: 0xe0f2fe, groundColor: 0x166534, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.plots = Array.from({ length: 4 }, (_, i) => ({
      x: (i - 1.5) * 4.5,
      crop: null,
      growth: 0,
      watered: false,
      fertility: 1.0,
      mesh: null
    }));
    const turfTex = createSurfaceTexture('turf', 8, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 32), new THREE.MeshStandardMaterial({ map: turfTex, color: 0x22c55e, roughness: 0.85 }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Classic Red Homestead Barn & Fence Backdrop
    const barn = new THREE.Mesh(new THREE.BoxGeometry(6, 4.2, 4.5), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 }));
    barn.position.set(0, 2.1, -9);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 5.4, -9);
    scene.add(barn, roof);

    const soilTex = createSurfaceTexture('sand', 2, 2);
    for (const p of this.plots) {
      const soil = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 3.4), new THREE.MeshStandardMaterial({ map: soilTex, color: 0x78350f, roughness: 0.9 }));
      soil.position.set(p.x, 0.17, 0);
      scene.add(soil);
      const plant = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.6), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }));
      plant.position.set(p.x, 0.45, 0);
      plant.visible = false;
      scene.add(plant);
      p.mesh = plant;
    }

    // Farmer with Overall Outfit & Straw Hat
    this.farmer = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.75), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    const fHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfdba74 }));
    fHead.position.y = 0.9;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xfde047 }));
    hat.position.y = 1.15;
    this.farmer.add(fBody, fHead, hat);
    this.farmer.position.set(-6.75, 0.9, 3);
    scene.add(this.farmer);
    this.fx = -6.75; this.fz = 3;
    this.gold = 120; this.marketMult = 1.2; this.marketTimer = 0;
    camera.position.set(0, 13, 15);
    camera.lookAt(0, 0, 0);
  }
  nearestPlot() {
    let best = this.plots[0], bestD = Infinity;
    for (const p of this.plots) {
      const d = Math.hypot(p.x - this.fx, 0 - this.fz);
      if (d < bestD) { bestD = d; best = p; }
    }
    return bestD < 4.5 ? best : null;
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.fx = Math.max(-10, Math.min(10, this.fx + mx * 9 * dt));
    this.fz = Math.max(-6, Math.min(6, this.fz + mz * 9 * dt));
    this.farmer.position.set(this.fx, 0.9, this.fz);

    const plot = this.nearestPlot();
    if (plot) {
      if (this.input.consumePress('Digit1') && !plot.crop && this.gold >= 20) {
        this.gold -= 20; plot.crop = 'wheat'; plot.growth = 0.2; plot.mesh.visible = true;
        plot.mesh.material.color.setHex(0xfacc15); this.sound?.click?.();
      }
      if (this.input.consumePress('Digit2') && !plot.crop && this.gold >= 35) {
        this.gold -= 35; plot.crop = 'berry'; plot.growth = 0.2; plot.mesh.visible = true;
        plot.mesh.material.color.setHex(0xa855f7); this.sound?.click?.();
      }
      if (this.input.consumePress('KeyE')) {
        if (plot.crop && plot.growth >= 1) {
          const val = Math.round((plot.crop === 'berry' ? 95 : 55) * this.marketMult * plot.fertility);
          this.gold += val;
          plot.crop = null; plot.growth = 0; plot.watered = false; plot.mesh.visible = false;
          plot.fertility = Math.max(0.6, plot.fertility - 0.15);
          this.sound?.collect?.();
        } else if (plot.crop) {
          plot.watered = true; plot.growth = Math.min(1, plot.growth + 0.45);
          this.sound?.score?.();
        }
      }
    }

    this.marketTimer += dt;
    if (this.marketTimer >= 5) {
      this.marketTimer = 0;
      this.marketMult = this.marketMult > 1.1 ? 0.95 : 1.35;
    }
    for (const p of this.plots) {
      if (!p.crop) { p.fertility = Math.min(1.0, p.fertility + 0.04 * dt); continue; }
      p.growth = Math.min(1, p.growth + (p.watered ? 0.28 : 0.12) * dt);
      p.mesh.scale.y = 0.5 + p.growth * 3.5;
    }
    this.reportScore(this.gold);
    this.renderHud(`HARVEST HORIZON | GOLD: $${this.gold}/$380 | MARKET: ${this.marketMult.toFixed(2)}x | 1/2: PLANT • E: WATER/HARVEST`);
    if (this.gold >= 380) this.finishStage(3);
  }
}
export default HarvestHorizonValley;
