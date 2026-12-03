import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class ArchitectOfMirrors extends BaseThreeGame {
  getControls() {
    return '1/2/3: Select Prism/Bridge • E/Space: Rotate • WASD: Walk to Exit Altar • Z: Undo • H: Hint • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x1e1b4b,
      fogColor: 0x312e81,
      fogDensity: 0.006,
      skyColor: 0xe0e7ff,
      groundColor: 0x1e293b,
      sunColor: 0xfef3c7
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.px = 0;
    this.pz = 14;
    this.selected = 0;
    this.moves = 0;
    this.maxMoves = 14;
    this.history = [];
    this.hintText = '';

    // Start & Goal carved marble platforms
    const marbleTex = createSurfaceTexture('stone', 3, 3);
    const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xe2e8f0, roughness: 0.35 });
    const startPlat = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 10), marbleMat);
    startPlat.position.set(0, -0.5, 12);
    const goalPlat = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 10), marbleMat);
    goalPlat.position.set(0, -0.5, -14);
    scene.add(startPlat, goalPlat);

    // Rotating Stairway Bridge (Element 2, target rotation = 0)
    this.bridgeStep = 1; // starts misaligned (perpendicular)
    this.bridgeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
    );
    this.bridgeMesh.position.set(0, -0.4, -1);
    this.bridgeMesh.rotation.y = Math.PI / 2;
    scene.add(this.bridgeMesh);

    // 2 Prisms (Elements 0 & 1, targets = 2 and 1)
    this.prisms = [
      { step: 0, target: 2, mesh: null },
      { step: 0, target: 1, mesh: null }
    ];
    const prismCoords = [[-7, 1], [7, 1]];
    prismCoords.forEach(([x, z], i) => {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 2.8, 4),
        new THREE.MeshStandardMaterial({ color: i === 0 ? 0x22d3ee : 0xe879f9, metalness: 0.4, roughness: 0.2 })
      );
      m.position.set(x, 1.4, z);
      scene.add(m);
      this.prisms[i].mesh = m;
    });

    this.altar = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.3, 0),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.7 })
    );
    this.altar.position.set(0, 1.8, -14);
    scene.add(this.altar);

    this.player = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.9, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    this.player.position.set(this.px, 0.95, this.pz);
    scene.add(this.player);

    camera.position.set(0, 16, 22);
  }

  rotateSelected() {
    if (this.moves >= this.maxMoves) return;
    this.history.push({
      p0: this.prisms[0].step,
      p1: this.prisms[1].step,
      b: this.bridgeStep,
      moves: this.moves
    });
    this.moves++;
    if (this.selected < 2) {
      const p = this.prisms[this.selected];
      p.step = (p.step + 1) % 4;
      p.mesh.rotation.y = p.step * (Math.PI / 2);
      this.fx3d?.spawn(p.mesh.position.x, 2.4, p.mesh.position.z, { count: 14, color: this.selected === 0 ? '#22d3ee' : '#e879f9', speed: 8 });
    } else {
      this.bridgeStep = (this.bridgeStep + 1) % 2;
      this.bridgeMesh.rotation.y = this.bridgeStep * (Math.PI / 2);
      this.fx3d?.spawn(0, 1.0, -1, { count: 18, color: '#38bdf8', speed: 10 });
    }
    this.reportScore(this.prisms.filter((x) => x.step === x.target).length * 250 + (this.bridgeStep === 0 ? 300 : 0));
    if (this.sound?.click) this.sound.click();
    if (this.moves >= this.maxMoves && !this.isBridgeAligned()) {
      this.failGame();
    }
  }

  isBridgeAligned() {
    return this.bridgeStep === 0 && this.prisms[0].step === this.prisms[0].target && this.prisms[1].step === this.prisms[1].target;
  }

  undo() {
    const prev = this.history.pop();
    if (!prev) return false;
    this.prisms[0].step = prev.p0;
    this.prisms[1].step = prev.p1;
    this.bridgeStep = prev.b;
    this.moves = prev.moves;
    this.prisms[0].mesh.rotation.y = prev.p0 * (Math.PI / 2);
    this.prisms[1].mesh.rotation.y = prev.p1 * (Math.PI / 2);
    this.bridgeMesh.rotation.y = prev.b * (Math.PI / 2);
    return true;
  }

  update(dt) {
    if (this.input.consumePress('Digit1')) this.selected = 0;
    if (this.input.consumePress('Digit2')) this.selected = 1;
    if (this.input.consumePress('Digit3')) this.selected = 2;
    if (this.input.consumePress('KeyE') || this.input.consumePress('Space')) this.rotateSelected();
    if (this.input.consumePress('KeyZ')) this.undo();
    if (this.input.consumePress('KeyH')) {
      this.hintText = 'HINT: Set Prism 1->2, Prism 2->1, Bridge 3->Aligned';
    }

    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);

    const nx = THREE.MathUtils.clamp(this.px + mx * 11 * dt, -4.2, 4.2);
    const nz = THREE.MathUtils.clamp(this.pz + mz * 11 * dt, -17, 16);

    // Only allow crossing the bridge chasm (z < 7) when bridge & prisms are aligned!
    if (nz >= 7 || this.isBridgeAligned()) {
      this.px = nx;
      this.pz = nz;
    }

    this.player.position.set(this.px, 0.95, this.pz);
    this.altar.rotation.y += 1.6 * dt;

    if (this.isBridgeAligned() && Math.hypot(this.px, this.pz + 14) < 3.0) {
      this.reportScore(1400 - this.moves * 40);
      this.finishStage(this.moves <= 6 ? 3 : 2);
    }

    this.ctx3d.camera.position.set(this.px * 0.4, 15, this.pz * 0.4 + 21);
    this.ctx3d.camera.lookAt(0, 0.5, -1);
  }

  renderHud() {
    const names = ['Prism 1 (Cyan)', 'Prism 2 (Magenta)', 'Stairway Bridge'];
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#a5b4fc;">ARCHITECT OF MIRRORS</div><div style="font-size:16px;font-weight:800;">Selected: ${names[this.selected]}</div><div style="font-size:11px;">P1:${this.prisms[0].step}/2 • P2:${this.prisms[1].step}/1 • Bridge:${this.bridgeStep === 0 ? 'OK' : 'OFF'}</div>`,
      topCenter: this.hintText || (this.isBridgeAligned() ? 'PATH UNLOCKED — WALK TO ALTAR!' : 'ALIGN PRISMS & BRIDGE'),
      topRight: `<div style="font-size:11px;color:#facc15;">MOVES</div><div style="font-size:18px;font-weight:800;">${this.moves}/${this.maxMoves}</div>`,
      bottomLeft: `1/2/3: Select • E/Space: Rotate • WASD: Walk • Z: Undo • H: Hint`,
      bottomRight: `<div style="font-size:11px;">Score: ${this.score}</div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default ArchitectOfMirrors;
