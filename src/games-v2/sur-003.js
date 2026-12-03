import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class FrostbiteOutpost extends BaseThreeGame {
  getControls() {
    return 'WASD: Move • E: Refuel Generator • F: Flare Gun • Space: Fire Rifle • Survive Stalkers • P: Pause';
  }

  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.011, skyColor: 0xbae6fd, groundColor: 0xcbd5e1, sunColor: 0xe0f2fe };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.pz = 10; this.yaw = 0;
    this.bodyHeat = 100; this.genFuel = 80; this.flareTimer = 0;
    this.shots = [];

    const snowTex = createSurfaceTexture('sand', 14, 14);
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: snowTex, color: 0xe2e8f0, roughness: 0.85 }));
    snow.rotation.x = -Math.PI / 2;

    // Thermal Generator Core + Heat Ring + Exhaust Stack
    const gen = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 3.0, 12), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.7 }));
    gen.position.set(0, 1.5, 0);
    const heatRing = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.6, 36), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.55 }));
    heatRing.rotation.x = -Math.PI / 2;
    heatRing.position.y = 0.04;
    const hut = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.4, 4.5), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));
    hut.position.set(-10, 1.7, -4);

    // Glacial Ice Spires & Snow Pines
    const iceMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.3, metalness: 0.25 });
    for (const [ix, iz, ih] of [[-22, 10, 7], [22, 8, 6], [-20, -24, 9], [20, -22, 8]]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, ih, 5), iceMat);
      spire.position.set(ix, ih * 0.5, iz);
      scene.add(spire);
    }

    scene.add(snow, gen, heatRing, hut);

    this.stalkers = [[-14, -12], [14, -12], [0, -24]].map(([x, z]) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.7, 0.9), new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35 }));
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      head.position.y = 1.1;
      g.add(body, head);
      g.position.set(x, 0.95, z);
      scene.add(g);
      return { mesh: g, x, z, hp: 2, alive: true };
    });

    this.player = new THREE.Group();
    const parka = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.35, 0.8), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    hood.position.y = 0.96;
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.3), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    rifle.position.set(0.45, 0.25, -0.55);
    this.player.add(parka, hood, rifle);
    this.player.position.y = 0.9;
    scene.add(this.player);
    camera.position.set(0, 11, 22);
  }

  update(dt) {
    if (this.flareTimer > 0) this.flareTimer -= dt;
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.5 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * 15 * dt, -45, 45);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * 15 * dt, -45, 45);

    if (this.input.consumePress('KeyE') && Math.hypot(this.px, this.pz) < 6) {
      this.genFuel = Math.min(100, this.genFuel + 30);
      this.bodyHeat = Math.min(100, this.bodyHeat + 25);
      if (this.sound?.score) this.sound.score();
    }
    if (this.input.consumePress('KeyF')) {
      this.flareTimer = 3.0;
      this.fx3d?.spawn(this.px, 2.2, this.pz, { count: 16, color: 0xfacc15, speed: 9 });
      if (this.sound?.click) this.sound.click();
    }
    if (this.input.consumePress('Space')) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      b.position.set(this.px, 1.3, this.pz);
      this.ctx3d.scene.add(b);
      this.shots.push({ mesh: b, vx: -Math.sin(this.yaw) * 44, vz: -Math.cos(this.yaw) * 44, life: 1.3 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.mesh.position.x += s.vx * dt; s.mesh.position.z += s.vz * dt;
      for (const st of this.stalkers) {
        if (st.alive && Math.hypot(st.x - s.mesh.position.x, st.z - s.mesh.position.z) < 2.5) {
          st.hp--; s.life = 0;
          this.fx3d?.spawn(st.x, 1.2, st.z, { count: 12, color: 0x38bdf8, speed: 7 });
          if (st.hp <= 0) { st.alive = false; st.mesh.visible = false; this.reportScore(this.score + 350); }
        }
      }
      if (s.life <= 0) s.mesh.visible = false;
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    const nearGen = Math.hypot(this.px, this.pz) < 8 && this.genFuel > 0;
    this.bodyHeat = nearGen ? Math.min(100, this.bodyHeat + 14 * dt) : Math.max(0, this.bodyHeat - 4 * dt);
    this.genFuel = Math.max(0, this.genFuel - 2.5 * dt);

    for (const st of this.stalkers) {
      if (!st.alive || this.flareTimer > 0) continue;
      const d = Math.hypot(this.px - st.x, this.pz - st.z);
      if (d > 2) { st.x += ((this.px - st.x) / d) * 4.8 * dt; st.z += ((this.pz - st.z) / d) * 4.8 * dt; st.mesh.position.set(st.x, 1.1, st.z); }
      else this.bodyHeat = Math.max(0, this.bodyHeat - 16 * dt);
    }

    this.player.position.set(this.px, 1, this.pz);
    this.player.rotation.y = this.yaw;
    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 12, 8, this.pz + Math.cos(this.yaw) * 12);
    this.ctx3d.camera.lookAt(this.px, 1.5, this.pz);

    if (this.stalkers.every((s) => !s.alive)) this.finishStage(3);
    else if (this.bodyHeat <= 0) this.failGame();
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">FROSTBITE OUTPOST</div><div style="font-size:18px;font-weight:800;">HEAT ${Math.round(this.bodyHeat)}% • FUEL ${Math.round(this.genFuel)}%</div>`,
      topCenter: `${this.flareTimer > 0 ? 'FLARE ACTIVE (STALKERS FROZEN)' : 'STALKERS: ' + this.stalkers.filter((s) => s.alive).length}`,
      topRight: `<div style="font-size:11px;color:#facc15;">SCORE ${this.score}</div>`,
      bottomLeft: `E: Refuel Generator • F: Flare Gun • Space: Rifle`,
      bottomRight: `<div style="font-size:11px;">Arctic Defense</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default FrostbiteOutpost;
