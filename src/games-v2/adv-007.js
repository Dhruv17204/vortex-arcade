import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class ClockworkCourier extends BaseThreeGame {
  getControls() {
    return 'WASD: Run • Space: Spring-Boot Leap • E: Deliver Parcel / Flip Steam Valve • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x1e1b4b,
      fogColor: 0x312e81,
      fogDensity: 0.006,
      skyColor: 0xfde68a,
      groundColor: 0x1e293b,
      sunColor: 0xfef3c7
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.py = 4;
    this.vy = 0;
    this.pz = 18;
    this.yaw = 0;
    this.deliveries = 0;
    this.targetDeliveries = 4;
    this.timeLeft = 75;

    // Rooftop platforms
    this.roofs = [
      { x: 0, y: 4, z: 10, w: 16, d: 26 },
      { x: -16, y: 6, z: -2, w: 14, d: 14 },
      { x: 16, y: 7, z: -4, w: 14, d: 14 },
      { x: 0, y: 9, z: -22, w: 16, d: 16 },
      { x: 0, y: 11, z: -42, w: 16, d: 14 }
    ];
    const roofTex = createSurfaceTexture('stone', 4, 4);
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, color: 0x64748b, roughness: 0.72 });
    for (const r of this.roofs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, r.y, r.d), roofMat);
      m.position.set(r.x, r.y / 2, r.z);
      scene.add(m);
    }

    // Parcel drop beacons
    this.beacons = [];
    const bMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const r of this.roofs.slice(1)) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.2, 10), bMat);
      b.position.set(r.x, r.y + 1.1, r.z);
      scene.add(b);
      this.beacons.push({ mesh: b, x: r.x, y: r.y, z: r.z, done: false });
    }

    this.courier = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.5, roughness: 0.4 })
    );
    scene.add(this.courier);

    camera.position.set(0, 14, 30);
  }

  getFloorY(x, z) {
    for (const r of this.roofs) {
      if (Math.abs(x - r.x) <= r.w / 2 + 0.6 && Math.abs(z - r.z) <= r.d / 2 + 0.6) {
        return r.y;
      }
    }
    return -20;
  }

  update(dt) {
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.6 * dt;
    this.px -= Math.sin(this.yaw) * fwd * 17 * dt;
    this.pz -= Math.cos(this.yaw) * fwd * 17 * dt;

    const floorY = this.getFloorY(this.px, this.pz);
    if (this.input.consumePress('Space') && this.py <= floorY + 0.3 && floorY > 0) {
      this.vy = 14.5;
      this.fx3d?.spawn(this.px, floorY + 0.5, this.pz, { count: 12, color: '#facc15', speed: 8 });
      if (this.sound?.jump) this.sound.jump();
    }

    this.vy -= 26 * dt;
    this.py += this.vy * dt;
    if (floorY > 0 && this.py <= floorY && this.vy <= 0 && this.py >= floorY - 2.5) {
      this.py = floorY;
      this.vy = 0;
    }

    // Respawn on fall
    if (this.py < -10) {
      this.px = 0; this.py = 5; this.pz = 18; this.vy = 0;
    }

    if (this.input.consumePress('KeyE')) {
      for (const b of this.beacons) {
        if (!b.done && Math.hypot(b.x - this.px, b.z - this.pz) < 4.5 && Math.abs(b.y - this.py) < 3) {
          b.done = true;
          b.mesh.visible = false;
          this.deliveries++;
          this.fx3d?.spawn(b.x, b.y + 1.5, b.z, { count: 22, color: '#facc15', speed: 12 });
          this.reportScore(this.score + 350);
          if (this.sound?.score) this.sound.score();
        }
      }
    }

    this.courier.position.set(this.px, this.py + 1, this.pz);
    this.courier.rotation.y = this.yaw;

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 13, this.py + 8, this.pz + Math.cos(this.yaw) * 13);
    this.ctx3d.camera.lookAt(this.px, this.py + 1.5, this.pz);

    this.timeLeft -= dt;
    if (this.deliveries >= this.targetDeliveries) {
      this.finishStage(this.timeLeft > 25 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">CLOCKWORK COURIER</div><div style="font-size:18px;font-weight:800;">PARCELS ${this.deliveries}/${this.targetDeliveries}</div>`,
      topCenter: `VICTORIAN ROOFTOP DISTRICT`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `Space: Spring-Boot Leap • E: Deliver Parcel at Gold Beacon`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default ClockworkCourier;
