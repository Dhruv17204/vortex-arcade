import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class DeadzoneQuarantineZero extends BaseThreeGame {
  getControls() {
    return 'WASD: Move • Shift: Stealth Crouch • E: Scavenge/Fortify • Space: Fire Rifle • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x1e293b, fogColor: 0x0f172a, fogDensity: 0.009, skyColor: 0x94a3b8, groundColor: 0x1e293b, sunColor: 0xfde68a };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.pz = 14; this.yaw = 0;
    this.hp = 100; this.scrap = 0; this.noise = 0;
    this.shots = [];

    const roadTex = createSurfaceTexture('stone', 16, 16);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: roadTex, color: 0x334155, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Concrete Quarantine Barricades & Abandoned Ruin Blocks
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const warnMat = new THREE.MeshStandardMaterial({ color: 0xeab308 });
    for (const [wx, wz, ww, wd] of [[-18, 6, 8, 1.8], [18, -8, 8, 1.8], [-22, -22, 10, 6], [24, -26, 10, 8], [0, -38, 28, 3]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(ww, 3.2, wd), wallMat);
      b.position.set(wx, 1.6, wz);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.1, 0.35, wd + 0.1), warnMat);
      stripe.position.set(wx, 2.4, wz);
      scene.add(b, stripe);
    }

    this.crates = [[-12, 0], [12, -4], [0, -18]].map(([x, z]) => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 1.9), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 2.0), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      g.add(box, band);
      g.position.set(x, 0.85, z);
      scene.add(g);
      return { mesh: g, x, z, taken: false };
    });

    this.zombies = [[-8, -14], [10, -16], [0, -26]].map(([x, z]) => {
      const g = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.75), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }));
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshStandardMaterial({ color: 0x4ade80 }));
      head.position.y = 1.0;
      const arms = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 1.1), new THREE.MeshStandardMaterial({ color: 0x15803d }));
      arms.position.set(0, 0.4, 0.45);
      g.add(torso, head, arms);
      g.position.set(x, 0.9, z);
      scene.add(g);
      return { mesh: g, x, z, hp: 2, alive: true };
    });

    // Armored Tactical Survivor
    this.player = new THREE.Group();
    const vest = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.35, 0.75), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    helm.position.y = 0.95;
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 1.4), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    rifle.position.set(0.45, 0.25, -0.6);
    this.player.add(vest, helm, rifle);
    this.player.position.y = 0.9;
    scene.add(this.player);
    camera.position.set(0, 11, 24);
  }

  update(dt) {
    const stealth = this.input.anyDown(['ShiftLeft', 'ShiftRight']);
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.5 * dt;
    const spd = stealth ? 8 : 16;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * spd * dt, -50, 50);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * spd * dt, -50, 50);
    this.noise = Math.max(0, Math.min(100, this.noise + (fwd !== 0 && !stealth ? 35 : -25) * dt));

    if (this.input.consumePress('KeyE')) {
      for (const c of this.crates) {
        if (!c.taken && Math.hypot(c.x - this.px, c.z - this.pz) < 5) {
          c.taken = true; c.mesh.visible = false; this.scrap++;
          this.reportScore(this.score + 300);
          if (this.sound?.score) this.sound.score();
        }
      }
    }

    if (this.input.consumePress('Space')) {
      this.noise = Math.min(100, this.noise + 40);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      b.position.set(this.px, 1.3, this.pz);
      this.ctx3d.scene.add(b);
      this.shots.push({ mesh: b, vx: -Math.sin(this.yaw) * 45, vz: -Math.cos(this.yaw) * 45, life: 1.2 });
      this.fx3d?.spawn(this.px - Math.sin(this.yaw) * 1.2, 1.3, this.pz - Math.cos(this.yaw) * 1.2, { count: 5, color: 0xfacc15, speed: 6 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.mesh.position.x += s.vx * dt; s.mesh.position.z += s.vz * dt;
      for (const z of this.zombies) {
        if (z.alive && Math.hypot(z.x - s.mesh.position.x, z.z - s.mesh.position.z) < 2.2) {
          z.hp--; s.life = 0;
          this.fx3d?.spawn(z.x, 1.2, z.z, { count: 10, color: 0x22c55e, speed: 7 });
          if (z.hp <= 0) { z.alive = false; z.mesh.visible = false; this.reportScore(this.score + 250); }
        }
      }
      if (s.life <= 0) s.mesh.visible = false;
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    for (const z of this.zombies) {
      if (!z.alive) continue;
      const d = Math.hypot(this.px - z.x, this.pz - z.z);
      const aggro = this.noise > 30 ? 35 : 14;
      if (d < aggro && d > 1.8) {
        z.x += ((this.px - z.x) / d) * 5.2 * dt;
        z.z += ((this.pz - z.z) / d) * 5.2 * dt;
        z.mesh.position.set(z.x, 1.05, z.z);
      } else if (d <= 1.8) {
        this.hp = Math.max(0, this.hp - 18 * dt);
      }
    }

    this.player.position.set(this.px, 1, this.pz);
    this.player.rotation.y = this.yaw;
    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, 8.5, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px, 1.5, this.pz);

    if (this.scrap >= 3 && this.zombies.every((z) => !z.alive)) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#facc15;">QUARANTINE ZERO</div><div style="font-size:18px;font-weight:800;">SCRAP ${this.scrap}/3</div><div style="font-size:11px;">Noise: ${Math.round(this.noise)}%</div>`,
      topCenter: `ZOMBIES LEFT: ${this.zombies.filter((z) => z.alive).length}`,
      topRight: `<div style="font-size:11px;color:#4ade80;">HEALTH ${Math.round(this.hp)}%</div>`,
      bottomLeft: `WASD: Move • Shift: Stealth • E: Scavenge • Space: Fire`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default DeadzoneQuarantineZero;
