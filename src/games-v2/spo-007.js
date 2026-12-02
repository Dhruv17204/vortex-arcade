import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class RingKingsHeavyweight extends BaseThreeGame {
  getControls() {
    return 'A/D: Directional Slip • Space: Jab/Hook Combo • F: Heavy Uppercut • Shift: Guard • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x090d16,
      fogColor: 0x111827,
      fogDensity: 0.01,
      skyColor: 0xf8fafc,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.myHp = 100;
    this.aiHp = 100;
    this.stamina = 100;
    this.slipX = 0;
    this.aiTimer = 1.1;
    this.punchAnim = 0;

    const canvasMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.8 });
    const ring = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 12), canvasMat);
    ring.position.y = -0.4;
    scene.add(ring);

    this.player = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.0), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.player.position.set(0, 1.1, 2.2);
    this.opponent = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 1.1), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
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
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.input.consumePress('KeyF') && this.stamina >= 25) {
      this.stamina -= 25;
      this.punchAnim = 0.3;
      this.aiHp = Math.max(0, this.aiHp - 24);
      this.reportScore(this.score + 240);
      if (this.sound?.score) this.sound.score();
    }

    this.aiTimer -= dt;
    if (this.aiTimer <= 0) {
      this.aiTimer = 1.25;
      const slipped = Math.abs(this.slipX) > 0.75;
      if (!slipped) {
        const dmg = guarding ? 5 : 16;
        this.myHp = Math.max(0, this.myHp - dmg);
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
