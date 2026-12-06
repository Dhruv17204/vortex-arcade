// Sky Jump - AAA 3D Vertical Sky-Island Platformer (30 Stages)
import * as THREE from 'three';
import {
  createThreeContext,
  createPBRTextureSet,
  createArticulatedCharacter,
  animateCharacter,
  buildFloatingClouds,
  createThreeParticlePool,
  createHudOverlay
} from '../shared/v2/three-kit.js';

export class SkyJump {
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
    this.maxHeight = 0;
    this.targetHeight = 120;
    this.time = 0;

    this.player = { x: 0, y: 2.5, z: 0, vx: 0, vy: 12 };
    this.platforms = [];
    this.coins = [];
    this.keys = {};

    this.three = null;
    this.hud = null;
    this.vfx = null;
    this.heroMesh = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  getControls() {
    return 'A / Left: Move Left | D / Right: Move Right | Auto-Bounce on Floating Islands | P: Pause | R: Restart';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.three = createThreeContext(canvas, {
      quality: this.quality,
      bg: 0x0ea5e9,
      skyColor: 0xbae6fd,
      groundColor: 0x0284c7,
      fogColor: 0x7dd3fc,
      fogDensity: 0.011,
      fov: 54,
      sunIntensity: 2.0,
      bloomStrength: 0.25,
      bloomThreshold: 1.08
    });
    this.hud = createHudOverlay(canvas);
    this.vfx = createThreeParticlePool(this.three.scene, 200);

    this.attachListeners();
    this.loadLevel(1);
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  start() {}

  setQuality(q) {
    this.quality = q;
    if (this.three) this.three.setQuality(q);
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
    this.listenersAttached = true;
  }

  handleResize() {
    this.three?.resize();
  }

  handleKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    this.keys[e.code] = true;
    if (e.code === 'KeyP') this.togglePause();
    if (e.code === 'KeyR') this.loadLevel(this.currentLevel);
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  loadLevel(level) {
    this.currentLevel = Math.max(1, Math.min(30, level));
    this.targetHeight = 90 + this.currentLevel * 35;
    this.maxHeight = 0;
    this.player = { x: 0, y: 2.5, z: 0, vx: 0, vy: 13 };

    const { scene, camera } = this.three;
    const vfxPoints = this.vfx?.points;
    for (let i = scene.children.length - 1; i >= 0; i--) {
      const ch = scene.children[i];
      if (!ch.isLight && ch !== vfxPoints && !(ch.geometry?.type === 'SphereGeometry' && ch.material?.side === THREE.BackSide)) {
        scene.remove(ch);
      }
    }

    buildFloatingClouds(scene, { count: 16, radius: 65, yMin: 4, yMax: 60 });

    // Hero character
    this.heroMesh = createArticulatedCharacter({
      primaryColor: 0xf97316,
      secondaryColor: 0x1e293b,
      accentColor: 0x38bdf8,
      weapon: 'none',
      hasCape: true,
      scale: 0.9
    });
    this.heroMesh.position.set(0, 2.5, 0);
    scene.add(this.heroMesh);

    const turfPbr = createPBRTextureSet('turf', 2, 1);
    const stonePbr = createPBRTextureSet('stone', 2, 1);
    this.platTopMat = new THREE.MeshStandardMaterial({ map: turfPbr.map, normalMap: turfPbr.normalMap, roughness: 0.78 });
    this.platRockMat = new THREE.MeshStandardMaterial({ map: stonePbr.map, normalMap: stonePbr.normalMap, roughness: 0.85 });
    this.springMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.2 });
    this.coinMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.4, metalness: 0.85, roughness: 0.15, clearcoat: 1 });

    this.platforms = [];
    this.coins = [];

    // Starter island
    this.spawnPlatform(0, 0, 5.2, false, false);
    for (let i = 1; i <= 26; i++) {
      const py = i * 3.1;
      const px = (Math.sin(i * 1.9 + this.currentLevel) * 6.2);
      const moving = i > 5 && i % 4 === 0;
      const spring = i % 5 === 0;
      this.spawnPlatform(px, py, 3.0 - Math.min(0.9, this.currentLevel * 0.03), moving, spring);
    }

    camera.position.set(0, 7, 17);
    camera.lookAt(0, 4, 0);
    this.hud?.banner('');
  }

  spawnPlatform(x, y, width, moving, spring) {
    const group = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.45, 2.4), this.platTopMat);
    top.receiveShadow = true;
    top.castShadow = true;
    const base = new THREE.Mesh(new THREE.ConeGeometry(width * 0.48, 1.35, 6), this.platRockMat);
    base.rotation.x = Math.PI;
    base.position.y = -0.85;
    group.add(top, base);

    if (spring) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.24, 14), this.springMat);
      pad.position.y = 0.3;
      group.add(pad);
    }
    group.position.set(x, y, 0);
    this.three.scene.add(group);
    this.platforms.push({
      x, y, width, moving, spring,
      dir: Math.random() > 0.5 ? 1 : -1,
      mesh: group
    });

    if (y > 2 && Math.random() > 0.45) {
      const coin = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), this.coinMat);
      coin.position.set(x, y + 1.3, 0);
      this.three.scene.add(coin);
      this.coins.push({ x, y: y + 1.3, mesh: coin, collected: false });
    }
  }

  update(dt) {
    if (this.paused || !this.running) return;
    this.time += dt;
    const p = this.player;

    let move = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) move -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) move += 1;
    p.vx += (move * 11.5 - p.vx) * Math.min(1, dt * 10);
    p.x += p.vx * dt;
    if (p.x < -9.5) p.x = 9.5;
    if (p.x > 9.5) p.x = -9.5;

    const prevY = p.y;
    p.vy -= 23.5 * dt;
    p.y += p.vy * dt;

    // Platform bounce when falling
    if (p.vy < 0) {
      for (const pl of this.platforms) {
        if (pl.moving) {
          pl.x += pl.dir * (2.6 + this.currentLevel * 0.12) * dt;
          if (pl.x > 7 || pl.x < -7) pl.dir *= -1;
          pl.mesh.position.x = pl.x;
        }
        const halfW = pl.width * 0.5 + 0.45;
        if (Math.abs(p.x - pl.x) <= halfW && prevY >= pl.y + 0.1 && p.y <= pl.y + 0.3) {
          p.y = pl.y + 0.3;
          p.vy = pl.spring ? 22.5 : 14.5;
          this.vfx?.spawn(p.x, pl.y + 0.4, 0, {
            count: pl.spring ? 22 : 10,
            color: pl.spring ? '#f43f5e' : '#38bdf8',
            speed: pl.spring ? 8 : 5
          });
          if (this.sound?.click) this.sound.click();
          break;
        }
      }
    } else {
      for (const pl of this.platforms) {
        if (pl.moving) {
          pl.x += pl.dir * (2.6 + this.currentLevel * 0.12) * dt;
          if (pl.x > 7 || pl.x < -7) pl.dir *= -1;
          pl.mesh.position.x = pl.x;
        }
      }
    }

    // Recycle platforms below camera
    let highestY = 0;
    for (const pl of this.platforms) if (pl.y > highestY) highestY = pl.y;
    for (const pl of this.platforms) {
      if (pl.y < this.maxHeight - 14) {
        pl.y = highestY + 3.1;
        highestY = pl.y;
        pl.x = (Math.random() - 0.5) * 12;
        pl.mesh.position.set(pl.x, pl.y, 0);
      }
    }

    // Coins
    for (const c of this.coins) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 3;
      if (Math.hypot(p.x - c.x, p.y + 0.8 - c.y) < 1.2) {
        c.collected = true;
        c.mesh.visible = false;
        this.score += 50;
        if (this.onScore) this.onScore(this.score);
        this.vfx?.spawn(c.x, c.y, 0, { count: 16, color: '#facc15', speed: 7 });
      }
    }

    if (p.y > this.maxHeight) {
      const gained = Math.floor((p.y - this.maxHeight) * 10);
      this.maxHeight = p.y;
      if (gained > 0) {
        this.score += gained;
        if (this.onScore) this.onScore(this.score);
      }
    }

    if (this.maxHeight >= this.targetHeight) {
      this.loadLevel(this.currentLevel + 1);
      return;
    }

    if (p.y < this.maxHeight - 14) {
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
      return;
    }

    if (this.heroMesh) {
      this.heroMesh.position.set(p.x, p.y, 0);
      this.heroMesh.rotation.y = move !== 0 ? (move > 0 ? 0.5 : -0.5) : 0;
      animateCharacter(this.heroMesh, { time: this.time, speed: Math.abs(p.vx), grounded: false });
    }

    const cam = this.three.camera;
    const targetY = Math.max(4, this.maxHeight + 3.5);
    cam.position.y += (targetY + 3 - cam.position.y) * Math.min(1, dt * 6);
    cam.position.x += (p.x * 0.25 - cam.position.x) * Math.min(1, dt * 4);
    cam.lookAt(p.x * 0.2, targetY, 0);

    this.vfx?.update(dt);
    this.hud?.update([
      { label: `STAGE ${this.currentLevel}/30`, value: 'SKY JUMP 3D', color: '#ffc94a' },
      { label: 'HEIGHT', value: `${Math.floor(this.maxHeight * 3)}M / ${Math.floor(this.targetHeight * 3)}M`, color: '#38bdf8' },
      { label: 'SCORE', value: `${this.score}`, color: '#ffb36d' }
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
