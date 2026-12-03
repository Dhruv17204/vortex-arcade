import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class SkylineSniperOverwatch extends BaseThreeGame {
  getControls() {
    return 'WASD: Aim Scope • E: Thermal Scan • Space: Fire Ballistic Shot • Eliminate Threats • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x090d16, fogColor: 0x0f172a, fogDensity: 0.0045, skyColor: 0x38bdf8, groundColor: 0x1e293b, sunColor: 0xe0f2fe };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.aimX = 0; this.aimY = 3;
    this.thermal = false; this.ammo = 8; this.wind = 0.6;
    this.shots = [];

    const roofTex = createSurfaceTexture('stone', 6, 4);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(60, 2, 40),
      new THREE.MeshStandardMaterial({ map: roofTex, color: 0x334155, roughness: 0.85 })
    );
    roof.position.set(0, 0, -25);
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, 0.8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    ledge.position.set(0, 1.6, -5.4);
    scene.add(roof, ledge);

    // Rooftop Vent Units, Radio Antenna & Distant Night City Towers
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const [bx, bz, bh] of [[-38, -55, 34], [-14, -62, 44], [14, -60, 39], [38, -54, 30]]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(14, bh, 14), bldgMat);
      tower.position.set(bx, bh * 0.5 - 12, bz);
      const band = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.6, 14.3), winMat);
      band.position.set(bx, bh * 0.4, bz);
      scene.add(tower, band);
    }
    const ac = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 3), new THREE.MeshStandardMaterial({ color: 0x64748b }));
    ac.position.set(-18, 2.1, -18);
    scene.add(ac);

    this.targets = [[-12, 2.5, -24], [0, 2.5, -26], [12, 2.5, -22]].map(([x, y, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.4), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
      m.position.set(x, y, z);
      scene.add(m);
      return { mesh: m, x, y, z, alive: true };
    });

    this.reticle = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.85, 24), new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide }));
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    this.reticle.add(ring, dot);
    this.reticle.position.set(0, 3, -18);
    scene.add(this.reticle);
    camera.position.set(0, 6, 12);
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    this.aimX = THREE.MathUtils.clamp(this.aimX + mx * 16 * dt, -20, 20);
    this.aimY = THREE.MathUtils.clamp(this.aimY + my * 10 * dt, 1, 10);

    if (this.input.consumePress('KeyE')) {
      this.thermal = !this.thermal;
      for (const t of this.targets) t.mesh.material.emissive.setHex(this.thermal ? 0xf97316 : 0x000000);
    }

    if (this.input.consumePress('Space') && this.ammo > 0) {
      this.ammo--;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      b.position.set(this.aimX * 0.2, 4, 8);
      this.ctx3d.scene.add(b);
      this.shots.push({ mesh: b, vx: (this.aimX - b.position.x) * 2.2 + this.wind, vy: (this.aimY - 4) * 2.2, vz: -65, life: 1.2 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.vy -= 2.5 * dt;
      s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt;
      for (const t of this.targets) {
        if (t.alive && Math.hypot(t.x - s.mesh.position.x, t.z - s.mesh.position.z) < 3.2) {
          t.alive = false; t.mesh.visible = false; s.life = 0;
          this.reportScore(this.score + 400);
          this.fx3d?.spawn(t.x, t.y, t.z, { count: 16, color: 0xf97316, speed: 9 });
          if (this.sound?.score) this.sound.score();
        }
      }
      if (s.life <= 0) s.mesh.visible = false;
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    this.reticle.position.set(this.aimX, this.aimY, -18);
    this.ctx3d.camera.lookAt(this.aimX * 0.5, this.aimY * 0.7, -20);

    if (this.targets.every((t) => !t.alive)) this.finishStage(3);
    else if (this.ammo <= 0 && this.shots.length === 0) this.failGame();
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#22d3ee;">SKYLINE SNIPER</div><div style="font-size:18px;font-weight:800;">HOSTILES: ${this.targets.filter((t) => t.alive).length}/3</div>`,
      topCenter: `${this.thermal ? 'THERMAL SCAN ON' : 'OPTIC SCOPE'} • WIND +${this.wind}`,
      topRight: `<div style="font-size:11px;color:#facc15;">AMMO ${this.ammo}</div>`,
      bottomLeft: `WASD: Aim • E: Thermal • Space: Fire`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default SkylineSniperOverwatch;
