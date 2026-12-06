// Zombie Survival - AAA 3D Barricade Defense Shooter (30 Stages)
import * as THREE from 'three';
import {
  createThreeContext,
  createPBRTextureSet,
  createArticulatedCharacter,
  animateCharacter,
  buildCitySkyline,
  createThreeParticlePool,
  createHudOverlay
} from '../shared/v2/three-kit.js';

export class ZombieSurvival {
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
    this.barricadeHp = 100;
    this.maxBarricadeHp = 100;
    this.ammo = 12;
    this.maxAmmo = 12;
    this.reloading = false;
    this.reloadTimer = 0;
    this.flashlightOn = true;

    this.zombies = [];
    this.zombiesKilled = 0;
    this.waveTarget = 12;
    this.spawnTimer = 0;
    this.time = 0;
    this.ndc = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();

    this.three = null;
    this.hud = null;
    this.vfx = null;
    this.flashlight = null;
    this.crosshairMesh = null;

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  getControls() {
    return 'Mouse: Aim Crosshair | Left Click: Shoot | R: Reload | Space: Flashlight | P: Pause';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.three = createThreeContext(canvas, {
      quality: this.quality,
      bg: 0x090d16,
      skyColor: 0x1e293b,
      groundColor: 0x0f172a,
      fogColor: 0x111827,
      fogDensity: 0.028,
      fov: 56,
      sunIntensity: 0.85,
      bloomStrength: 0.35,
      bloomThreshold: 1.05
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
    window.addEventListener('resize', this.handleResize);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
    }
    this.listenersAttached = true;
  }

  handleResize() {
    this.three?.resize();
  }

  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  handleKeyDown(e) {
    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'KeyP') this.togglePause();
    if (e.code === 'KeyR') this.startReload();
    if (e.code === 'Space') {
      this.flashlightOn = !this.flashlightOn;
      if (this.flashlight) this.flashlight.intensity = this.flashlightOn ? 45 : 0;
    }
  }

  startReload() {
    if (this.reloading || this.ammo >= this.maxAmmo) return;
    this.reloading = true;
    this.reloadTimer = 1.05;
  }

  handleMouseDown() {
    if (!this.running || this.paused) return;
    if (this.reloading) return;
    if (this.ammo <= 0) {
      this.startReload();
      return;
    }
    this.ammo--;
    if (this.sound?.click) this.sound.click();

    this.raycaster.setFromCamera(this.ndc, this.three.camera);
    const dir = this.raycaster.ray.direction;
    this.vfx?.spawn(dir.x * 4, 2.2 + dir.y * 2, 10 + dir.z * 4, { count: 8, color: '#fbbf24', speed: 6 });

    let hit = false;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const targetPos = new THREE.Vector3(z.x, 1.35, z.z);
      const distToRay = this.raycaster.ray.distanceToPoint(targetPos);
      if (distToRay < 1.15) {
        hit = true;
        z.hp -= 50;
        this.vfx?.spawn(z.x, 1.4, z.z, { count: 20, color: '#ef4444', speed: 8 });
        if (z.hp <= 0) {
          this.three.scene.remove(z.mesh);
          this.zombies.splice(i, 1);
          this.zombiesKilled++;
          this.score += 100;
          if (this.onScore) this.onScore(this.score);
        }
        break;
      }
    }
    if (!hit) {
      const groundY = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(groundY, pt)) {
        this.vfx?.spawn(pt.x, 0.3, pt.z, { count: 10, color: '#f97316', speed: 5 });
      }
    }

    if (this.ammo === 0) this.startReload();
  }

  loadLevel(level) {
    this.currentLevel = Math.max(1, Math.min(30, level));
    this.zombiesKilled = 0;
    this.waveTarget = 10 + this.currentLevel * 3;
    this.barricadeHp = 100;
    this.ammo = this.maxAmmo;
    this.reloading = false;
    this.zombies = [];

    const { scene, camera } = this.three;
    const vfxPoints = this.vfx?.points;
    for (let i = scene.children.length - 1; i >= 0; i--) {
      const ch = scene.children[i];
      if (!ch.isLight && ch !== vfxPoints && !(ch.geometry?.type === 'SphereGeometry' && ch.material?.side === THREE.BackSide)) {
        scene.remove(ch);
      }
    }

    const asphalt = createPBRTextureSet('asphalt', 6, 18);
    const street = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 90),
      new THREE.MeshStandardMaterial({ map: asphalt.map, normalMap: asphalt.normalMap, roughnessMap: asphalt.roughnessMap, roughness: 0.55, metalness: 0.25 })
    );
    street.rotation.x = -Math.PI / 2;
    street.position.z = -18;
    street.receiveShadow = true;
    scene.add(street);

    buildCitySkyline(scene, { count: 30, minRadius: 26, maxRadius: 72, neon: true });

    // Foreground Steel & Sandbag Barricade + Burning Fire Barrels
    const barMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.45 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(24, 1.35, 1.1), barMat);
    bar.position.set(0, 0.68, 7.5);
    bar.castShadow = true;
    bar.receiveShadow = true;
    scene.add(bar);

    for (const bx of [-8.5, 8.5]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12), barMat);
      barrel.position.set(bx, 0.7, 6.2);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.9, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      flame.position.set(bx, 1.75, 6.2);
      const fireLight = new THREE.PointLight(0xf97316, 14, 18);
      fireLight.position.set(bx, 2.2, 6.2);
      scene.add(barrel, flame, fireLight);
    }

    // Tactical Flashlight Spotlight
    if (!this.flashlight) {
      this.flashlight = new THREE.SpotLight(0xe0f2fe, 45, 48, Math.PI / 6, 0.45, 1.2);
      scene.add(this.flashlight);
      scene.add(this.flashlight.target);
    }
    this.flashlight.position.set(0, 3.2, 11.5);
    this.flashlight.intensity = this.flashlightOn ? 45 : 0;

    // 3D Aim Reticle Ring
    this.crosshairMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.44, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    scene.add(this.crosshairMesh);

    camera.position.set(0, 4.2, 13.5);
    camera.lookAt(0, 1.2, -10);
    this.hud?.banner('');
  }

  spawnZombie() {
    const x = (Math.random() - 0.5) * 18;
    const z = -34 - Math.random() * 10;
    const isBrute = Math.random() > 0.78;
    const mesh = createArticulatedCharacter({
      primaryColor: isBrute ? 0x7f1d1d : 0x3f6212,
      secondaryColor: 0x1e293b,
      accentColor: isBrute ? 0xf97316 : 0xef4444,
      skinColor: 0x65a30d,
      weapon: 'none',
      hasCape: false,
      scale: isBrute ? 1.28 : 1.0
    });
    mesh.position.set(x, 0, z);
    this.three.scene.add(mesh);
    this.zombies.push({
      x, z,
      hp: isBrute ? 100 : 50,
      speed: (isBrute ? 2.6 : 4.1) + Math.min(3.5, this.currentLevel * 0.16),
      mesh
    });
  }

  update(dt) {
    if (!this.running || this.paused) return;
    this.time += dt;

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammo = this.maxAmmo;
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.zombies.length < 10 + this.currentLevel) {
      this.spawnZombie();
      this.spawnTimer = Math.max(0.45, 1.5 - this.currentLevel * 0.04);
    }

    // Update flashlight & 3D crosshair target
    this.raycaster.setFromCamera(this.ndc, this.three.camera);
    const aimTarget = this.raycaster.ray.origin.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(18));
    if (this.flashlight) {
      this.flashlight.target.position.copy(aimTarget);
      this.flashlight.target.updateMatrixWorld();
    }
    if (this.crosshairMesh) {
      const pt = this.raycaster.ray.origin.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(12));
      this.crosshairMesh.position.copy(pt);
      this.crosshairMesh.lookAt(this.three.camera.position);
    }

    // Move zombies
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      z.z += z.speed * dt;
      z.mesh.position.set(z.x, 0, z.z);
      animateCharacter(z.mesh, { time: this.time + z.x, speed: z.speed, grounded: true });
      if (z.z >= 6.8) {
        this.barricadeHp = Math.max(0, this.barricadeHp - 15);
        this.three.scene.remove(z.mesh);
        this.zombies.splice(i, 1);
        this.vfx?.spawn(z.x, 1.1, 7.2, { count: 16, color: '#ef4444', speed: 6 });
        if (this.barricadeHp <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }
    }

    if (this.zombiesKilled >= this.waveTarget) {
      this.loadLevel(this.currentLevel + 1);
      return;
    }

    this.vfx?.update(dt);
    this.hud?.update([
      { label: `WAVE ${this.currentLevel}/30`, value: 'ZOMBIE SURVIVAL 3D', color: '#ffc94a' },
      { label: 'BARRICADE', value: `${this.barricadeHp}%`, color: this.barricadeHp > 40 ? '#32c46a' : '#ef4444' },
      { label: 'KILLS', value: `${this.zombiesKilled}/${this.waveTarget}`, color: '#38bdf8' },
      { label: 'AMMO', value: this.reloading ? 'RELOADING...' : `${this.ammo}/${this.maxAmmo}`, color: '#ffb36d' }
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
      window.removeEventListener('resize', this.handleResize);
      if (this.canvas) {
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        this.canvas.removeEventListener('mousedown', this.handleMouseDown);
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
