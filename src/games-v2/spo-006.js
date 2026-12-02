import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class LinksChampionship extends BaseThreeGame {
  getControls() {
    return 'A/D: Aim Shot • E: Switch Club (Driver/Iron/Putter) • Space: Swing Ball • Sink in <= Par 4 • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x38bdf8,
      fogColor: 0x7dd3fc,
      fogDensity: 0.004,
      skyColor: 0xe0f2fe,
      groundColor: 0x15803d,
      sunColor: 0xfef9c3
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.bx = 0; this.by = 0.22; this.bz = 36;
    this.bvx = 0; this.bvy = 0; this.bvz = 0;
    this.moving = false;
    this.aim = 0;
    this.clubs = [
      { name: 'DRIVER', power: 29, loft: 10 },
      { name: 'IRON', power: 19, loft: 12 },
      { name: 'PUTTER', power: 9, loft: 0 }
    ];
    this.clubIdx = 0;
    this.strokes = 0;
    this.par = 4;
    this.windX = 1.4;
    this.hole = { x: 0, z: -26 };

    const fairway = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 84),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
    );
    fairway.rotation.x = -Math.PI / 2;
    const bunker = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 16),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 })
    );
    bunker.rotation.x = -Math.PI / 2;
    bunker.position.set(-6, 0.03, -4);
    const cup = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    cup.rotation.x = -Math.PI / 2;
    cup.position.set(this.hole.x, 0.04, this.hole.z);
    const flag = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 4.5, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    flag.position.set(this.hole.x, 2.25, this.hole.z);
    scene.add(fairway, bunker, cup, flag);

    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    this.aimLine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 5), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    scene.add(this.ball, this.aimLine);

    camera.position.set(0, 10, 46);
  }

  update(dt) {
    if (!this.moving) {
      const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
      this.aim = THREE.MathUtils.clamp(this.aim + turn * 1.4 * dt, -1.1, 1.1);
      if (this.input.consumePress('KeyE')) {
        this.clubIdx = (this.clubIdx + 1) % this.clubs.length;
        if (this.sound?.click) this.sound.click();
      }
      if (this.input.consumePress('Space')) {
        const club = this.clubs[this.clubIdx];
        this.strokes++;
        this.moving = true;
        this.bvx = Math.sin(this.aim) * club.power;
        this.bvz = -Math.cos(this.aim) * club.power;
        this.bvy = club.loft;
        if (this.sound?.hit) this.sound.hit();
      }
    } else {
      if (this.by > 0.3) this.bvx += this.windX * dt;
      this.bvy -= 18 * dt;
      this.bx += this.bvx * dt;
      this.by += this.bvy * dt;
      this.bz += this.bvz * dt;
      if (this.by <= 0.22) {
        this.by = 0.22;
        this.bvy = Math.abs(this.bvy) > 2 ? Math.abs(this.bvy) * 0.45 : 0;
        this.bvx *= Math.pow(0.2, dt);
        this.bvz *= Math.pow(0.2, dt);
      }
      if (Math.hypot(this.bx - this.hole.x, this.bz - this.hole.z) < 1.35 && Math.hypot(this.bvx, this.bvz) < 14) {
        this.reportScore(Math.max(300, (this.par + 2 - this.strokes) * 400));
        this.finishStage(this.strokes <= this.par ? 3 : 2);
        return;
      }
      if (this.by <= 0.25 && Math.hypot(this.bvx, this.bvz) < 0.45) {
        this.moving = false;
        this.bvx = 0; this.bvz = 0; this.bvy = 0;
        if (Math.hypot(this.bx - this.hole.x, this.bz - this.hole.z) < 10) this.clubIdx = 2;
        if (this.strokes >= 7) this.failGame();
      }
    }

    this.ball.position.set(this.bx, this.by, this.bz);
    this.aimLine.visible = !this.moving;
    this.aimLine.position.set(this.bx + Math.sin(this.aim) * 2.5, 0.1, this.bz - Math.cos(this.aim) * 2.5);
    this.aimLine.rotation.y = -this.aim;

    this.ctx3d.camera.position.set(this.bx * 0.6, 8.5, this.bz + 12);
    this.ctx3d.camera.lookAt(this.bx, 0.5, this.bz - 12);
  }

  renderHud() {
    const dist = Math.round(Math.hypot(this.bx - this.hole.x, this.bz - this.hole.z));
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#4ade80;">LINKS CHAMPIONSHIP</div><div style="font-size:18px;font-weight:800;">STROKES ${this.strokes} / PAR ${this.par}</div><div style="font-size:11px;">Club: ${this.clubs[this.clubIdx].name} (E)</div>`,
      topCenter: `${dist}Y TO PIN • WIND +${this.windX.toFixed(1)}`,
      topRight: `<div style="font-size:11px;color:#facc15;">SCORE</div><div style="font-size:18px;font-weight:800;">${this.score}</div>`,
      bottomLeft: `A/D: Aim • E: Club • Space: Swing`,
      bottomRight: `<div style="font-size:11px;">Coastal Par 4</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default LinksChampionship;
