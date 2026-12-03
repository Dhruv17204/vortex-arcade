import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class GravityRacersOrbitalSpire extends BaseThreeGame {
  getControls() {
    return 'W/Up: Thruster • A/D: Rotate Around Magnetic Spire • Space: Plasma Boost • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x020617,
      fogColor: 0x0f172a,
      fogDensity: 0.004,
      skyColor: 0x60a5fa,
      groundColor: 0x1e1b4b,
      sunColor: 0xe0f2fe
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2400 + this.level * 220;
    this.z = 0;
    this.angle = 0; // magnetic angle around cylindrical spire
    this.radius = 8.5;
    this.speed = 35;
    this.plasma = 100;
    this.timeLeft = 74;

    // Cylindrical orbital spire track with glowing cyber hull plating
    const spireTex = createSurfaceTexture('cyber', 10, 120);
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(this.radius, this.radius, this.trackLength + 200, 24, 1, true),
      new THREE.MeshStandardMaterial({ map: spireTex, color: 0x334155, roughness: 0.35, metalness: 0.72 })
    );
    spire.rotation.x = Math.PI / 2;
    spire.position.set(0, 0, -this.trackLength / 2);
    scene.add(spire);

    // Zero-G rings & plasma pads
    this.rings = [];
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let i = 1; i <= 18; i++) {
      const rz = -i * (this.trackLength / 19);
      const rAng = (i * 1.1) % (Math.PI * 2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.18, 8, 16), ringMat);
      ring.position.set(Math.sin(rAng) * (this.radius + 1.2), Math.cos(rAng) * (this.radius + 1.2), rz);
      ring.rotation.z = -rAng;
      scene.add(ring);
      this.rings.push({ mesh: ring, ang: rAng, z: rz, hit: false });
    }

    // Starfield
    const starGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 260;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 260;
      pos[i * 3 + 2] = -Math.random() * this.trackLength;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.6 })));

    this.player = createVehicleMesh({ bodyColor: 0x818cf8, accentColor: 0x22d3ee, style: 'hover' });
    scene.add(this.player);

    camera.position.set(0, this.radius + 5, 10);
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const boost = this.input.anyDown(['Space', 'ShiftLeft']) && this.plasma > 5;
    const strafe = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (boost) {
      this.speed = Math.min(110, this.speed + 55 * dt);
      this.plasma = Math.max(0, this.plasma - 30 * dt);
      this.fx3d?.spawn(this.player.position.x, this.player.position.y, this.z + 2, { count: 3, color: '#22d3ee', speed: 8, gravity: 0 });
    } else if (throttle) {
      this.speed = Math.min(86, this.speed + 38 * dt);
      this.plasma = Math.min(100, this.plasma + 6 * dt);
    } else if (brake) {
      this.speed = Math.max(15, this.speed - 65 * dt);
    } else {
      this.speed = Math.max(25, this.speed - 10 * dt);
      this.plasma = Math.min(100, this.plasma + 8 * dt);
    }

    this.angle += strafe * 2.1 * dt;
    this.z -= this.speed * dt;

    const r = this.radius + 0.6;
    const px = Math.sin(this.angle) * r;
    const py = Math.cos(this.angle) * r;
    this.player.position.set(px, py, this.z);
    this.player.rotation.z = -this.angle;

    for (const rg of this.rings) {
      if (!rg.hit && Math.abs(rg.z - this.z) < 4) {
        const diff = Math.abs(Math.atan2(Math.sin(rg.ang - this.angle), Math.cos(rg.ang - this.angle)));
        if (diff < 0.45) {
          rg.hit = true;
          rg.mesh.visible = false;
          this.plasma = Math.min(100, this.plasma + 25);
          this.speed = Math.min(112, this.speed + 16);
          this.fx3d?.spawn(px, py, this.z, { count: 18, color: '#38bdf8', speed: 12, gravity: 0 });
          if (this.sound?.score) this.sound.score();
        }
      }
    }

    const camR = this.radius + 4.8;
    this.ctx3d.camera.position.set(Math.sin(this.angle) * camR, Math.cos(this.angle) * camR, this.z + 9.5);
    this.ctx3d.camera.up.set(Math.sin(this.angle), Math.cos(this.angle), 0);
    this.ctx3d.camera.lookAt(px, py, this.z - 18);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.5 + this.rings.filter((x) => x.hit).length * 150);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.timeLeft > 15 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    const cleared = this.rings.filter((r) => r.hit).length;
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#818cf8;">ORBITAL SPIRE</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 3.6)} KM/H</div><div style="font-size:11px;">Zero-G Rings: ${cleared}/18</div>`,
      topCenter: `MAGNETIC INVERSION ACTIVE`,
      topRight: `<div style="font-size:11px;color:#facc15;">ORBIT TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `A/D: Wall-Ride 360° Around Spire • Space: Plasma Boost`,
      bottomRight: `<div style="font-size:11px;color:#22d3ee;">PLASMA</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.plasma)}%;height:100%;background:#22d3ee;"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default GravityRacersOrbitalSpire;
