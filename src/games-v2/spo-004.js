import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class AlpineWinterGames extends BaseThreeGame {
  getControls() {
    return 'A/D: Carve Slalom Gates • Shift: Aero Tuck • Space: Ski-Jump Launch • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x7dd3fc,
      fogColor: 0xbae6fd,
      fogDensity: 0.0042,
      skyColor: 0xf0f9ff,
      groundColor: 0xcbd5e1,
      sunColor: 0xffffff
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 1900 + this.level * 150;
    this.z = 0;
    this.x = 0;
    this.y = 0;
    this.vy = 0;
    this.speed = 30;
    this.gatesCleared = 0;
    this.timeLeft = 65;

    const snowTex = createSurfaceTexture('sand', 8, 90);
    const snow = new THREE.Mesh(
      new THREE.PlaneGeometry(54, this.trackLength + 240),
      new THREE.MeshStandardMaterial({ map: snowTex, color: 0xf8fafc, roughness: 0.65 })
    );
    snow.rotation.x = -Math.PI / 2;
    snow.position.set(0, 0, -this.trackLength / 2);
    scene.add(snow);

    // Groomed alpine piste track ribbon & blue safety edges
    const piste = new THREE.Mesh(
      new THREE.PlaneGeometry(24, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 })
    );
    piste.rotation.x = -Math.PI / 2;
    piste.position.set(0, 0.02, -this.trackLength / 2);
    scene.add(piste);

    // Alpine Pine Trees flanking the run
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.8 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    for (let z = -30; z > -this.trackLength; z -= 38) {
      for (const side of [-1, 1]) {
        const tx = side * (20 + Math.abs(Math.sin(z * 0.13)) * 5);
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 2.2, 6), trunkMat);
        trunk.position.y = 1.1;
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5.5, 7), leafMat);
        foliage.position.y = 4.2;
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 7), capMat);
        snowCap.position.y = 6.0;
        tree.add(trunk, foliage, snowCap);
        tree.position.set(tx, 0, z);
        scene.add(tree);
      }
    }

    // Slalom gates with overhead banner cloth
    this.gates = [];
    for (let i = 1; i <= 16; i++) {
      const gz = -i * (this.trackLength / 17);
      const gx = Math.sin(i * 1.1) * 7;
      const col = i % 2 === 0 ? 0xef4444 : 0x2563eb;
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.2 });
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), mat);
      p1.position.set(gx - 2.6, 1.6, gz);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), mat);
      p2.position.set(gx + 2.6, 1.6, gz);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.9, 0.1),
        new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.75 })
      );
      banner.position.set(gx, 2.75, gz);
      scene.add(p1, p2, banner);
      this.gates.push({ x: gx, z: gz, cleared: false });
    }

    // Articulated Alpine Skier with twin skis, suit & helmet
    this.skier = new THREE.Group();
    const skiMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.4 });
    for (const sx of [-0.32, 0.32]) {
      const ski = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 2.3), skiMat);
      ski.position.set(sx, -0.85, -0.1);
      this.skier.add(ski);
    }
    const suit = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.25, 0.75),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
    );
    suit.position.y = -0.1;
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
    );
    helm.position.set(0, 0.75, -0.15);
    this.skier.add(suit, helm);
    scene.add(this.skier);
    camera.position.set(0, 5, 10);
  }

  update(dt) {
    const tuck = this.input.anyDown(['ShiftLeft', 'ShiftRight', 'KeyW', 'ArrowUp']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (this.input.consumePress('Space') && this.y <= 0.1) {
      this.vy = 10;
      if (this.sound?.jump) this.sound.jump();
    }
    this.vy -= 22 * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (this.y === 0) this.vy = 0;

    const maxSpd = tuck ? 84 : 66;
    this.speed = THREE.MathUtils.lerp(this.speed, maxSpd, 2.2 * dt);
    this.x = THREE.MathUtils.clamp(this.x + steer * (tuck ? 14 : 20) * dt, -16, 16);
    this.z -= this.speed * dt;

    this.skier.position.set(this.x, this.y + 0.9, this.z);
    this.skier.rotation.z = -steer * 0.25;

    for (const g of this.gates) {
      if (!g.cleared && Math.abs(g.z - this.z) < 4 && Math.abs(g.x - this.x) < 3.4) {
        g.cleared = true;
        this.gatesCleared++;
        this.timeLeft += 1.5;
        this.fx3d?.spawn(this.x, this.y + 1.2, this.z, { count: 12, color: 0xfacc15, speed: 7 });
        if (this.sound?.score) this.sound.score();
      }
    }
    if (this.y <= 0.1 && Math.abs(steer) > 0 && Math.random() < 0.4) {
      this.fx3d?.spawn(this.x, 0.1, this.z + 0.8, { count: 2, color: 0xf8fafc, speed: 3 });
    }

    this.ctx3d.camera.position.set(this.x * 0.6, 4.8 + this.y * 0.4, this.z + 9.5);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.2, this.z - 20);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.4 + this.gatesCleared * 160);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.gatesCleared >= 10 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#0284c7;">ALPINE WINTER GAMES</div><div style="font-size:18px;font-weight:800;">GATES ${this.gatesCleared}/16</div><div style="font-size:11px;">${Math.round(this.speed * 2.1)} KM/H</div>`,
      topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100))}% RUN`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `A/D: Carve Gates • Shift: Tuck • Space: Ski Jump`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default AlpineWinterGames;
