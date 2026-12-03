import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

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
      groundColor: 0x0f172a,
      sunColor: 0xfffbeb
    };
  }

  _makeTennisPlayer(shirtCol, racketCol) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 1.35, 0.56),
      new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.5 })
    );
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.6 })
    );
    head.position.y = 0.96;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    band.position.y = 1.04;
    const racket = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.045, 8, 16),
      new THREE.MeshStandardMaterial({ color: racketCol, metalness: 0.5 })
    );
    racket.position.set(0.68, 0.35, -0.2);
    g.add(body, head, band, racket);
    return g;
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

    const courtTex = createSurfaceTexture('stone', 4, 6);
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 46),
      new THREE.MeshStandardMaterial({ map: courtTex, color: 0x15803d, roughness: 0.75 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;

    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 28),
      new THREE.MeshStandardMaterial({ map: courtTex, color: 0x2563eb, roughness: 0.6 })
    );
    court.rotation.x = -Math.PI / 2;

    // Court baselines, sidelines & service boxes
    const chalk = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const addMark = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), chalk);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, z);
      scene.add(m);
    };
    addMark(16, 0.22, 0, -14);
    addMark(16, 0.22, 0, 14);
    addMark(0.22, 28, -7.8, 0);
    addMark(0.22, 28, 7.8, 0);
    addMark(0.18, 28, -5.8, 0);
    addMark(0.18, 28, 5.8, 0);
    addMark(11.6, 0.18, 0, -6.8);
    addMark(11.6, 0.18, 0, 6.8);
    addMark(0.18, 13.6, 0, 0);

    // Net with posts & mesh
    const netMesh = new THREE.Mesh(
      new THREE.BoxGeometry(16.2, 1.05, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, wireframe: true, transparent: true, opacity: 0.55 })
    );
    netMesh.position.set(0, 0.52, 0);
    const netTape = new THREE.Mesh(
      new THREE.BoxGeometry(16.4, 0.12, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    netTape.position.set(0, 1.05, 0);
    for (const nx of [-8.2, 8.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      post.position.set(nx, 0.62, 0);
      scene.add(post);
    }

    // Grandstand Seating Walls
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    for (const sx of [-18, 18]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(4, 4.5, 44), standMat);
      stand.position.set(sx, 2.25, 0);
      scene.add(stand);
    }

    scene.add(apron, court, netMesh, netTape);

    this.player = this._makeTennisPlayer(0x38bdf8, 0x0ea5e9);
    this.ai = this._makeTennisPlayer(0xf43f5e, 0xfb7185);
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xbef264, emissive: 0x84cc16, emissiveIntensity: 0.35 })
    );
    this.ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 12),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.45 })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.03;
    scene.add(this.player, this.ai, this.ball, this.ballShadow);

    camera.position.set(0, 10.5, 22);
    camera.lookAt(0, 0, -2);
  }

  strikeBall(speedZ, liftY) {
    this.serving = false;
    const aimX = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : (this.input.anyDown(['KeyA', 'ArrowLeft']) ? -1 : 0)) * 6;
    this.bvx = (aimX - this.bx) * 0.65;
    this.bvz = speedZ;
    this.bvy = liftY;
    this.fx3d?.spawn(this.bx, this.by, this.bz, { count: 8, color: 0xbef264, speed: 6 });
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
    this.ballShadow.position.set(this.bx, 0.03, this.bz);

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
