import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class StrikerNationsPitch3D extends BaseThreeGame {
  getControls() {
    return 'WASD: Run • Shift: Sprint • Space: Shoot • E: Pass to Teammate • F: Slide Tackle • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x051329,
      fogColor: 0x091e3a,
      fogDensity: 0.0045,
      skyColor: 0x93c5fd,
      groundColor: 0x14532d,
      sunColor: 0xffffff
    };
  }

  _makeAthlete(jerseyCol, shortCol, accentCol, isKeeper = false) {
    const g = new THREE.Group();
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 16),
      new THREE.MeshBasicMaterial({ color: 0x052e16, transparent: true, opacity: 0.45 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.96;
    const shorts = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.48, 0.72),
      new THREE.MeshStandardMaterial({ color: shortCol, roughness: 0.7 })
    );
    shorts.position.y = -0.28;
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.92, 0.78),
      new THREE.MeshStandardMaterial({ color: jerseyCol, roughness: 0.55 })
    );
    torso.position.y = 0.42;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.07, 0.24, 0.8),
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.4 })
    );
    stripe.position.y = 0.52;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 })
    );
    head.position.y = 1.12;
    if (isKeeper) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      cap.position.y = 1.14;
      g.add(cap);
    }
    g.add(shadow, shorts, torso, stripe, head);
    return g;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.playerScore = 0;
    this.aiScore = 0;
    this.matchTime = 60;
    this.stamina = 100;
    this.tackleCd = 0;
    this.hasBall = true;

    // Lush striped stadium turf (54m wide x 80m long)
    const turfTex = createSurfaceTexture('turf', 10, 14);
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 84),
      new THREE.MeshStandardMaterial({ map: turfTex, color: 0x22c55e, roughness: 0.85 })
    );
    turf.rotation.x = -Math.PI / 2;
    scene.add(turf);

    // Pitch chalk markings & penalty boxes
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const addLine = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.025, z);
      scene.add(m);
    };
    addLine(50, 0.35, 0, 0);
    addLine(50, 0.35, 0, -38);
    addLine(50, 0.35, 0, 38);
    addLine(0.35, 76, -25, 0);
    addLine(0.35, 76, 25, 0);
    addLine(22, 0.3, 0, -26);
    addLine(22, 0.3, 0, 26);
    addLine(0.3, 12, -11, -32);
    addLine(0.3, 12, 11, -32);
    addLine(0.3, 12, -11, 32);
    addLine(0.3, 12, 11, 32);

    const centerRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.95, 36), lineMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.03;
    scene.add(centerRing);

    // Goals with posts, crossbars & translucent nets
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.25 });
    const netMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.38 });
    for (const gz of [-38, 38]) {
      const dir = gz < 0 ? -1 : 1;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 0.28), postMat);
      bar.position.set(0, 3.2, gz);
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 8), postMat);
      lp.position.set(-5.2, 1.6, gz);
      const rp = lp.clone();
      rp.position.x = 5.2;
      const net = new THREE.Mesh(new THREE.BoxGeometry(10.2, 3.1, 2.2), netMat);
      net.position.set(0, 1.55, gz + dir * 1.1);
      scene.add(bar, lp, rp, net);
    }

    // Perimeter Stadium Stands & Floodlights
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35 });
    for (const sx of [-31, 31]) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 86), standMat);
      tier.position.set(sx, 2.5, 0);
      const ad = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 82), railMat);
      ad.position.set(sx - Math.sign(sx) * 3.1, 0.6, 0);
      scene.add(tier, ad);
    }
    const endStand = new THREE.Mesh(new THREE.BoxGeometry(64, 5.5, 6), standMat);
    endStand.position.set(0, 2.75, -45);
    scene.add(endStand);
    for (const [fx, fz] of [[-29, -41], [29, -41], [-29, 41], [29, 41]]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 16, 8), standMat);
      mast.position.set(fx, 8, fz);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 1.4, 0.8),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      lamp.position.set(fx, 16.2, fz);
      scene.add(mast, lamp);
    }

    // Articulated Player, Teammate, Defender, AI Goalkeeper & Soccer Ball
    this.player = this._makeAthlete(0x0284c7, 0x0f172a, 0x38bdf8);
    this.mate = this._makeAthlete(0x06b6d4, 0x0f172a, 0xa5f3fc);
    this.defender = this._makeAthlete(0xdc2626, 0x7f1d1d, 0xfca5a5);
    this.keeper = this._makeAthlete(0xeab308, 0x0f172a, 0x1e293b, true);
    this.ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.46, 1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 })
    );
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
      this.fx3d?.spawn(this.bx, 0.5, this.bz, { count: 10, color: 0xf8fafc, speed: 6 });
      if (this.sound?.hit) this.sound.hit();
    }

    // Slide Tackle (F)
    if (this.input.consumePress('KeyF') && this.tackleCd <= 0) {
      this.tackleCd = 0.8;
      if (Math.hypot(this.dx - this.px, this.dz - this.pz) < 5) {
        this.hasBall = true;
        this.dz -= 5;
        this.reportScore(this.score + 50);
        this.fx3d?.spawn(this.px, 0.3, this.pz, { count: 10, color: 0x22c55e, speed: 5 });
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
      this.fx3d?.spawn(this.bx, 1.5, -37.5, { count: 22, color: 0x38bdf8, speed: 10 });
      if (this.sound?.score) this.sound.score();
      this.resetPositions();
    } else if (this.bz >= 37.5 && Math.abs(this.bx) < 5.2) {
      this.aiScore++;
      this.fx3d?.spawn(this.bx, 1.5, 37.5, { count: 16, color: 0xef4444, speed: 8 });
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
