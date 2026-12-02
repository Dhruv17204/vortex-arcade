import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class StrikerNationsPitch3D extends BaseThreeGame {
  getControls() {
    return 'WASD: Run • Shift: Sprint • Space: Shoot • E: Pass to Teammate • F: Slide Tackle • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x051329,
      fogColor: 0x091e3a,
      fogDensity: 0.005,
      skyColor: 0x93c5fd,
      groundColor: 0x14532d,
      sunColor: 0xffffff
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.playerScore = 0;
    this.aiScore = 0;
    this.matchTime = 60;
    this.stamina = 100;
    this.tackleCd = 0;
    this.hasBall = true;

    // Stadium pitch (50m wide x 76m long)
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 80),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
    );
    turf.rotation.x = -Math.PI / 2;
    scene.add(turf);

    // Center circle & goals
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const midLine = new THREE.Mesh(new THREE.PlaneGeometry(50, 0.35), lineMat);
    midLine.rotation.x = -Math.PI / 2;
    midLine.position.y = 0.02;
    scene.add(midLine);

    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5 });
    for (const gz of [-38, 38]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 0.3), postMat);
      bar.position.set(0, 3.2, gz);
      scene.add(bar);
    }

    // Player, Teammate, Defender, AI Goalkeeper
    this.player = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 1.1), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.mate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 1.1), new THREE.MeshStandardMaterial({ color: 0x22d3ee }));
    this.defender = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 1.1), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    this.keeper = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, 1.1), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    scene.add(this.player, this.mate, this.defender, this.keeper, this.ball);

    this.resetPositions();
    camera.position.set(0, 22, 34);
  }

  resetPositions() {
    this.px = 0; this.pz = 14;
    this.mx = 9; this.mz = -6;
    this.dx = -6; this.dz = -18;
    this.kx = 0; this.kz = -35;
    this.bx = 0; this.bz = 12;
    this.bvx = 0; this.bvz = 0;
    this.hasBall = true;
  }

  update(dt) {
    if (this.tackleCd > 0) this.tackleCd -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    const sprinting = this.input.anyDown(['ShiftLeft', 'ShiftRight']) && this.stamina > 5;
    if (sprinting && (mx !== 0 || mz !== 0)) this.stamina = Math.max(0, this.stamina - 25 * dt);
    else this.stamina = Math.min(100, this.stamina + 14 * dt);

    const spd = sprinting ? 21 : 14;
    this.px = THREE.MathUtils.clamp(this.px + mx * spd * dt, -24, 24);
    this.pz = THREE.MathUtils.clamp(this.pz + mz * spd * dt, -37, 37);

    // Teammate runs forward
    this.mz = THREE.MathUtils.clamp(this.pz - 12, -30, 20);
    this.mx = this.px > 0 ? -9 : 9;

    // Pass (E)
    if (this.input.consumePress('KeyE') && this.hasBall) {
      this.hasBall = false;
      const d = Math.hypot(this.mx - this.bx, this.mz - this.bz) || 1;
      this.bvx = ((this.mx - this.bx) / d) * 28;
      this.bvz = ((this.mz - this.bz) / d) * 28;
      if (this.sound?.click) this.sound.click();
    }

    // Shoot (Space)
    if (this.input.consumePress('Space') && Math.hypot(this.bx - this.px, this.bz - this.pz) < 4.5) {
      this.hasBall = false;
      const aimX = mx * 5;
      const d = Math.hypot(aimX - this.bx, -39 - this.bz) || 1;
      this.bvx = ((aimX - this.bx) / d) * 42;
      this.bvz = ((-39 - this.bz) / d) * 42;
      if (this.sound?.hit) this.sound.hit();
    }

    // Slide Tackle (F)
    if (this.input.consumePress('KeyF') && this.tackleCd <= 0) {
      this.tackleCd = 0.8;
      if (Math.hypot(this.dx - this.px, this.dz - this.pz) < 5) {
        this.hasBall = true;
        this.dz -= 5;
        this.reportScore(this.score + 50);
      }
    }

    // Dribble or ball physics
    if (this.hasBall) {
      this.bx = this.px;
      this.bz = this.pz - 1.4;
      this.bvx = 0; this.bvz = 0;
    } else {
      this.bx += this.bvx * dt;
      this.bz += this.bvz * dt;
      this.bvx *= Math.pow(0.25, dt);
      this.bvz *= Math.pow(0.25, dt);
      if (Math.hypot(this.bx - this.px, this.bz - this.pz) < 1.8 && Math.hypot(this.bvx, this.bvz) < 15) {
        this.hasBall = true;
      }
      if (Math.hypot(this.bx - this.mx, this.bz - this.mz) < 2.2) {
        this.px = this.mx; this.pz = this.mz;
        this.hasBall = true;
      }
    }

    // Defender & Keeper AI
    const dDist = Math.hypot(this.bx - this.dx, this.bz - this.dz) || 1;
    this.dx += ((this.bx - this.dx) / dDist) * 7.5 * dt;
    this.dz += ((this.bz - this.dz) / dDist) * 7.5 * dt;
    if (dDist < 1.6 && this.hasBall) {
      this.hasBall = false;
      this.bvz = 26;
      this.bvx = (Math.random() - 0.5) * 10;
    }

    this.kx = THREE.MathUtils.clamp(this.kx + Math.sign(this.bx - this.kx) * 6.5 * dt, -5, 5);
    if (Math.hypot(this.bx - this.kx, this.bz - this.kz) < 1.7 && this.bvz < -5) {
      this.bvz = 18;
      this.bvx = (Math.random() - 0.5) * 14;
    }

    // Goal checks
    if (this.bz <= -37.5 && Math.abs(this.bx) < 5.2) {
      this.playerScore++;
      this.reportScore(this.score + 500);
      if (this.sound?.score) this.sound.score();
      this.resetPositions();
    } else if (this.bz >= 37.5 && Math.abs(this.bx) < 5.2) {
      this.aiScore++;
      this.resetPositions();
    }
    this.bx = THREE.MathUtils.clamp(this.bx, -24, 24);
    this.bz = THREE.MathUtils.clamp(this.bz, -38, 38);

    this.player.position.set(this.px, 1, this.pz);
    this.mate.position.set(this.mx, 1, this.mz);
    this.defender.position.set(this.dx, 1, this.dz);
    this.keeper.position.set(this.kx, 1.05, this.kz);
    this.ball.position.set(this.bx, 0.45, this.bz);

    this.ctx3d.camera.position.set(this.bx * 0.4, 20, this.bz * 0.5 + 26);
    this.ctx3d.camera.lookAt(this.bx * 0.5, 0, this.bz * 0.5 - 6);

    this.matchTime -= dt;
    if (this.playerScore >= 3) {
      this.finishStage(3);
    } else if (this.aiScore >= 3) {
      this.failGame();
    } else if (this.matchTime <= 0) {
      if (this.playerScore >= this.aiScore) this.finishStage(this.playerScore > this.aiScore ? 3 : 2);
      else this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">STRIKER NATIONS 3D</div><div style="font-size:20px;font-weight:800;">YOU ${this.playerScore} - ${this.aiScore} CPU</div>`,
      topCenter: `STADIUM MATCH • STAMINA ${Math.round(this.stamina)}%`,
      topRight: `<div style="font-size:11px;color:#facc15;">CLOCK</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.matchTime).toFixed(1)}s</div>`,
      bottomLeft: `WASD: Move • Shift: Sprint • Space: Shoot • E: Pass • F: Tackle`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default StrikerNationsPitch3D;
