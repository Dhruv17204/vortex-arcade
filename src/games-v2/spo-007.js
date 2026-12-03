import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class RingKingsHeavyweight extends BaseThreeGame {
  getControls() {
    return 'A/D: Directional Slip • Space: Jab/Hook Combo • F: Heavy Uppercut • Shift: Guard • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x090d16,
      fogColor: 0x111827,
      fogDensity: 0.0085,
      skyColor: 0xf8fafc,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  _makeBoxer(shortCol, gloveCol, skinCol, scale = 1) {
    const g = new THREE.Group();
    const trunks = new THREE.Mesh(
      new THREE.BoxGeometry(1.1 * scale, 0.55 * scale, 0.72 * scale),
      new THREE.MeshStandardMaterial({ color: shortCol, roughness: 0.5 })
    );
    trunks.position.y = -0.35 * scale;
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(1.22 * scale, 0.96 * scale, 0.78 * scale),
      new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.6 })
    );
    torso.position.y = 0.38 * scale;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 * scale, 12, 10),
      new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.55 })
    );
    head.position.y = 1.08 * scale;
    const gloveL = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 * scale, 10, 10),
      new THREE.MeshStandardMaterial({ color: gloveCol, roughness: 0.35, metalness: 0.2 })
    );
    gloveL.position.set(-0.62 * scale, 0.55 * scale, -0.58 * scale);
    const gloveR = gloveL.clone();
    gloveR.position.x = 0.62 * scale;
    g.add(trunks, torso, head, gloveL, gloveR);
    return g;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.myHp = 100;
    this.aiHp = 100;
    this.stamina = 100;
    this.slipX = 0;
    this.aiTimer = 1.1;
    this.punchAnim = 0;

    const canvasTex = createSurfaceTexture('stone', 4, 4);
    const canvasMat = new THREE.MeshStandardMaterial({ map: canvasTex, color: 0x1d4ed8, roughness: 0.78 });
    const ring = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 12), canvasMat);
    ring.position.y = -0.4;
    const emblem = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.3, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    emblem.rotation.x = -Math.PI / 2;
    emblem.position.y = 0.02;

    // 4 Ring corner posts + pads + 3-tier tensioned ropes
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
    const corners = [[-5.7, -5.7], [5.7, -5.7], [-5.7, 5.7], [5.7, 5.7]];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cz] = corners[i];
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 0.45), i % 2 === 0 ? blueMat : redMat);
      pad.position.set(cx, 1.25, cz);
      scene.add(pad);
    }
    for (const ry of [0.8, 1.45, 2.1]) {
      for (const rz of [-5.7, 5.7]) {
        const rope = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.08, 0.08), ropeMat);
        rope.position.set(0, ry, rz);
        scene.add(rope);
      }
      for (const rx of [-5.7, 5.7]) {
        const rope = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 11.4), ropeMat);
        rope.position.set(rx, ry, 0);
        scene.add(rope);
      }
    }

    // Overhead Arena Lighting Truss
    const truss = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
    truss.position.set(0, 7.2, 0);
    const spotRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    spotRing.rotation.x = Math.PI / 2;
    spotRing.position.set(0, 6.8, 0);
    scene.add(ring, emblem, truss, spotRing);

    this.player = this._makeBoxer(0x0284c7, 0x38bdf8, 0xfdba74, 1.0);
    this.player.position.set(0, 1.1, 2.2);
    this.opponent = this._makeBoxer(0x991b1b, 0xef4444, 0xd97706, 1.12);
    this.opponent.rotation.y = Math.PI;
    this.opponent.position.set(0, 1.2, -1.5);
    scene.add(this.player, this.opponent);

    camera.position.set(0, 4.2, 8.2);
    camera.lookAt(0, 1.3, -1);
  }

  update(dt) {
    if (this.punchAnim > 0) this.punchAnim -= dt;
    const slipIn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const guarding = this.input.anyDown(['ShiftLeft', 'ShiftRight']);

    this.slipX = THREE.MathUtils.lerp(this.slipX, slipIn * 1.4, 10 * dt);
    this.stamina = Math.min(100, this.stamina + 16 * dt);

    if (this.input.consumePress('Space') && this.stamina >= 12) {
      this.stamina -= 12;
      this.punchAnim = 0.2;
      this.aiHp = Math.max(0, this.aiHp - 12);
      this.reportScore(this.score + 120);
      this.fx3d?.spawn(0, 1.7, -1.2, { count: 8, color: 0x38bdf8, speed: 6 });
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.input.consumePress('KeyF') && this.stamina >= 25) {
      this.stamina -= 25;
      this.punchAnim = 0.3;
      this.aiHp = Math.max(0, this.aiHp - 24);
      this.reportScore(this.score + 240);
      this.fx3d?.spawn(0, 1.85, -1.2, { count: 14, color: 0xfacc15, speed: 8 });
      if (this.sound?.score) this.sound.score();
    }

    this.aiTimer -= dt;
    if (this.aiTimer <= 0) {
      this.aiTimer = 1.25;
      const slipped = Math.abs(this.slipX) > 0.75;
      if (!slipped) {
        const dmg = guarding ? 5 : 16;
        this.myHp = Math.max(0, this.myHp - dmg);
        this.fx3d?.spawn(this.slipX, 1.6, 1.8, { count: 8, color: 0xef4444, speed: 5 });
        if (this.sound?.hit) this.sound.hit();
      }
    }

    this.player.position.set(this.slipX, 1.1, 2.2 - (this.punchAnim > 0 ? 0.8 : 0));
    this.opponent.position.set(Math.sin(performance.now() * 0.004) * 0.4, 1.2, -1.5);

    if (this.aiHp <= 0) {
      this.finishStage(this.myHp >= 65 ? 3 : 2);
    } else if (this.myHp <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">RING KINGS</div><div style="font-size:18px;font-weight:800;">YOU ${Math.round(this.myHp)}%</div><div style="font-size:11px;">Stamina: ${Math.round(this.stamina)}%</div>`,
      topCenter: `HEAVYWEIGHT TITLE BOUT`,
      topRight: `<div style="font-size:11px;color:#ef4444;">CHALLENGER</div><div style="font-size:18px;font-weight:800;">${Math.round(this.aiHp)}%</div>`,
      bottomLeft: `A/D: Slip • Space: Jab/Hook • F: Uppercut • Shift: Guard`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default RingKingsHeavyweight;
