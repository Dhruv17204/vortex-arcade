import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class IroncladOdyssey extends BaseThreeGame {
  getControls() {
    return 'WASD: Helm Pilot • Q/E: Ascend/Descend • Space: Broadside Cannon • Dock at Sky Relics • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x1e3a8a,
      fogColor: 0x3b82f6,
      fogDensity: 0.004,
      skyColor: 0xe0f2fe,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.py = 12;
    this.pz = 35;
    this.yaw = 0;
    this.hull = 100;
    this.relics = 0;
    this.targetRelics = 4;
    this.shots = [];

    // Floating brass-and-stone sky islands with carved masonry texture
    this.islands = [];
    const stoneTex = createSurfaceTexture('stone', 4, 4);
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x94a3b8, roughness: 0.85 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.3 });
    for (const [ix, iy, iz] of [[-25, 10, -10], [28, 14, -18], [-18, 16, -42], [22, 12, -48]]) {
      const rock = new THREE.Mesh(new THREE.ConeGeometry(9, 10, 7), stoneMat);
      rock.rotation.x = Math.PI;
      rock.position.set(ix, iy - 5, iz);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 1.2, 10), stoneMat);
      deck.position.set(ix, iy, iz);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), brassMat);
      beacon.position.set(ix, iy + 3, iz);
      scene.add(rock, deck, beacon);
      this.islands.push({ x: ix, y: iy + 2, z: iz, beacon, claimed: false });
    }

    // Pirate sky skiffs
    this.pirates = [];
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    for (const [px, py, pz] of [[-12, 12, 0], [16, 13, -24], [0, 15, -38]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 4.4), pMat);
      m.position.set(px, py, pz);
      scene.add(m);
      this.pirates.push({ mesh: m, x: px, y: py, z: pz, hp: 2, alive: true });
    }

    // Airship
    this.ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 6.2), brassMat);
    const balloon = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    balloon.scale.set(1, 0.85, 2.1);
    balloon.position.y = 3.2;
    this.ship.add(hull, balloon);
    scene.add(this.ship);

    camera.position.set(0, 18, 52);
  }

  update(dt) {
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const vert = (this.input.anyDown(['KeyE']) ? 1 : 0) - (this.input.anyDown(['KeyQ']) ? 1 : 0);

    this.yaw -= turn * 2.0 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * 22 * dt, -90, 90);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * 22 * dt, -90, 90);
    this.py = THREE.MathUtils.clamp(this.py + vert * 12 * dt, 4, 28);

    this.ship.position.set(this.px, this.py, this.pz);
    this.ship.rotation.y = this.yaw;

    if (this.input.consumePress('Space')) {
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      bolt.position.set(this.px, this.py, this.pz);
      this.ctx3d.scene.add(bolt);
      this.fx3d?.spawn(this.px, this.py, this.pz, { count: 10, color: '#facc15', speed: 8, gravity: 2 });
      this.shots.push({ mesh: bolt, vx: -Math.sin(this.yaw) * 48, vz: -Math.cos(this.yaw) * 48, life: 1.4 });
    }

    for (const s of this.shots) {
      s.life -= dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.z += s.vz * dt;
      for (const p of this.pirates) {
        if (p.alive && Math.hypot(p.x - s.mesh.position.x, p.z - s.mesh.position.z) < 3.5) {
          p.hp--;
          s.life = 0;
          if (p.hp <= 0) { p.alive = false; p.mesh.visible = false; this.reportScore(this.score + 300); }
          if (this.sound?.hit) this.sound.hit();
        }
      }
      if (s.life <= 0) s.mesh.visible = false;
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    for (const isl of this.islands) {
      isl.beacon.rotation.y += 1.5 * dt;
      if (!isl.claimed && Math.hypot(isl.x - this.px, isl.z - this.pz) < 7.5 && Math.abs(isl.y - this.py) < 6) {
        isl.claimed = true;
        isl.beacon.visible = false;
        this.relics++;
        this.fx3d?.spawn(isl.x, isl.y, isl.z, { count: 24, color: '#facc15', speed: 12 });
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const p of this.pirates) {
      if (!p.alive) continue;
      const d = Math.hypot(this.px - p.x, this.pz - p.z);
      if (d < 28 && d > 3) {
        p.x += ((this.px - p.x) / d) * 7 * dt;
        p.z += ((this.pz - p.z) / d) * 7 * dt;
        p.mesh.position.set(p.x, p.y, p.z);
      } else if (d <= 3) {
        this.hull = Math.max(0, this.hull - 14 * dt);
      }
    }

    this.ctx3d.camera.position.set(this.px + Math.sin(this.yaw) * 16, this.py + 7, this.pz + Math.cos(this.yaw) * 16);
    this.ctx3d.camera.lookAt(this.px, this.py + 1.5, this.pz);

    if (this.relics >= this.targetRelics) {
      this.finishStage(this.hull >= 60 ? 3 : 2);
    } else if (this.hull <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">IRONCLAD ODYSSEY</div><div style="font-size:18px;font-weight:800;">RELICS ${this.relics}/${this.targetRelics}</div><div style="font-size:11px;">Altitude: ${Math.round(this.py)}m</div>`,
      topCenter: `SKY ISLAND ARCHIPELAGO`,
      topRight: `<div style="font-size:11px;color:#4ade80;">AIRSHIP HULL</div><div style="font-size:18px;font-weight:800;">${Math.round(this.hull)}%</div>`,
      bottomLeft: `WASD: Helm • Q/E: Altitude • Space: Broadside Cannon`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default IroncladOdyssey;
