import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class GrandSlamCourt extends BaseThreeGame {
  getControls() {
    return 'WASD: Court Footwork • Space: Topspin Drive / Serve • E: Slice Drop • F: Deep Lob • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0f172a,
      fogColor: 0x1e293b,
      fogDensity: 0.004,
      skyColor: 0xbae6fd,
      groundColor: 0x1e3a8a,
      sunColor: 0xfffbeb
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.playerPts = 0;
    this.aiPts = 0;
    this.px = 0;
    this.pz = 12;
    this.ax = 0;
    this.az = -12;
    this.bx = 0; this.by = 1.2; this.bz = 10.5;
    this.bvx = 0; this.bvy = 0; this.bvz = 0;
    this.serving = true;

    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 28),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 })
    );
    court.rotation.x = -Math.PI / 2;
    const net = new THREE.Mesh(
      new THREE.BoxGeometry(16, 1.1, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    net.position.set(0, 0.55, 0);
    scene.add(court, net);

    this.player = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.9), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.ai = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.9), new THREE.MeshStandardMaterial({ color: 0xf43f5e }));
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshStandardMaterial({ color: 0xa3e635 }));
    scene.add(this.player, this.ai, this.ball);

    camera.position.set(0, 10.5, 22);
    camera.lookAt(0, 0, -2);
  }

  strikeBall(speedZ, liftY) {
    this.serving = false;
    const aimX = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : (this.input.anyDown(['KeyA', 'ArrowLeft']) ? -1 : 0)) * 6;
    this.bvx = (aimX - this.bx) * 0.65;
    this.bvz = speedZ;
    this.bvy = liftY;
    if (this.sound?.hit) this.sound.hit();
  }

  resetPoint() {
    this.serving = true;
    this.bx = this.px;
    this.by = 1.2;
    this.bz = this.pz - 1.2;
    this.bvx = 0; this.bvy = 0; this.bvz = 0;
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px = THREE.MathUtils.clamp(this.px + mx * 14 * dt, -7.5, 7.5);
    this.pz = THREE.MathUtils.clamp(this.pz + mz * 12 * dt, 2, 13.5);

    if (this.serving) {
      this.bx = this.px;
      this.bz = this.pz - 1.2;
      if (this.input.consumePress('Space')) this.strikeBall(-24, 5.5);
    } else {
      if (this.bz > 0 && Math.hypot(this.bx - this.px, this.bz - this.pz) < 2.8) {
        if (this.input.consumePress('Space')) this.strikeBall(-25, 5.5);
        else if (this.input.consumePress('KeyE')) this.strikeBall(-15, 4.2);
        else if (this.input.consumePress('KeyF')) this.strikeBall(-18, 9.5);
      }

      this.bvy -= 14 * dt;
      this.bx += this.bvx * dt;
      this.by += this.bvy * dt;
      this.bz += this.bvz * dt;
      if (this.by < 0.26) { this.by = 0.26; this.bvy = Math.abs(this.bvy) * 0.72; }

      // AI court tracking & return
      this.ax = THREE.MathUtils.clamp(this.ax + Math.sign(this.bx - this.ax) * 9.5 * dt, -7.2, 7.2);
      if (this.bz < -10 && this.bvz < 0 && Math.abs(this.bx - this.ax) < 2.4) {
        this.bvx = (Math.random() - 0.5) * 8;
        this.bvz = 21;
        this.bvy = 5.5;
        if (this.sound?.hit) this.sound.hit();
      }

      if (this.bz < -15) {
        this.playerPts++;
        this.reportScore(this.playerPts * 250);
        if (this.sound?.score) this.sound.score();
        this.resetPoint();
      } else if (this.bz > 15) {
        this.aiPts++;
        this.resetPoint();
      }
    }

    this.player.position.set(this.px, 0.95, this.pz);
    this.ai.position.set(this.ax, 0.95, this.az);
    this.ball.position.set(this.bx, this.by, this.bz);

    if (this.playerPts >= 4 && this.playerPts - this.aiPts >= 2) {
      this.finishStage(this.aiPts <= 1 ? 3 : 2);
    } else if (this.aiPts >= 4 && this.aiPts - this.playerPts >= 2) {
      this.failGame();
    }
  }

  renderHud() {
    const mapScore = (p) => ['0', '15', '30', '40', 'AD'][Math.min(4, p)];
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">GRAND SLAM COURT</div><div style="font-size:20px;font-weight:800;">YOU ${mapScore(this.playerPts)} - ${mapScore(this.aiPts)} CPU</div>`,
      topCenter: this.serving ? 'PRESS SPACE TO SERVE' : 'RALLY IN PROGRESS',
      topRight: `<div style="font-size:11px;color:#facc15;">SCORE</div><div style="font-size:18px;font-weight:800;">${this.score}</div>`,
      bottomLeft: `WASD: Footwork • Space: Topspin • E: Slice • F: Lob`,
      bottomRight: `<div style="font-size:11px;">Hard Court Tour</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default GrandSlamCourt;
