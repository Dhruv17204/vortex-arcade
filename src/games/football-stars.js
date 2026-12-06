// Football Stars - AAA 3D Championship Stadium Soccer Shootout (30 Stages)
import * as THREE from 'three';
import {
  createThreeContext,
  createPBRTextureSet,
  createArticulatedCharacter,
  animateCharacter,
  createThreeParticlePool,
  createHudOverlay
} from '../shared/v2/three-kit.js';

export class FootballStars {
  constructor() {
    this.canvas = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.paused = false;
    this.quality = 'ULTRA';
    this.animId = null;
    this.listenersAttached = false;

    this.score = 0;
    this.currentLevel = 1;
    this.attemptsLeft = 5;
    this.goalsScored = 0;
    this.goalsTarget = 3;
    this.time = 0;

    this.ball = {
      pos: new THREE.Vector3(0, 0.35, 11),
      vel: new THREE.Vector3(0, 0, 0),
      curve: 0,
      state: 'ready', // 'ready' | 'flight' | 'result'
      resultTimer: 0
    };
    this.keeper = { x: 0, targetX: 0, diveDir: 0 };
    this.aim = { x: 0, y: 1.4 };
    this.charging = false;
    this.power = 0;
    this.keys = {};

    this.three = null;
    this.hud = null;
    this.vfx = null;
    this.ballMesh = null;
    this.keeperMesh = null;
    this.targetRing = null;

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  getControls() {
    return 'Mouse: Aim Target | Hold Click / Space: Charge & Shoot | A / D: Curve Swerve | P: Pause';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.three = createThreeContext(canvas, {
      quality: this.quality,
      bg: 0x0b1628,
      skyColor: 0x38bdf8,
      groundColor: 0x14532d,
      fogColor: 0x0b1628,
      fogDensity: 0.009,
      fov: 48,
      sunIntensity: 2.1,
      bloomStrength: 0.28,
      bloomThreshold: 1.08
    });
    this.hud = createHudOverlay(canvas);
    this.vfx = createThreeParticlePool(this.three.scene, 240);

    this.attachListeners();
    this.loadLevel(1);
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  start() {}

  setQuality(q) {
    this.quality = q;
    this.three?.setQuality(q);
  }

  togglePause() {
    this.paused = !this.paused;
    this.hud?.banner(this.paused ? 'PAUSED' : '');
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
      window.addEventListener('mouseup', this.handleMouseUp);
    }
    this.listenersAttached = true;
  }

  handleResize() {
    this.three?.resize();
  }

  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.aim.x = Math.max(-4.5, Math.min(4.5, nx * 5.2));
    this.aim.y = Math.max(0.4, Math.min(3.3, 1.8 + ny * 1.6));
  }

  handleMouseDown() {
    if (this.paused || !this.running || this.ball.state !== 'ready') return;
    this.charging = true;
    this.power = 0.25;
  }

  handleMouseUp() {
    if (this.charging) {
      this.charging = false;
      this.shoot();
    }
  }

  handleKeyDown(e) {
    if (['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    this.keys[e.code] = true;
    if (e.code === 'KeyP') this.togglePause();
    if (e.code === 'Space' && this.ball.state === 'ready' && !this.charging) {
      this.charging = true;
      this.power = 0.25;
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
    if (e.code === 'Space' && this.charging) {
      this.charging = false;
      this.shoot();
    }
  }

  shoot() {
    if (this.ball.state !== 'ready') return;
    this.ball.state = 'flight';
    const spd = 22 + this.power * 20;
    const dx = this.aim.x - this.ball.pos.x;
    const dy = this.aim.y - this.ball.pos.y;
    const dz = -11 - this.ball.pos.z;
    const dir = new THREE.Vector3(dx, dy + 1.4, dz).normalize();
    this.ball.vel.copy(dir.multiplyScalar(spd));

    // Keeper predicts dive
    const diffFactor = Math.min(0.85, 0.35 + this.currentLevel * 0.02);
    if (Math.random() < diffFactor) {
      this.keeper.targetX = Math.max(-3.3, Math.min(3.3, this.aim.x * 0.85));
    } else {
      this.keeper.targetX = (Math.random() - 0.5) * 6.4;
    }
    if (this.sound?.click) this.sound.click();
  }

  resetBall() {
    this.ball.pos.set(0, 0.35, 11);
    this.ball.vel.set(0, 0, 0);
    this.ball.curve = 0;
    this.ball.state = 'ready';
    this.keeper.x = 0;
    this.keeper.targetX = 0;
    this.power = 0;
    this.hud?.banner('');
  }

  loadLevel(level) {
    this.currentLevel = Math.max(1, Math.min(30, level));
    this.attemptsLeft = 5;
    this.goalsScored = 0;
    this.goalsTarget = 3;

    const { scene, camera } = this.three;
    const vfxPoints = this.vfx?.points;
    for (let i = scene.children.length - 1; i >= 0; i--) {
      const ch = scene.children[i];
      if (!ch.isLight && ch !== vfxPoints && !(ch.geometry?.type === 'SphereGeometry' && ch.material?.side === THREE.BackSide)) {
        scene.remove(ch);
      }
    }

    // Lush PBR Pitch Turf
    const turf = createPBRTextureSet('turf', 12, 16);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 70),
      new THREE.MeshStandardMaterial({ map: turf.map, normalMap: turf.normalMap, roughness: 0.84 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    scene.add(pitch);

    // Crisp White Pitch Markings
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const goalLine = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.18), lineMat);
    goalLine.rotation.x = -Math.PI / 2;
    goalLine.position.set(0, 0.02, -11);
    const boxFront = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.18), lineMat);
    boxFront.rotation.x = -Math.PI / 2;
    boxFront.position.set(0, 0.02, 4);
    scene.add(goalLine, boxFront);

    // Stadium Grandstands & Floodlights
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const backStand = new THREE.Mesh(new THREE.BoxGeometry(56, 12, 8), standMat);
    backStand.position.set(0, 6, -24);
    scene.add(backStand);

    const lightGlowMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    for (const lx of [-18, 18]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 22, 8), standMat);
      tower.position.set(lx, 11, -20);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 0.8), lightGlowMat);
      bank.position.set(lx, 21.5, -19.5);
      scene.add(tower, bank);
    }

    // Metallic 3D Goal Frame + Net
    const postMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.18, clearcoat: 0.8 });
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 12), postMat);
    leftPost.position.set(-4.2, 1.6, -11);
    const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 12), postMat);
    rightPost.position.set(4.2, 1.6, -11);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 8.68, 12), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 3.2, -11);
    const netMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.45 });
    const netBack = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.2, 2.2), netMat);
    netBack.position.set(0, 1.6, -12.1);
    scene.add(leftPost, rightPost, crossbar, netBack);

    // Articulated Goalkeeper
    this.keeperMesh = createArticulatedCharacter({
      primaryColor: 0xfacc15,
      secondaryColor: 0x0f172a,
      accentColor: 0x38bdf8,
      weapon: 'none',
      hasCape: false,
      scale: 1.15
    });
    this.keeperMesh.position.set(0, 0, -10.3);
    scene.add(this.keeperMesh);

    // PBR Soccer Ball
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 20, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.25, clearcoat: 0.9 })
    );
    this.ballMesh.castShadow = true;
    scene.add(this.ballMesh);

    // Glowing Aim Target Ring
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.52, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    this.targetRing.position.set(0, 1.4, -10.9);
    scene.add(this.targetRing);

    this.resetBall();
    camera.position.set(0, 3.2, 18.5);
    camera.lookAt(0, 1.6, -10);
  }

  update(dt) {
    if (this.paused || !this.running) return;
    this.time += dt;

    if (this.charging) {
      this.power = Math.min(1, this.power + dt * 1.15);
    }

    let swerve = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) swerve -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) swerve += 1;

    if (this.ball.state === 'flight') {
      this.ball.vel.x += swerve * 9.5 * dt;
      this.ball.vel.y -= 11.5 * dt;
      this.ball.pos.addScaledVector(this.ball.vel, dt);
      if (this.ball.pos.y < 0.36) {
        this.ball.pos.y = 0.36;
        this.ball.vel.y *= -0.45;
      }
      this.ballMesh.rotation.x -= dt * 14;

      // Keeper dive
      this.keeper.x += (this.keeper.targetX - this.keeper.x) * Math.min(1, dt * 6.5);
      this.keeperMesh.position.x = this.keeper.x;
      this.keeperMesh.rotation.z = -(this.keeper.targetX - this.keeper.x) * 0.25;

      // Check keeper save
      if (Math.abs(this.ball.pos.z - (-10.3)) < 0.85 && Math.abs(this.ball.pos.x - this.keeper.x) < 1.05 && this.ball.pos.y < 2.5) {
        this.ball.state = 'result';
        this.ball.resultTimer = 1.25;
        this.attemptsLeft--;
        this.hud?.banner('SAVED BY KEEPER!', '#fb923c');
        this.vfx?.spawn(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, { count: 16, color: '#fb923c', speed: 7 });
      } else if (this.ball.pos.z <= -11.0) {
        this.ball.state = 'result';
        this.ball.resultTimer = 1.35;
        this.attemptsLeft--;
        if (Math.abs(this.ball.pos.x) < 4.05 && this.ball.pos.y < 3.05) {
          this.goalsScored++;
          this.score += 150;
          if (this.onScore) this.onScore(this.score);
          this.hud?.banner('GOAL!!', '#32c46a');
          this.vfx?.spawn(this.ball.pos.x, this.ball.pos.y, -11.2, { count: 36, color: '#facc15', speed: 10 });
        } else {
          this.hud?.banner('WIDE!', '#ef4444');
        }
      }
    } else if (this.ball.state === 'result') {
      this.ball.resultTimer -= dt;
      if (this.ball.resultTimer <= 0) {
        if (this.goalsScored >= this.goalsTarget) {
          this.loadLevel(this.currentLevel + 1);
          return;
        }
        if (this.attemptsLeft <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
        this.resetBall();
      }
    } else {
      animateCharacter(this.keeperMesh, { time: this.time, speed: 1.5, grounded: true });
    }

    this.ballMesh.position.copy(this.ball.pos);
    this.targetRing.position.set(this.aim.x, this.aim.y, -10.9);
    this.targetRing.visible = this.ball.state === 'ready';

    this.vfx?.update(dt);
    this.hud?.update([
      { label: `TOURNAMENT ${this.currentLevel}/30`, value: 'FOOTBALL STARS 3D', color: '#ffc94a' },
      { label: 'GOALS', value: `${this.goalsScored}/${this.goalsTarget}`, color: '#32c46a' },
      { label: 'SHOTS LEFT', value: `${this.attemptsLeft}`, color: '#38bdf8' },
      { label: 'POWER', value: `${Math.round(this.power * 100)}%`, color: '#ffb36d' }
    ]);
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.update(dt);
    if (this.three) this.three.renderer.render(this.three.scene, this.three.camera);
    this.animId = requestAnimationFrame((t) => this.loop(t));
  }

  cleanup() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.listenersAttached) {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('resize', this.handleResize);
      if (this.canvas) {
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        this.canvas.removeEventListener('mousedown', this.handleMouseDown);
        window.removeEventListener('mouseup', this.handleMouseUp);
      }
      this.listenersAttached = false;
    }
    this.hud?.cleanup();
    this.three?.cleanup();
    this.three = null;
  }

  destroy() {
    this.cleanup();
  }
}
