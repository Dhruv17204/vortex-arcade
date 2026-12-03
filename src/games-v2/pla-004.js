import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class KitsuneExpress extends BaseThreeGame {
  getControls() {
    return 'A/D: Switch Rails • Space: Jump • Shift: Fox-Spirit Dash • Collect Spirit Orbs • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x1e1b4b, fogColor: 0x312e81, fogDensity: 0.0055, skyColor: 0xf472b6, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.lane = 0; this.z = 0; this.y = 0; this.vy = 0; this.speed = 36; this.orbs = 0;

    // Cyber-shrine railway deck & twin glowing rails per lane
    const cyberTex = createSurfaceTexture('cyber', 4, 120);
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 1800),
      new THREE.MeshStandardMaterial({ map: cyberTex, color: 0x1e1b4b, roughness: 0.45 })
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, -0.15, -900);
    scene.add(deck);

    for (const rx of [-4, 0, 4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 1800), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      rail.position.set(rx, 0, -900); scene.add(rail);
    }

    // Glowing Crimson Torii Gates along the Spirit Line
    const toriiMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35 });
    for (let z = -120; z >= -1400; z -= 180) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 0.8), toriiMat);
      top.position.set(0, 7.2, z);
      for (const sx of [-6.8, 6.8]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 7.5, 8), toriiMat);
        pillar.position.set(sx, 3.75, z);
        scene.add(pillar);
      }
      scene.add(top);
    }

    this.orbList = Array.from({ length: 12 }, (_, i) => {
      const lx = [-4, 0, 4][i % 3]; const lz = -90 - i * 110;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.7 }));
      m.position.set(lx, 1.4, lz); scene.add(m); return { mesh: m, x: lx, z: lz, taken: false };
    });

    // Articulated Kitsune Fox-Spirit Runner
    this.fox = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.8), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 4), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    earL.position.set(-0.32, 0.7, -0.5);
    const earR = earL.clone(); earR.position.x = 0.32;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    tail.rotation.x = Math.PI * 0.45;
    tail.position.set(0, 0.3, 1.25);
    this.fox.add(body, earL, earR, tail);
    scene.add(this.fox); camera.position.set(0, 5, 10);
  }
  update(dt) {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.lane = Math.max(-1, this.lane - 1);
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.lane = Math.min(1, this.lane + 1);
    if (this.input.consumePress('Space') && this.y <= 0.1) {
      this.vy = 11;
      this.fx3d?.spawn(this.lane * 4, 0.2, this.z, { count: 8, color: 0xf472b6, speed: 6 });
      if (this.sound?.jump) this.sound.jump();
    }
    this.vy -= 26 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (this.y === 0) this.vy = 0;
    const dash = this.input.anyDown(['ShiftLeft', 'ShiftRight']) ? 1.4 : 1.0;
    if (dash > 1 && Math.random() < 0.35) this.fx3d?.spawn(this.lane * 4, this.y + 0.6, this.z + 1.2, { count: 2, color: 0x22d3ee, speed: 3 });
    this.z -= this.speed * dash * dt;
    const px = this.lane * 4;
    this.fox.position.set(px, this.y + 0.7, this.z);
    for (const o of this.orbList) {
      if (!o.taken) o.mesh.rotation.y += 2.5 * dt;
      if (!o.taken && Math.abs(o.z - this.z) < 4 && Math.abs(o.x - px) < 1.8) {
        o.taken = true; o.mesh.visible = false; this.orbs++;
        this.fx3d?.spawn(o.x, 1.4, o.z, { count: 14, color: 0x22d3ee, speed: 8 });
        if (this.sound?.score) this.sound.score();
      }
    }
    this.ctx3d.camera.position.set(px * 0.6, 5 + this.y * 0.4, this.z + 10);
    this.ctx3d.camera.lookAt(px * 0.8, 1.2, this.z - 16);
    this.reportScore(Math.abs(this.z) * 0.4 + this.orbs * 200);
    if (Math.abs(this.z) >= 1400) this.finishStage(3);
  }
  renderHud() {
    this.hud.update({ topLeft: `<div style="font-size:11px;color:#f472b6;">KITSUNE EXPRESS</div><div style="font-size:18px;font-weight:800;">ORBS ${this.orbs}/12</div>`, topCenter: `${Math.min(100, Math.round((Math.abs(this.z) / 1400) * 100))}% RAIL`, topRight: `<div style="font-size:11px;color:#facc15;">SCORE ${this.score}</div>`, bottomLeft: `A/D: Rails • Space: Jump • Shift: Fox Dash`, bottomRight: ``, bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : '' });
  }
}
export default KitsuneExpress;
