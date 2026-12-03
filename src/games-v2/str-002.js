import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class SolarisFleetCommand extends BaseThreeGame {
  getControls() {
    return 'A/D: Strafe Flagship • 1: Focus Fire • 2: Shield Matrix • Space: Broadside Salvo • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x020617, fogColor: 0x020617, fogDensity: 0.004, skyColor: 0x1e293b, groundColor: 0x0f172a, sunColor: 0xe0f2fe };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const sg = new THREE.BufferGeometry();
    const pos = new Float32Array(450 * 3);
    for (let i = 0; i < 1350; i++) pos[i] = (Math.random() - 0.5) * 140;
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.4 })));

    this.fx = 0; this.shield = 0; this.stance = 'BALANCED';
    this.flagship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.25 }));
    hull.rotation.x = -Math.PI / 2;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 1.2), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    wing.position.z = 0.6;
    this.shieldHalo = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    this.shieldHalo.rotation.x = Math.PI / 2;
    this.shieldHalo.visible = false;
    this.flagship.add(hull, wing, this.shieldHalo);
    this.flagship.position.set(0, 0, 8);
    scene.add(this.flagship);

    this.enemies = [-6, 0, 6].map(x => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 2.4), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5 }));
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      core.position.z = 1.25;
      g.add(body, core);
      g.position.set(x, 0, -8); scene.add(g);
      return { mesh: g, x, hp: 50, dead: false };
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
    this.shieldHalo.visible = this.shield > 0;
    if (this.cd > 0) this.cd -= dt;

    if (this.input.consumePress('Space') && this.cd <= 0) {
      this.cd = 0.35;
      const dmg = this.stance === 'ATTACK' ? 30 : 20;
      const target = this.enemies.find(e => !e.dead && Math.abs(e.x - this.fx) < 4.5);
      if (target) {
        target.hp -= dmg;
        this.fx3d?.spawn(target.x, 0.5, -8, { count: 14, color: 0xfacc15, speed: 9 });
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
