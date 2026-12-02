import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class SuperOverCricketPro extends BaseThreeGame {
  getControls() {
    return 'A/D: Aim Shot Angle • Space: Timed Bat Swing • E: Toggle Powerplay Loft • Chase Target in 6 Balls! • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x064e3b,
      fogColor: 0x065f46,
      fogDensity: 0.004,
      skyColor: 0xe0f2fe,
      groundColor: 0x14532d,
      sunColor: 0xfef3c7
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.runs = 0;
    this.targetRuns = 12 + this.level * 2;
    this.ballsLeft = 6;
    this.wickets = 0;
    this.maxWickets = 2;
    this.aimAngle = 0;
    this.loftMode = false;
    this.ballActive = false;
    this.ballPos = new THREE.Vector3(0, 1.2, -18);
    this.ballVel = new THREE.Vector3(0, 0, 18);
    this.waitTimer = 0.9;
    this.lastCall = 'READY FOR DELIVERY 1';

    // Oval outfield + pitch
    const oval = new THREE.Mesh(
      new THREE.CylinderGeometry(48, 48, 0.4, 32),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
    );
    oval.position.y = -0.2;
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.06, 22),
      new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.9 })
    );
    scene.add(oval, pitch);

    // Wickets & Batter
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
    for (const sx of [-0.3, 0, 0.3]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), stumpMat);
      s.position.set(sx, 0.5, 9.5);
      scene.add(s);
    }

    this.batter = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.9, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
    );
    this.batter.position.set(-0.7, 0.95, 8.6);
    scene.add(this.batter);

    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xdc2626 })
    );
    scene.add(this.ball);

    camera.position.set(0, 6.5, 18);
    camera.lookAt(0, 1, -4);
  }

  bowlNext() {
    if (this.ballsLeft <= 0 || this.wickets >= this.maxWickets) return;
    this.ballActive = true;
    this.hitThisBall = false;
    this.ballPos.set((Math.random() - 0.5) * 0.6, 1.5, -12);
    this.ballVel.set((Math.random() - 0.5) * 1.2, -1.5, 19);
  }

  update(dt) {
    const aimIn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.aimAngle = THREE.MathUtils.clamp(this.aimAngle + aimIn * 2.0 * dt, -1.1, 1.1);
    if (this.input.consumePress('KeyE')) {
      this.loftMode = !this.loftMode;
      if (this.sound?.click) this.sound.click();
    }

    if (!this.ballActive) {
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) this.bowlNext();
    } else {
      this.ballPos.addScaledVector(this.ballVel, dt);
      this.ballVel.y -= 4 * dt;
      if (this.ballPos.y < 0.28) {
        this.ballPos.y = 0.28;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.65;
      }

      if (this.input.consumePress('Space') && !this.hitThisBall && this.ballPos.z > 5.2 && this.ballPos.z < 10.2) {
        this.hitThisBall = true;
        const timing = 1 - Math.abs(this.ballPos.z - 8.2) / 2.5;
        const scored = this.loftMode ? (timing > 0.45 ? 6 : 4) : (timing > 0.45 ? 4 : 2);
        this.runs += scored;
        this.ballsLeft--;
        this.lastCall = scored === 6 ? 'MASSIVE SIX!' : (scored === 4 ? 'CRACKING FOUR!' : `${scored} RUNS!`);
        this.reportScore(this.runs * 100);
        this.ballVel.set(Math.sin(this.aimAngle) * 28, this.loftMode ? 12 : 4, -26);
        if (this.sound?.score) this.sound.score();
        this.ballActive = false;
        this.waitTimer = 0.85;
      } else if (this.ballPos.z >= 10.5 && !this.hitThisBall) {
        this.ballsLeft--;
        this.wickets++;
        this.lastCall = 'CLEAN BOWLED!';
        if (this.sound?.hit) this.sound.hit();
        this.ballActive = false;
        this.waitTimer = 0.85;
      }
    }

    this.ball.position.copy(this.ballPos);
    this.batter.rotation.y = -this.aimAngle * 0.5;

    if (this.runs >= this.targetRuns) {
      this.finishStage(this.wickets === 0 ? 3 : 2);
    } else if (this.ballsLeft <= 0 || this.wickets >= this.maxWickets) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#4ade80;">SUPER OVER CRICKET</div><div style="font-size:20px;font-weight:800;">${this.runs}/${this.wickets} (TARGET ${this.targetRuns})</div>`,
      topCenter: this.lastCall,
      topRight: `<div style="font-size:11px;color:#facc15;">BALLS LEFT</div><div style="font-size:18px;font-weight:800;">${this.ballsLeft}</div>`,
      bottomLeft: `A/D: Shot Angle • Space: Swing • E: ${this.loftMode ? 'LOFTED POWERPLAY' : 'GROUND DRIVE'}`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default SuperOverCricketPro;
