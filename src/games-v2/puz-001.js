import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class ChronosObservatory extends BaseThreeGame {
  getControls() {
    return 'WASD: Walk • E / Space: Rotate Nearest Astrolabe Dial • Z: Time-Rewind • H: Hint • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x050816,
      fogColor: 0x0f172a,
      fogDensity: 0.008,
      skyColor: 0x93c5fd,
      groundColor: 0x1e293b,
      sunColor: 0xfef08a
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.pz = 14;
    this.yaw = 0;
    this.movesLeft = 12;
    this.history = [];
    this.hintText = '';

    // Planetarium patterned marble floor
    const floorTex = createSurfaceTexture('stone', 6, 6);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 24, 0.8, 32),
      new THREE.MeshStandardMaterial({ map: floorTex, color: 0x334155, roughness: 0.45, metalness: 0.35 })
    );
    floor.position.y = -0.4;
    scene.add(floor);

    // Central Astrolabe
    this.core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.8, 0),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x92400e, emissiveIntensity: 0.5 })
    );
    this.core.position.set(0, 3.2, 0);
    scene.add(this.core);

    // 3 Constellation Dials: targets [1, 2, 1] (90-deg steps)
    const coords = [[-10, 0], [0, -11], [10, 0]];
    const targets = [1, 2, 1];
    this.dials = coords.map(([x, z], i) => {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.8, 1.8, 12),
        new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.6, roughness: 0.35 })
      );
      ped.position.set(x, 0.9, z);
      const pointer = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.4, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
      );
      pointer.position.set(x, 2.1, z);
      scene.add(ped, pointer);
      return { x, z, step: 0, target: targets[i], pointer };
    });

    this.player = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.9, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    this.player.position.y = 0.95;
    scene.add(this.player);

    camera.position.set(0, 14, 22);
  }

  rotateDial(idx) {
    if (idx < 0 || idx >= this.dials.length || this.movesLeft <= 0) return false;
    this.history.push({
      px: this.px,
      pz: this.pz,
      steps: this.dials.map((d) => d.step),
      movesLeft: this.movesLeft
    });
    const d = this.dials[idx];
    d.step = (d.step + 1) % 4;
    d.pointer.rotation.y = d.step * (Math.PI / 2);
    this.movesLeft--;
    this.fx3d?.spawn(d.x, 2.4, d.z, { count: 16, color: d.step === d.target ? '#4ade80' : '#38bdf8', speed: 9 });
    this.reportScore(this.dials.filter((x) => x.step === x.target).length * 300);
    if (this.sound?.click) this.sound.click();

    if (this.dials.every((x) => x.step === x.target)) {
      this.reportScore(1200 + this.movesLeft * 50);
      this.finishStage(this.movesLeft >= 6 ? 3 : 2);
    } else if (this.movesLeft <= 0) {
      this.failGame();
    }
    return true;
  }

  undo() {
    const prev = this.history.pop();
    if (!prev) return false;
    this.px = prev.px;
    this.pz = prev.pz;
    this.movesLeft = prev.movesLeft;
    prev.steps.forEach((s, i) => {
      this.dials[i].step = s;
      this.dials[i].pointer.rotation.y = s * (Math.PI / 2);
    });
    this.reportScore(this.dials.filter((x) => x.step === x.target).length * 300);
    return true;
  }

  update(dt) {
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.yaw -= turn * 2.5 * dt;
    this.px = THREE.MathUtils.clamp(this.px - Math.sin(this.yaw) * fwd * 14 * dt, -20, 20);
    this.pz = THREE.MathUtils.clamp(this.pz - Math.cos(this.yaw) * fwd * 14 * dt, -20, 20);

    this.player.position.set(this.px, 0.95, this.pz);
    this.player.rotation.y = this.yaw;
    this.core.rotation.y += 1.2 * dt;

    if (this.input.consumePress('KeyE') || this.input.consumePress('Space')) {
      let bestIdx = -1;
      let bestD = 5.5;
      this.dials.forEach((d, i) => {
        const dist = Math.hypot(d.x - this.px, d.z - this.pz);
        if (dist < bestD) { bestD = dist; bestIdx = i; }
      });
      if (bestIdx >= 0) this.rotateDial(bestIdx);
    }

    if (this.input.consumePress('KeyZ')) this.undo();
    if (this.input.consumePress('KeyH')) {
      const next = this.dials.findIndex((d) => d.step !== d.target);
      this.hintText = next >= 0 ? `HINT: Rotate Dial #${next + 1} (${this.dials[next].step} -> ${this.dials[next].target})` : '';
    }

    for (const d of this.dials) {
      const aligned = d.step === d.target;
      d.pointer.material.color.setHex(aligned ? 0x4ade80 : 0x38bdf8);
    }

    this.ctx3d.camera.position.set(this.px * 0.5, 13, this.pz * 0.5 + 20);
    this.ctx3d.camera.lookAt(0, 1.5, 0);
  }

  renderHud() {
    const aligned = this.dials.filter((d) => d.step === d.target).length;
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">CHRONOS OBSERVATORY</div><div style="font-size:18px;font-weight:800;">DIALS ${aligned}/3 ALIGNED</div>`,
      topCenter: this.hintText || `ASTROLABLE STAR-BEAM ROUTING`,
      topRight: `<div style="font-size:11px;color:#facc15;">MOVES LEFT</div><div style="font-size:18px;font-weight:800;">${this.movesLeft}</div>`,
      bottomLeft: `WASD: Move • E/Space: Rotate Dial • Z: Time-Rewind • H: Hint`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default ChronosObservatory;
