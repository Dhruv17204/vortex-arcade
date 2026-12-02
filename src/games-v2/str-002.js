import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class SolarisFleetCommand extends BaseThreeGame {
  getControls() {
    return 'A/D: Strafe Flagship • 1: Focus Fire • 2: Shield Matrix • Space: Broadside Salvo • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x020617, fogColor: 0x020617, fogDensity: 0.005, skyColor: 0x1e293b, groundColor: 0x0f172a, sunColor: 0xe0f2fe };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.fx = 0; this.shield = 0; this.stance = 'BALANCED';
    this.flagship = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.flagship.rotation.x = -Math.PI / 2;
    this.flagship.position.set(0, 0, 8);
    scene.add(this.flagship);

    this.enemies = [-6, 0, 6].map(x => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 2.2), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      m.position.set(x, 0, -8); scene.add(m);
      return { mesh: m, x, hp: 50, dead: false };
    });
    this.kills = 0; this.hull = 100; this.cd = 0;
    camera.position.set(0, 12, 16);
    camera.lookAt(0, 0, 0);
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.fx = Math.max(-9, Math.min(9, this.fx + dir * 10 * dt));
    this.flagship.position.x = this.fx;
    if (this.input.consumePress('Digit1')) { this.stance = 'ATTACK'; this.sound?.click?.(); }
    if (this.input.consumePress('Digit2')) { this.stance = 'SHIELD'; this.shield = 3; this.sound?.click?.(); }
    if (this.shield > 0) this.shield -= dt;
    if (this.cd > 0) this.cd -= dt;

    if (this.input.consumePress('Space') && this.cd <= 0) {
      this.cd = 0.35;
      const dmg = this.stance === 'ATTACK' ? 30 : 20;
      const target = this.enemies.find(e => !e.dead && Math.abs(e.x - this.fx) < 4.5);
      if (target) {
        target.hp -= dmg;
        this.sound?.score?.();
        if (target.hp <= 0) { target.dead = true; target.mesh.visible = false; this.kills++; this.sound?.collect?.(); }
      }
    }
    this.hull -= (this.shield > 0 ? 1.0 : 3.5) * dt;
    this.reportScore(this.kills * 250 + Math.round(this.hull * 3));
    this.renderHud(`SOLARIS FLEET | ENEMIES:${3 - this.kills} | HULL:${Math.round(this.hull)}% | STANCE:${this.stance} | SPACE: SALVO`);
    if (this.hull <= 0) { this.failGame('Flagship destroyed!'); return; }
    if (this.kills >= 3) this.finishStage(3);
  }
}
export default SolarisFleetCommand;
