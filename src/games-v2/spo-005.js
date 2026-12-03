import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class CourtKingsStreet3v3 extends BaseThreeGame {
  getControls() {
    return 'WASD: Dribble • E: Crossover Ankle-Breaker • Space: Shoot Basket • F: Block/Steal • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x3b1d4a,
      fogColor: 0x581c87,
      fogDensity: 0.0045,
      skyColor: 0xfdba74,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  _makeBaller(jerseyCol, trimCol) {
    const g = new THREE.Group();
    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.72), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    shorts.position.y = -0.3;
    const jersey = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.95, 0.76), new THREE.MeshStandardMaterial({ color: jerseyCol, roughness: 0.5 }));
    jersey.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    head.position.y = 1.15;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 12), new THREE.MeshStandardMaterial({ color: trimCol }));
    band.position.y = 1.24;
    g.add(shorts, jersey, head, band);
    return g;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.myPts = 0;
    this.aiPts = 0;
    this.px = 0; this.pz = 8;
    this.ax = 0; this.az = -2;
    this.aiStun = 0;
    this.clock = 65;

    const stoneTex = createSurfaceTexture('stone', 4, 5);
    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 22),
      new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x334155, roughness: 0.7 })
    );
    court.rotation.x = -Math.PI / 2;

    // Painted key, 3pt arc & boundary lines
    const paintKey = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 7.5), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.8 }));
    paintKey.rotation.x = -Math.PI / 2;
    paintKey.position.set(0, 0.02, -7.2);
    const arc = new THREE.Mesh(new THREE.RingGeometry(9.2, 9.5, 36, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(0, 0.03, -9.5);

    // Rooftop perimeter chain-link fence & sunset skyline silhouettes
    const fenceMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true, transparent: true, opacity: 0.45 });
    for (const [fx, fz, fw, fd] of [[-9.5, 0, 0.15, 22], [9.5, 0, 0.15, 22], [0, -11.4, 19, 0.15]]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, 3.4, fd), fenceMat);
      f.position.set(fx, 1.7, fz);
      scene.add(f);
    }
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x312e81, emissiveIntensity: 0.25 });
    for (const [bx, bz, bh] of [[-18, -22, 14], [-8, -26, 20], [5, -24, 17], [17, -21, 13]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(7, bh, 7), bldgMat);
      b.position.set(bx, bh * 0.5 - 6, bz);
      scene.add(b);
    }

    // Backboard, stanchion pole, rim & chain net
    const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 5.2, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
    stanchion.position.set(0, 2.6, -10.8);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.3, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85, roughness: 0.2 })
    );
    board.position.set(0, 4.8, -10.4);
    const square = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.22), new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true }));
    square.position.set(0, 4.5, -10.35);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.09, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.3 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 4.2, -9.5);
    const chainNet = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.9, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true }));
    chainNet.position.set(0, 3.7, -9.5);
    scene.add(court, paintKey, arc, stanchion, board, square, rim, chainNet);

    this.player = this._makeBaller(0x0284c7, 0xfacc15);
    this.defender = this._makeBaller(0xdc2626, 0xf8fafc);
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 })
    );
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
        this.fx3d?.spawn(this.ax, 0.4, this.az, { count: 10, color: 0xfacc15, speed: 6 });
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
        this.fx3d?.spawn(0, 4.2, -9.5, { count: 16, color: pts === 3 ? 0xfacc15 : 0x38bdf8, speed: 8 });
        if (this.sound?.score) this.sound.score();
      } else {
        this.fx3d?.spawn(this.px, 1.4, this.pz, { count: 6, color: 0xef4444, speed: 5 });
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
