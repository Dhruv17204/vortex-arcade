import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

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

    const ice = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 56),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.2, metalness: 0.15 })
    );
    ice.rotation.x = -Math.PI / 2;
    const goal = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, 0.4), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    goal.position.set(0, 1.1, -26.5);
    scene.add(ice, goal);

    this.skater = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1.1), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
    this.defender = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1.1), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    this.goalie = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 1.0), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    this.puck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x111827 }));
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

    if (this.input.consumePress('KeyF') && Math.hypot(this.dx - this.px, this.dz - this.pz) < 4.5) {
      this.dz -= 8;
      this.hasPuck = true;
      this.reportScore(this.score + 80);
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.input.consumePress('Space') && this.hasPuck) {
      this.hasPuck = false;
      this.bvx = ax * 10;
      this.bvz = -38;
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
