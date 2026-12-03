import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class LinksChampionship extends BaseThreeGame {
  getControls() {
    return 'A/D: Aim Shot • E: Switch Club (Driver/Iron/Putter) • Space: Swing Ball • Sink in <= Par 4 • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x38bdf8,
      fogColor: 0x7dd3fc,
      fogDensity: 0.0036,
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

    const waterTex = createSurfaceTexture('water', 10, 14);
    const bay = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 160),
      new THREE.MeshStandardMaterial({ map: waterTex, color: 0x0284c7, roughness: 0.25, metalness: 0.2 })
    );
    bay.rotation.x = -Math.PI / 2;
    bay.position.y = -0.25;

    const roughTex = createSurfaceTexture('turf', 8, 22);
    const rough = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 92),
      new THREE.MeshStandardMaterial({ map: roughTex, color: 0x15803d, roughness: 0.9 })
    );
    rough.rotation.x = -Math.PI / 2;
    rough.position.y = -0.02;

    const fairway = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 84),
      new THREE.MeshStandardMaterial({ map: roughTex, color: 0x22c55e, roughness: 0.78 })
    );
    fairway.rotation.x = -Math.PI / 2;

    const sandTex = createSurfaceTexture('sand', 2, 2);
    const bunker = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 20),
      new THREE.MeshStandardMaterial({ map: sandTex, color: 0xfde68a, roughness: 0.95 })
    );
    bunker.rotation.x = -Math.PI / 2;
    bunker.position.set(-6, 0.03, -4);

    const green = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 24),
      new THREE.MeshStandardMaterial({ map: roughTex, color: 0x4ade80, roughness: 0.65 })
    );
    green.rotation.x = -Math.PI / 2;
    green.position.set(this.hole.x, 0.02, this.hole.z);

    const cup = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    cup.rotation.x = -Math.PI / 2;
    cup.position.set(this.hole.x, 0.04, this.hole.z);

    const flagPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 4.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4 })
    );
    flagPole.position.set(this.hole.x, 2.3, this.hole.z);
    const pennant = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.8, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.25 })
    );
    pennant.position.set(this.hole.x + 0.72, 4.15, this.hole.z);

    // Coastal links pines framing fairway
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x065f46 });
    for (const [px, pz] of [[-16, 18], [16, 12], [-18, -14], [17, -20], [15, 26]]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.6, 6), trunkMat);
      trunk.position.set(px, 1.3, pz);
      const top = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5.2, 8), leafMat);
      top.position.set(px, 4.4, pz);
      scene.add(trunk, top);
    }

    scene.add(bay, rough, fairway, bunker, green, cup, flagPole, pennant);

    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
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
        this.fx3d?.spawn(this.bx, 0.25, this.bz, { count: 8, color: 0x4ade80, speed: 5 });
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
