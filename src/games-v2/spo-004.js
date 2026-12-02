import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class AlpineWinterGames extends BaseThreeGame {
  getControls() {
    return 'A/D: Carve Slalom Gates • Shift: Aero Tuck • Space: Ski-Jump Launch • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x7dd3fc,
      fogColor: 0xbae6fd,
      fogDensity: 0.005,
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

    const snow = new THREE.Mesh(
      new THREE.PlaneGeometry(44, this.trackLength + 200),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    snow.rotation.x = -Math.PI / 2;
    snow.position.set(0, 0, -this.trackLength / 2);
    scene.add(snow);

    // Slalom gates
    this.gates = [];
    for (let i = 1; i <= 16; i++) {
      const gz = -i * (this.trackLength / 17);
      const gx = Math.sin(i * 1.1) * 7;
      const col = i % 2 === 0 ? 0xef4444 : 0x2563eb;
      const mat = new THREE.MeshStandardMaterial({ color: col });
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 6), mat);
      p1.position.set(gx - 2.6, 1.5, gz);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 6), mat);
      p2.position.set(gx + 2.6, 1.5, gz);
      scene.add(p1, p2);
      this.gates.push({ x: gx, z: gz, cleared: false });
    }

    this.skier = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.8, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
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
        if (this.sound?.score) this.sound.score();
      }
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
