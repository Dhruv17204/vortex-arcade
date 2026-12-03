import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class SuperOverCricketPro extends BaseThreeGame {
  getControls() {
    return 'A/D: Aim Shot Angle • Space: Timed Bat Swing • E: Toggle Powerplay Loft • Chase Target in 6 Balls! • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x064e3b,
      fogColor: 0x065f46,
      fogDensity: 0.0038,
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
    this.swingTimer = 0;

    // Oval outfield + clay pitch
    const turfTex = createSurfaceTexture('turf', 12, 12);
    const oval = new THREE.Mesh(
      new THREE.CylinderGeometry(48, 48, 0.4, 40),
      new THREE.MeshStandardMaterial({ map: turfTex, color: 0x22c55e, roughness: 0.85 })
    );
    oval.position.y = -0.2;

    const pitchTex = createSurfaceTexture('sand', 2, 8);
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.08, 22),
      new THREE.MeshStandardMaterial({ map: pitchTex, color: 0xe7c697, roughness: 0.9 })
    );

    const creaseMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (const cz of [8.6, 9.5, -9.5]) {
      const cLine = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.14), creaseMat);
      cLine.rotation.x = -Math.PI / 2;
      cLine.position.set(0, 0.05, cz);
      scene.add(cLine);
    }

    const innerRing = new THREE.Mesh(new THREE.RingGeometry(23.8, 24.1, 48), creaseMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.04;
    const rope = new THREE.Mesh(
      new THREE.TorusGeometry(45, 0.28, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25 })
    );
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.28;

    // Stadium tiered stands & floodlight towers
    const standRing = new THREE.Mesh(
      new THREE.CylinderGeometry(54, 49, 6.5, 36, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, side: THREE.DoubleSide, roughness: 0.85 })
    );
    standRing.position.y = 3.2;
    scene.add(oval, pitch, innerRing, rope, standRing);

    for (const ang of [-2.4, -0.7, 0.7, 2.4]) {
      const fx = Math.sin(ang) * 53;
      const fz = Math.cos(ang) * 53;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 18, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      pole.position.set(fx, 9, fz);
      const flood = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 0.8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      flood.position.set(fx, 18, fz);
      flood.lookAt(0, 0, 0);
      scene.add(pole, flood);
    }

    // Wickets + bails at both ends
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    for (const wz of [9.5, -9.5]) {
      for (const sx of [-0.28, 0, 0.28]) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), stumpMat);
        s.position.set(sx, 0.5, wz);
        scene.add(s);
      }
      const bail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.07), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
      bail.position.set(0, 1.02, wz);
      scene.add(bail);
    }

    // Articulated Batter with pads, helmet & animated bat
    this.batter = new THREE.Group();
    const pads = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.48), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    pads.position.y = 0.4;
    const jersey = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.82, 0.52), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    jersey.position.y = 1.15;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.3 }));
    helmet.position.y = 1.75;
    this.batPivot = new THREE.Group();
    this.batPivot.position.set(0.5, 1.0, 0.15);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 0.08), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 }));
    blade.position.y = -0.45;
    this.batPivot.add(blade);
    this.batter.add(pads, jersey, helmet, this.batPivot);
    this.batter.position.set(-0.7, 0, 8.6);
    scene.add(this.batter);

    // Distant Bowler figure
    const bowler = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 0.6), new THREE.MeshStandardMaterial({ color: 0xe11d48 }));
    bowler.position.set(0.35, 0.92, -12.5);
    scene.add(bowler);

    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.15 })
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
        this.swingTimer = 0.25;
        const timing = 1 - Math.abs(this.ballPos.z - 8.2) / 2.5;
        const scored = this.loftMode ? (timing > 0.45 ? 6 : 4) : (timing > 0.45 ? 4 : 2);
        this.runs += scored;
        this.ballsLeft--;
        this.lastCall = scored === 6 ? 'MASSIVE SIX!' : (scored === 4 ? 'CRACKING FOUR!' : `${scored} RUNS!`);
        this.reportScore(this.runs * 100);
        this.ballVel.set(Math.sin(this.aimAngle) * 28, this.loftMode ? 12 : 4, -26);
        this.fx3d?.spawn(this.ballPos.x, this.ballPos.y, this.ballPos.z, { count: scored === 6 ? 18 : 10, color: scored === 6 ? 0xfacc15 : 0x38bdf8, speed: 9 });
        if (this.sound?.score) this.sound.score();
        this.ballActive = false;
        this.waitTimer = 0.85;
      } else if (this.ballPos.z >= 10.5 && !this.hitThisBall) {
        this.ballsLeft--;
        this.wickets++;
        this.lastCall = 'CLEAN BOWLED!';
        this.fx3d?.spawn(0, 0.9, 9.5, { count: 14, color: 0xef4444, speed: 7 });
        if (this.sound?.hit) this.sound.hit();
        this.ballActive = false;
        this.waitTimer = 0.85;
      }
    }

    this.ball.position.copy(this.ballPos);
    this.batter.rotation.y = -this.aimAngle * 0.5;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    this.batPivot.rotation.x = this.swingTimer > 0 ? -1.4 : 0.15;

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
