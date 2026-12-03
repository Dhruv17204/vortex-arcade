import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';

export class DesertCrownHyperdrive extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Brake • A/D: Steer • E: Switch Hypercar/Buggy • Shift: Slipstream Boost • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0xd97706,
      fogColor: 0xf59e0b,
      fogDensity: 0.0055,
      skyColor: 0xfef3c7,
      groundColor: 0x92400e,
      sunColor: 0xfffbeb
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.trackLength = 2300 + this.level * 220;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.mode = 'HYPERCAR'; // vs BUGGY
    this.slipstream = 0;
    this.checkpoints = 0;
    this.timeLeft = 80;

    // Desert Floor with Procedural PBR Sand Texture
    const sandTex = createSurfaceTexture('sand', 24, 90);
    const desert = new THREE.Mesh(
      new THREE.PlaneGeometry(500, this.trackLength + 500),
      new THREE.MeshStandardMaterial({ map: sandTex, color: 0xe68a3c, roughness: 0.9 })
    );
    desert.rotation.x = -Math.PI / 2;
    desert.position.set(0, -0.05, -this.trackLength / 2);
    scene.add(desert);

    // 8-lane glass-tower expressway (first half) + sand dune badlands (second half)
    const roadTex = createRoadTexture({ asphalt: '#1f2937', edge: '#f59e0b', dash: '#fde68a', lanes: 4, repeatY: 60 });
    const hwy = new THREE.Mesh(
      new THREE.PlaneGeometry(22, this.trackLength * 0.55),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.45 })
    );
    hwy.rotation.x = -Math.PI / 2;
    hwy.position.set(0, 0, -(this.trackLength * 0.55) / 2);
    scene.add(hwy);

    // Glass towers + dunes
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.85, roughness: 0.15 });
    const duneMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
    for (let z = -120; z > -this.trackLength; z -= 130) {
      if (Math.abs(z) < this.trackLength * 0.55) {
        const h = 25 + (Math.abs(z) % 35);
        for (const side of [-22, 22]) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10), glassMat);
          tower.position.set(side, h / 2, z);
          scene.add(tower);
        }
      } else {
        for (const side of [-20, 20]) {
          const dune = new THREE.Mesh(new THREE.ConeGeometry(16, 11, 6), duneMat);
          dune.position.set(side, 5, z);
          scene.add(dune);
        }
      }
    }

    this.hyperMesh = createVehicleMesh({ bodyColor: 0xf8fafc, accentColor: 0xf59e0b, style: 'hypercar' });
    this.buggyMesh = createVehicleMesh({ bodyColor: 0xef4444, accentColor: 0xfde047, style: 'monster' });
    this.buggyMesh.scale.setScalar(0.68);
    this.buggyMesh.visible = false;
    scene.add(this.hyperMesh, this.buggyMesh);

    // Canyon Checkpoint Gates
    this.gates = [];
    const gateMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    for (let i = 1; i <= 10; i++) {
      const gz = -i * (this.trackLength / 11);
      const gx = Math.sin(i * 1.4) * 5;
      const g = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 8, 20), gateMat);
      g.position.set(gx, 2.2, gz);
      scene.add(g);
      this.gates.push({ mesh: g, x: gx, z: gz, cleared: false });
    }

    // AI Heat-Haze Rival
    this.rival = createVehicleMesh({ bodyColor: 0x1e293b, accentColor: 0x38bdf8, style: 'hypercar' });
    this.rivalZ = -22;
    this.rivalX = 0;
    scene.add(this.rival);

    camera.position.set(0, 5, 11);
  }

  update(dt) {
    if (this.input.consumePress('KeyE')) {
      this.mode = this.mode === 'HYPERCAR' ? 'BUGGY' : 'HYPERCAR';
      this.hyperMesh.visible = this.mode === 'HYPERCAR';
      this.buggyMesh.visible = this.mode === 'BUGGY';
      if (this.sound?.click) this.sound.click();
    }

    const onTarmac = Math.abs(this.z) < this.trackLength * 0.55;
    let topSpeed = 84;
    if (onTarmac && this.mode === 'BUGGY') topSpeed = 62;
    if (!onTarmac && this.mode === 'HYPERCAR') topSpeed = 48;
    if (!onTarmac && this.mode === 'BUGGY') topSpeed = 78;

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const boost = this.input.anyDown(['ShiftLeft', 'ShiftRight', 'Space']) && this.slipstream > 5;

    // Heat-haze slipstream charge when behind rival
    const distToRival = this.z - this.rivalZ;
    if (distToRival > 4 && distToRival < 40 && Math.abs(this.x - this.rivalX) < 3.5) {
      this.slipstream = Math.min(100, this.slipstream + 32 * dt);
    }

    if (boost) {
      this.speed = Math.min(topSpeed * 1.3, this.speed + 52 * dt);
      this.slipstream = Math.max(0, this.slipstream - 30 * dt);
      this.fx3d?.spawn(this.x, 0.5, this.z + 2.2, { count: 4, color: '#facc15', speed: 9, gravity: 2 });
    } else if (throttle) {
      this.speed = Math.min(topSpeed, this.speed + 34 * dt);
      if (!onTarmac && Math.random() < 0.45) {
        this.fx3d?.spawn(this.x, 0.25, this.z + 2.0, { count: 2, color: '#d97706', speed: 4.5, gravity: 6 });
      }
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 62 * dt);
    } else {
      this.speed = Math.max(0, this.speed - 14 * dt);
    }

    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.x = Math.max(-9.5, Math.min(9.5, this.x + steer * 19 * dt));
    this.z -= this.speed * dt;

    const activeMesh = this.mode === 'HYPERCAR' ? this.hyperMesh : this.buggyMesh;
    activeMesh.position.set(this.x, onTarmac ? 0 : Math.sin(this.z * 0.15) * 0.2, this.z);
    activeMesh.rotation.z = -steer * 0.08;

    this.rivalZ -= (63 + this.level) * dt;
    this.rivalX = Math.sin(this.rivalZ * 0.02) * 4;
    this.rival.position.set(this.rivalX, 0, this.rivalZ);

    for (const g of this.gates) {
      if (!g.cleared && Math.abs(g.z - this.z) < 4 && Math.abs(g.x - this.x) < 4.5) {
        g.cleared = true;
        g.mesh.visible = false;
        this.checkpoints++;
        this.timeLeft += 3.5;
        this.slipstream = Math.min(100, this.slipstream + 25);
        if (this.sound?.score) this.sound.score();
      }
    }

    this.ctx3d.camera.position.set(this.x * 0.6, 5.2, this.z + 10.5);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.5, this.z - 22);

    this.timeLeft -= dt;
    this.reportScore(Math.abs(this.z) * 0.45 + this.checkpoints * 180);

    if (Math.abs(this.z) >= this.trackLength) {
      this.finishStage(this.checkpoints >= 7 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    const onTarmac = Math.abs(this.z) < this.trackLength * 0.55;
    const surface = onTarmac ? 'TARMAC EXPRESSWAY' : 'RED DUNE BADLANDS';
    const mismatch = (onTarmac && this.mode === 'BUGGY') || (!onTarmac && this.mode === 'HYPERCAR');
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#fbbf24;">${surface}</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 3.1)} KM/H</div><div style="font-size:11px;color:${mismatch ? '#f87171' : '#4ade80'};">Vehicle: ${this.mode} ${mismatch ? '(PRESS E!)' : ''}</div>`,
      topCenter: `CHECKPOINTS ${this.checkpoints}/10`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div>`,
      bottomLeft: `E: Switch Hypercar/Buggy • Draft rival for Slipstream`,
      bottomRight: `<div style="font-size:11px;color:#38bdf8;">SLIPSTREAM BOOST</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.slipstream)}%;height:100%;background:#f59e0b;"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default DesertCrownHyperdrive;
