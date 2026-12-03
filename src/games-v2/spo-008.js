import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class RinkFuryIceClash extends BaseThreeGame {
  getControls() {
    return 'WASD: Skate • Space: Slapshot • F: Body Check Defender • Score 3 Goals • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0f172a,
      fogColor: 0x1e293b,
      fogDensity: 0.004,
      skyColor: 0xf0f9ff,
      groundColor: 0xcbd5e1,
      sunColor: 0xffffff
    };
  }

  _makeSkater(jerseyCol, helmCol, wide = false) {
    const g = new THREE.Group();
    const w = wide ? 1.45 : 1.05;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, 1.3, 0.8),
      new THREE.MeshStandardMaterial({ color: jerseyCol, roughness: 0.45 })
    );
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      new THREE.MeshStandardMaterial({ color: helmCol, roughness: 0.3, metalness: 0.2 })
    );
    helm.position.y = 0.88;
    const stick = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.5, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    stick.position.set(w * 0.6, -0.1, -0.5);
    stick.rotation.x = 0.45;
    g.add(body, helm, stick);
    return g;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.myGoals = 0;
    this.aiGoals = 0;
    this.clock = 60;
    this.px = 0; this.pz = 12;
    this.pvx = 0; this.pvz = 0;
    this.dx = 0; this.dz = -6;
    this.gx = 0; this.gz = -24;
    this.bx = 0; this.bz = 10;
    this.bvx = 0; this.bvz = 0;
    this.hasPuck = true;

    const iceTex = createSurfaceTexture('water', 6, 10);
    const ice = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 56),
      new THREE.MeshStandardMaterial({ map: iceTex, color: 0xe0f2fe, roughness: 0.16, metalness: 0.18 })
    );
    ice.rotation.x = -Math.PI / 2;

    // Center red line, blue lines, faceoff circle & crease
    const addIceLine = (w, d, z, col) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: col }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.02, z);
      scene.add(m);
    };
    addIceLine(34, 0.45, 0, 0xef4444);
    addIceLine(34, 0.35, -10, 0x2563eb);
    addIceLine(34, 0.35, 10, 0x2563eb);
    const faceoff = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.5, 32), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    faceoff.rotation.x = -Math.PI / 2;
    faceoff.position.y = 0.025;
    const crease = new THREE.Mesh(new THREE.CircleGeometry(3.8, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 }));
    crease.rotation.x = -Math.PI / 2;
    crease.position.set(0, 0.02, -26.2);

    // Rink perimeter boards + kickplate + plexiglass
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.2 });
    for (const bx of [-17.2, 17.2]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 56.5), boardMat);
      board.position.set(bx, 0.75, 0);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 56.5), glassMat);
      glass.position.set(bx, 2.6, 0);
      scene.add(board, glass);
    }

    // Articulated hockey goal cage + net
    const postMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 0.24), postMat);
    bar.position.set(0, 2.2, -26.5);
    for (const px of [-3.5, 3.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), postMat);
      p.position.set(px, 1.1, -26.5);
      scene.add(p);
    }
    const net = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.1, 1.8), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.45 }));
    net.position.set(0, 1.05, -27.4);

    scene.add(ice, faceoff, crease, bar, net);

    this.skater = this._makeSkater(0x2563eb, 0x1d4ed8);
    this.defender = this._makeSkater(0xef4444, 0x991b1b);
    this.goalie = this._makeSkater(0xfacc15, 0x0f172a, true);
    this.puck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));
    scene.add(this.skater, this.defender, this.goalie, this.puck);

    camera.position.set(0, 18, 28);
    camera.lookAt(0, 0, -4);
  }

  update(dt) {
    const ax = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const az = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);

    this.pvx = (this.pvx + ax * 42 * dt) * Math.pow(0.2, dt);
    this.pvz = (this.pvz + az * 42 * dt) * Math.pow(0.2, dt);
    this.px = THREE.MathUtils.clamp(this.px + this.pvx * dt, -15, 15);
    this.pz = THREE.MathUtils.clamp(this.pz + this.pvz * dt, -25, 25);

    if ((Math.abs(ax) > 0 || Math.abs(az) > 0) && Math.random() < 0.3) {
      this.fx3d?.spawn(this.px, 0.1, this.pz, { count: 2, color: 0xe0f2fe, speed: 3 });
    }

    if (this.input.consumePress('KeyF') && Math.hypot(this.dx - this.px, this.dz - this.pz) < 4.5) {
      this.dz -= 8;
      this.hasPuck = true;
      this.reportScore(this.score + 80);
      this.fx3d?.spawn(this.dx, 0.9, this.dz, { count: 10, color: 0x38bdf8, speed: 6 });
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.input.consumePress('Space') && this.hasPuck) {
      this.hasPuck = false;
      this.bvx = ax * 10;
      this.bvz = -38;
      this.fx3d?.spawn(this.bx, 0.25, this.bz, { count: 8, color: 0xf8fafc, speed: 5 });
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.hasPuck) {
      this.bx = this.px;
      this.bz = this.pz - 1.4;
    } else {
      this.bx += this.bvx * dt;
      this.bz += this.bvz * dt;
      if (Math.abs(this.bx) > 15.5) this.bvx *= -1;
      if (this.bz < -26.5 && Math.abs(this.bx) < 3.5) {
        this.myGoals++;
        this.reportScore(this.score + 500);
        this.fx3d?.spawn(0, 1.5, -26.5, { count: 20, color: 0xef4444, speed: 9 });
        if (this.sound?.score) this.sound.score();
        this.px = 0; this.pz = 12; this.hasPuck = true;
      } else if (this.bz < -27 || this.bz > 27) {
        this.bvz *= -0.7;
      }
      if (Math.hypot(this.bx - this.px, this.bz - this.pz) < 2.0 && Math.hypot(this.bvx, this.bvz) < 20) {
        this.hasPuck = true;
      }
    }

    this.gx = THREE.MathUtils.clamp(this.gx + Math.sign(this.bx - this.gx) * 5.2 * dt, -3.5, 3.5);
    if (!this.hasPuck && Math.hypot(this.bx - this.gx, this.bz - this.gz) < 1.8 && this.bvz < 0) {
      this.bvz = 16;
    }

    this.dx = THREE.MathUtils.clamp(this.dx + Math.sign(this.px - this.dx) * 6 * dt, -14, 14);
    this.dz = THREE.MathUtils.clamp(this.dz + Math.sign(this.pz - this.dz) * 6 * dt, -20, 20);

    this.skater.position.set(this.px, 0.95, this.pz);
    this.defender.position.set(this.dx, 0.95, this.dz);
    this.goalie.position.set(this.gx, 1.0, this.gz);
    this.puck.position.set(this.bx, 0.1, this.bz);

    this.clock -= dt;
    if (this.myGoals >= 3) {
      this.finishStage(3);
    } else if (this.clock <= 0) {
      if (this.myGoals > this.aiGoals) this.finishStage(2);
      else this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">RINK FURY</div><div style="font-size:20px;font-weight:800;">YOU ${this.myGoals} - ${this.aiGoals} CPU</div>`,
      topCenter: `ICE ARENA • FIRST TO 3 GOALS`,
      topRight: `<div style="font-size:11px;color:#facc15;">PERIOD</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.clock).toFixed(1)}s</div>`,
      bottomLeft: `WASD: Skate • Space: Slapshot • F: Body Check`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default RinkFuryIceClash;
