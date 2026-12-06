import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet, createArticulatedCharacter, animateCharacter, buildFloatingClouds } from '../shared/v2/three-kit.js';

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

    const turfPbr = createPBRTextureSet('turf', 4, 4);
    const stonePbr = createPBRTextureSet('stone', 3, 2);
    const grassMat = new THREE.MeshStandardMaterial({ map: turfPbr.map, normalMap: turfPbr.normalMap, color: 0x4ade80, roughness: 0.78 });
    const rockMat = new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, color: 0x78350f, roughness: 0.88 });
    const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25, clearcoat: 0.8 });
    for (const r of this.isles) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, 1.0, r.d), grassMat);
      m.position.set(r.x, r.y - 0.5, r.z);
      m.receiveShadow = true;
      const under = new THREE.Mesh(new THREE.ConeGeometry(r.w * 0.56, 4.2, 5), rockMat);
      under.rotation.x = Math.PI;
      under.rotation.y = Math.PI / 4;
      under.position.set(r.x, r.y - 3.0, r.z);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.3, 0.22, r.d + 0.3), rimMat);
      pillar.position.set(r.x, r.y - 0.95, r.z);
      scene.add(m, under, pillar);
    }

    buildFloatingClouds(scene, { count: 14, radius: 55, yMin: -8, yMax: 22 });

    // Orbiting Aether Sky-Shards
    this.shardObjs = [[-10, 4.5, -4], [10, 5.5, -6], [0, 7.5, -20], [0, 2.5, 6]].map(([x, y, z]) => {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.5, metalness: 0.3, roughness: 0.1, clearcoat: 1 }));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      halo.rotation.x = Math.PI / 3;
      g.add(gem, halo);
      g.position.set(x, y, z); scene.add(g); return { mesh: g, x, y, z, taken: false };
    });

    // Articulated Sky-Knight Hero with Flowing Glide Cape
    this.player = createArticulatedCharacter({
      primaryColor: 0x38bdf8,
      secondaryColor: 0x1e293b,
      accentColor: 0xfacc15,
      weapon: 'sword',
      hasCape: true,
      scale: 0.95
    });
    this.cape = this.player.userData.rig.cape;
    this.animT = 0;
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
    this.animT = (this.animT || 0) + dt;
    this.player.position.set(this.px, this.py, this.pz);
    if (mx !== 0 || mz !== 0) this.player.rotation.y = Math.atan2(mx, mz);
    animateCharacter(this.player, { time: this.animT, speed: Math.hypot(mx, mz) * 10, grounded: this.vy === 0 });
    this.ctx3d.camera.position.set(this.px * 0.6, this.py + 8, this.pz + 14);
    this.ctx3d.camera.lookAt(this.px, this.py + 1, this.pz - 6);
    if (this.shards >= 4) this.finishStage(3);
  }
  renderHud() {
    this.hud.update({ topLeft: `<div style="font-size:11px;color:#38bdf8;">AETHERBOUND</div><div style="font-size:18px;font-weight:800;">SHARDS ${this.shards}/4</div>`, topCenter: `SKY ISLES`, topRight: `<div style="font-size:11px;color:#facc15;">SCORE ${this.score}</div>`, bottomLeft: `Space: Double-Jump • E: Air-Dash • Shift: Glide`, bottomRight: ``, bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : '' });
  }
}
export default AetherboundSkyIsles;
