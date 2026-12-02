import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class CourtKingsStreet3v3 extends BaseThreeGame {
  getControls() {
    return 'WASD: Dribble • E: Crossover Ankle-Breaker • Space: Shoot Basket • F: Block/Steal • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x3b1d4a,
      fogColor: 0x581c87,
      fogDensity: 0.005,
      skyColor: 0xfdba74,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.myPts = 0;
    this.aiPts = 0;
    this.px = 0; this.pz = 8;
    this.ax = 0; this.az = -2;
    this.aiStun = 0;
    this.clock = 65;

    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 22),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
    );
    court.rotation.x = -Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.09, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 4.2, -9.5);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.2, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    board.position.set(0, 4.8, -10.4);
    scene.add(court, rim, board);

    this.player = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 1.0), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.defender = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 1.0), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    scene.add(this.player, this.defender, this.ball);

    camera.position.set(0, 11, 18);
    camera.lookAt(0, 2, -4);
  }

  update(dt) {
    if (this.aiStun > 0) this.aiStun -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px = THREE.MathUtils.clamp(this.px + mx * 12 * dt, -8, 8);
    this.pz = THREE.MathUtils.clamp(this.pz + mz * 12 * dt, -8, 9.5);

    if (this.input.consumePress('KeyE')) {
      this.px = THREE.MathUtils.clamp(this.px + (mx >= 0 ? 2.8 : -2.8), -8, 8);
      if (Math.hypot(this.ax - this.px, this.az - this.pz) < 4.5) {
        this.aiStun = 1.6;
        if (this.sound?.click) this.sound.click();
      }
    }

    if (this.input.consumePress('Space')) {
      const distToHoop = Math.hypot(this.px, this.pz + 9.5);
      const defNear = this.aiStun <= 0 && Math.hypot(this.ax - this.px, this.az - this.pz) < 2.2;
      if (!defNear && distToHoop < 16) {
        const pts = distToHoop > 10 ? 3 : 2;
        this.myPts += pts;
        this.reportScore(this.myPts * 150);
        if (this.sound?.score) this.sound.score();
      } else {
        if (this.sound?.hit) this.sound.hit();
      }
    }

    if (this.aiStun <= 0) {
      this.ax = THREE.MathUtils.clamp(this.ax + Math.sign(this.px - this.ax) * 6.5 * dt, -8, 8);
      this.az = THREE.MathUtils.clamp(this.az + Math.sign(this.pz - 1.8 - this.az) * 6.5 * dt, -8, 8);
    }

    this.player.position.set(this.px, 1.05, this.pz);
    this.defender.position.set(this.ax, 1.05, this.az);
    this.ball.position.set(this.px + 0.55, 0.8 + Math.abs(Math.sin(performance.now() * 0.01)) * 0.6, this.pz - 0.4);

    this.clock -= dt;
    if (this.myPts >= 11) {
      this.finishStage(3);
    } else if (this.clock <= 0) {
      if (this.myPts > this.aiPts) this.finishStage(2);
      else this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#f97316;">STREET 3v3 ROOFTOP</div><div style="font-size:20px;font-weight:800;">YOU ${this.myPts} - ${this.aiPts} CPU</div>`,
      topCenter: this.aiStun > 0 ? 'ANKLE BREAKER! SHOOT!' : 'FIRST TO 11 PTS',
      topRight: `<div style="font-size:11px;color:#facc15;">CLOCK</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.clock).toFixed(1)}s</div>`,
      bottomLeft: `WASD: Dribble • E: Crossover • Space: Shoot`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default CourtKingsStreet3v3;
