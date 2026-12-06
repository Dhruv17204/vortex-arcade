import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet, createArticulatedCharacter, animateCharacter } from '../shared/v2/three-kit.js';

export class ShadowTwin extends BaseThreeGame {
  getControls() {
    return 'A/D or Left/Right: Move (Shadow Mirrors X) • W/Space: Jump Both • Collect Dual Crystals & Reach Portals • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0b0f1e, fogColor: 0x1e1b4b, fogDensity: 0.01, skyColor: 0x6366f1, groundColor: 0x090d16, sunColor: 0xe0e7ff };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.t = 0;
    this.stage = 1;
    this.score = 0;

    // Dual-realm PBR Obsidian & Marble Bridge
    const cyberPbr = createPBRTextureSet('cyber', 8, 2);
    const stonePbr = createPBRTextureSet('stone', 8, 2);
    this.platMatL = new THREE.MeshStandardMaterial({ map: cyberPbr.map, normalMap: cyberPbr.normalMap, color: 0x38bdf8, roughness: 0.35, metalness: 0.45 });
    this.platMatR = new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, color: 0x6366f1, roughness: 0.45, metalness: 0.45 });

    // Divider energy beam
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 12, 6),
      new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.45 })
    );
    divider.position.set(0, 5, 0);
    scene.add(divider);

    this.heroMesh = createArticulatedCharacter({ primaryColor: 0x38bdf8, secondaryColor: 0x0f172a, accentColor: 0xfacc15, weapon: 'none', hasCape: true, scale: 0.85 });
    this.shadowMesh = createArticulatedCharacter({ primaryColor: 0x312e81, secondaryColor: 0x090d16, accentColor: 0xe879f9, weapon: 'none', hasCape: true, scale: 0.85 });
    scene.add(this.heroMesh, this.shadowMesh);

    this.stageGroup = new THREE.Group();
    scene.add(this.stageGroup);
    this.loadStage(1);
    camera.position.set(0, 8.5, 21);
    camera.lookAt(0, 3.5, 0);
  }
  loadStage(n) {
    this.stage = n;
    while (this.stageGroup.children.length) this.stageGroup.remove(this.stageGroup.children[0]);

    this.hero = { x: -11, y: 0, vx: 0, vy: 0, onGround: false };
    this.shadow = { x: 11, y: 0, vx: 0, vy: 0, onGround: false };

    const defs = n === 1
      ? [[-8, 0, 11], [8, 0, 11], [-6, 2.8, 4.5], [6, 2.8, 4.5], [-3, 5.4, 3.8], [3, 5.4, 3.8]]
      : [[-8, 0, 11], [8, 0, 11], [-9, 2.8, 4], [9, 2.8, 4], [-3, 5.2, 4], [3, 5.2, 4]];

    this.platforms = defs.map(([x, y, w]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 2.6), x < 0 ? this.platMatL : this.platMatR);
      m.position.set(x, y - 0.28, 0);
      m.receiveShadow = true; m.castShadow = true;
      this.stageGroup.add(m);
      return { x, y, w };
    });

    const gemMatL = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.4, metalness: 0.3, roughness: 0.1, clearcoat: 1 });
    const gemMatR = new THREE.MeshPhysicalMaterial({ color: 0xe879f9, emissive: 0xe879f9, emissiveIntensity: 1.4, metalness: 0.3, roughness: 0.1, clearcoat: 1 });
    this.crystals = [[-6, 3.7, 'L'], [6, 3.7, 'R']].map(([x, y, side]) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), side === 'L' ? gemMatL : gemMatR);
      m.position.set(x, y, 0);
      this.stageGroup.add(m);
      return { x, y, side, got: false, mesh: m };
    });

    this.portals = { lx: -3, ly: 6.4, rx: 3, ry: 6.4 };
    for (const [px, py, col] of [[this.portals.lx, this.portals.ly, 0x38bdf8], [this.portals.rx, this.portals.ry, 0xe879f9]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.12, 10, 24), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6 }));
      ring.position.set(px, py, 0);
      this.stageGroup.add(ring);
    }
  }
  updateActor(a, dir, jump, minX, maxX, dt) {
    a.vx = dir * 9.5;
    if (jump && a.onGround) { a.vy = 13.5; a.onGround = false; }
    a.vy -= 26 * dt;
    const prevY = a.y;
    a.x = Math.max(minX, Math.min(maxX, a.x + a.vx * dt));
    a.y += a.vy * dt;
    a.onGround = false;
    for (const p of this.platforms) {
      if (Math.abs(a.x - p.x) <= p.w * 0.5 + 0.35 && prevY >= p.y - 0.2 && a.y <= p.y && a.vy <= 0) {
        a.y = p.y; a.vy = 0; a.onGround = true;
      }
    }
    if (a.y < -6) this.loadStage(this.stage);
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const jump = this.input.consumePress('Space') || this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp');
    if (jump) this.sound?.jump?.();

    this.updateActor(this.hero, mx, jump, -13.5, -0.6, dt);
    this.updateActor(this.shadow, -mx, jump, 0.6, 13.5, dt);

    this.heroMesh.position.set(this.hero.x, this.hero.y, 0);
    this.shadowMesh.position.set(this.shadow.x, this.shadow.y, 0);
    if (mx !== 0) {
      this.heroMesh.rotation.y = mx > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.shadowMesh.rotation.y = -mx > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    animateCharacter(this.heroMesh, { time: this.t, speed: Math.abs(this.hero.vx), grounded: this.hero.onGround });
    animateCharacter(this.shadowMesh, { time: this.t, speed: Math.abs(this.shadow.vx), grounded: this.shadow.onGround });

    for (const c of this.crystals) {
      if (c.got) continue;
      c.mesh.rotation.y += 2.6 * dt;
      const a = c.side === 'L' ? this.hero : this.shadow;
      if (Math.hypot(a.x - c.x, a.y + 0.8 - c.y) < 1.3) {
        c.got = true; c.mesh.visible = false; this.score += 200; this.sound?.collect?.();
        this.fx3d?.spawn(c.x, c.y, 0, { count: 16, color: c.side === 'L' ? 0x38bdf8 : 0xe879f9, speed: 7 });
      }
    }

    const bothAtPortal = Math.hypot(this.hero.x - this.portals.lx, this.hero.y + 0.9 - this.portals.ly) < 1.4
      && Math.hypot(this.shadow.x - this.portals.rx, this.shadow.y + 0.9 - this.portals.ry) < 1.4;
    if (bothAtPortal && this.crystals.every(c => c.got)) {
      this.score += 400; this.reportScore(this.score);
      if (this.stage === 1) this.loadStage(2);
      else this.finishStage(3);
      return;
    }

    this.reportScore(this.score);
    this.renderHud(`SHADOW TWIN 3D | STAGE ${this.stage}/2 | CRYSTALS ${this.crystals.filter(c => c.got).length}/2 | SCORE ${this.score}`);
  }
}
export default ShadowTwin;
