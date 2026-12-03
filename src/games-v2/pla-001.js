import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class AetherboundSkyIsles extends BaseThreeGame {
  getControls() {
    return 'WASD: Move • Space: Double-Jump • E: Air-Dash • Shift: Glide Cape • Collect 4 Sky-Shards • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0ea5e9, fogColor: 0x7dd3fc, fogDensity: 0.0038, skyColor: 0xf0f9ff, groundColor: 0x0284c7, sunColor: 0xfef9c3 };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0; this.py = 2; this.pz = 14; this.vy = 0; this.jumps = 2; this.dashCd = 0; this.shards = 0;
    this.isles = [{ x: 0, y: 1, z: 10, w: 12, d: 12 }, { x: -10, y: 3, z: -4, w: 9, d: 9 }, { x: 10, y: 4, z: -6, w: 9, d: 9 }, { x: 0, y: 6, z: -20, w: 12, d: 12 }];

    const turfTex = createSurfaceTexture('turf', 4, 4);
    const stoneTex = createSurfaceTexture('stone', 3, 2);
    const grassMat = new THREE.MeshStandardMaterial({ map: turfTex, color: 0x4ade80, roughness: 0.8 });
    const rockMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x78350f, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4, roughness: 0.4 });
    for (const r of this.isles) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, 1.0, r.d), grassMat);
      m.position.set(r.x, r.y - 0.5, r.z);
      const under = new THREE.Mesh(new THREE.ConeGeometry(r.w * 0.56, 4.2, 4), rockMat);
      under.rotation.x = Math.PI;
      under.rotation.y = Math.PI / 4;
      under.position.set(r.x, r.y - 3.0, r.z);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.3, 0.22, r.d + 0.3), rimMat);
      pillar.position.set(r.x, r.y - 0.95, r.z);
      scene.add(m, under, pillar);
    }

    // Floating Cumulus Clouds Below Sky Isles
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
    for (const [cx, cy, cz] of [[-18, -5, 4], [18, -4, -12], [-8, -6, -24], [14, -7, 10]]) {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), cloudMat);
      cl.scale.set(1.8, 0.55, 1.3);
      cl.position.set(cx, cy, cz);
      scene.add(cl);
    }

    // Orbiting Aether Sky-Shards
    this.shardObjs = [[-10, 4.5, -4], [10, 5.5, -6], [0, 7.5, -20], [0, 2.5, 6]].map(([x, y, z]) => {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      halo.rotation.x = Math.PI / 3;
      g.add(gem, halo);
      g.position.set(x, y, z); scene.add(g); return { mesh: g, x, y, z, taken: false };
    });

    // Articulated Sky-Knight Hero with Flowing Glide Cape
    this.player = new THREE.Group();
    const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.15, 0.7), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfdba74 }));
    head.position.y = 0.85;
    this.cape = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.12), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    this.cape.position.set(0, 0.15, 0.45);
    this.cape.rotation.x = 0.25;
    this.player.add(tunic, head, this.cape);
    scene.add(this.player); camera.position.set(0, 10, 24);
  }
  update(dt) {
    if (this.dashCd > 0) this.dashCd -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px += mx * 14 * dt; this.pz += mz * 14 * dt;
    if (this.input.consumePress('KeyE') && this.dashCd <= 0) {
      this.dashCd = 1.0; this.pz -= 6; this.vy = Math.max(this.vy, 3);
      this.fx3d?.spawn(this.px, this.py + 0.8, this.pz, { count: 10, color: 0x38bdf8, speed: 7 });
      if (this.sound?.jump) this.sound.jump();
    }
    if (this.input.consumePress('Space') && this.jumps > 0) {
      this.vy = 12; this.jumps--;
      this.fx3d?.spawn(this.px, this.py, this.pz, { count: 8, color: 0xf8fafc, speed: 5 });
      if (this.sound?.jump) this.sound.jump();
    }
    const gliding = this.input.anyDown(['ShiftLeft', 'ShiftRight']) && this.vy < 0;
    this.cape.rotation.x = gliding ? 1.15 : 0.25;
    this.vy -= (gliding ? 5 : 22) * dt; this.py += this.vy * dt;
    for (const r of this.isles) {
      if (Math.abs(this.px - r.x) <= r.w / 2 + 0.5 && Math.abs(this.pz - r.z) <= r.d / 2 + 0.5 && this.py <= r.y && this.py >= r.y - 2 && this.vy <= 0) {
        this.py = r.y; this.vy = 0; this.jumps = 2;
      }
    }
    if (this.py < -12) { this.px = 0; this.py = 3; this.pz = 14; this.vy = 0; }
    for (const s of this.shardObjs) {
      if (!s.taken) s.mesh.rotation.y += 2.0 * dt;
      if (!s.taken && Math.hypot(s.x - this.px, s.z - this.pz) < 3.5 && Math.abs(s.y - this.py) < 3.5) {
        s.taken = true; s.mesh.visible = false; this.shards++; this.reportScore(this.score + 300);
        this.fx3d?.spawn(s.x, s.y, s.z, { count: 16, color: 0x38bdf8, speed: 9 });
        if (this.sound?.score) this.sound.score();
      }
    }
    this.player.position.set(this.px, this.py + 0.9, this.pz);
    this.ctx3d.camera.position.set(this.px * 0.6, this.py + 8, this.pz + 14);
    this.ctx3d.camera.lookAt(this.px, this.py + 1, this.pz - 6);
    if (this.shards >= 4) this.finishStage(3);
  }
  renderHud() {
    this.hud.update({ topLeft: `<div style="font-size:11px;color:#38bdf8;">AETHERBOUND</div><div style="font-size:18px;font-weight:800;">SHARDS ${this.shards}/4</div>`, topCenter: `SKY ISLES`, topRight: `<div style="font-size:11px;color:#facc15;">SCORE ${this.score}</div>`, bottomLeft: `Space: Double-Jump • E: Air-Dash • Shift: Glide`, bottomRight: ``, bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : '' });
  }
}
export default AetherboundSkyIsles;
