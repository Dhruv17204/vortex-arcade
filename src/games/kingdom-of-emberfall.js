// 051 — Kingdom of Emberfall: AAA 3D Fantasy Action-Adventure (30 Stages, 5 Realms)
import * as THREE from 'three';
import {
  createThreeContext,
  createPBRTextureSet,
  createArticulatedCharacter,
  animateCharacter,
  buildForestProps,
  buildFloatingClouds,
  createThreeParticlePool,
  createHudOverlay
} from '../shared/v2/three-kit.js';

const REALMS = [
  { name: 'Emberwood Ruins', sky: 0x1e293b, fog: 0x1e293b, ground: 'turf', accent: 0xf97316 },
  { name: 'Obsidian Citadel', sky: 0x1a1025, fog: 0x1a1025, ground: 'stone', accent: 0xec4899 },
  { name: 'Frostspire Keep', sky: 0x0f2942, fog: 0x163859, ground: 'stone', accent: 0x38bdf8 },
  { name: 'Sunken Sanctum', sky: 0x062c2b, fog: 0x093a38, ground: 'turf', accent: 0x10b981 },
  { name: 'Ashen Throne', sky: 0x2a0f0f, fog: 0x2a0f0f, ground: 'stone', accent: 0xfacc15 }
];

export class KingdomOfEmberfall {
  constructor() {
    this.canvas = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;

    this.running = false;
    this.paused = false;
    this.quality = 'ULTRA';
    this.animId = null;
    this.listenersAttached = false;

    this.currentLevel = 1;
    this.score = 0;
    this.keys = {};
    this.time = 0;

    this.player = {
      x: -14, z: 0, vx: 0, vz: 0,
      hp: 100, maxHp: 100,
      facing: Math.PI / 2,
      attackTimer: 0, attackCooldown: 0,
      dashTimer: 0, dashCooldown: 0,
      invuln: 0
    };

    this.enemies = [];
    this.relics = [];
    this.pillars = [];
    this.relicsCollected = 0;
    this.relicsTarget = 3;
    this.portalOpen = false;
    this.portalPos = new THREE.Vector3(16, 0, 0);

    this.three = null;
    this.hud = null;
    this.vfx = null;
    this.heroMesh = null;
    this.slashArc = null;
    this.portalGroup = null;
    this.heroLight = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  getControls() {
    return 'WASD / Arrows: Move | Space / Click: Sword Slash | Shift: Ember Dash | P: Pause | R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;

    this.three = createThreeContext(canvas, {
      quality: this.quality,
      bg: 0x162032,
      fogColor: 0x162032,
      fogDensity: 0.016,
      fov: 52,
      sunIntensity: 1.9,
      bloomStrength: 0.32,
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
    if (this.three) this.three.setQuality(q);
  }

  togglePause() {
    this.paused = !this.paused;
    if (this.hud) this.hud.banner(this.paused ? 'PAUSED' : '');
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    if (this.canvas) this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = true;
  }

  handleResize() {
    if (this.three) this.three.resize();
  }

  handleKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    this.keys[e.code] = true;
    if (e.code === 'KeyP') this.togglePause();
    if (e.code === 'KeyR') this.loadLevel(this.currentLevel);
    if (e.code === 'Space') this.triggerAttack();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.triggerDash();
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  handleMouseDown() {
    this.triggerAttack();
  }

  triggerAttack() {
    if (this.paused || !this.running || this.player.attackCooldown > 0) return;
    this.player.attackTimer = 0.24;
    this.player.attackCooldown = 0.34;
    if (this.sound?.click) this.sound.click();

    const fx = this.player.x + Math.sin(this.player.facing) * 2.2;
    const fz = this.player.z + Math.cos(this.player.facing) * 2.2;
    this.vfx?.spawn(fx, 1.2, fz, { count: 14, color: '#fb923c', speed: 7 });

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - this.player.x;
      const dz = en.z - this.player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.6) {
        en.hp -= 35;
        en.vx = (dx / Math.max(0.1, dist)) * 10;
        en.vz = (dz / Math.max(0.1, dist)) * 10;
        this.vfx?.spawn(en.x, 1.4, en.z, { count: 18, color: '#facc15', speed: 8 });
        if (en.hp <= 0) {
          this.three.scene.remove(en.mesh);
          this.enemies.splice(i, 1);
          this.score += 50;
          if (this.onScore) this.onScore(this.score);
        }
      }
    }
  }

  triggerDash() {
    if (this.paused || !this.running || this.player.dashCooldown > 0) return;
    this.player.dashTimer = 0.18;
    this.player.dashCooldown = 1.05;
    this.player.invuln = 0.22;
    this.vfx?.spawn(this.player.x, 0.8, this.player.z, { count: 20, color: '#f97316', speed: 9 });
  }

  loadLevel(level) {
    this.currentLevel = Math.max(1, Math.min(30, level));
    const realm = REALMS[(this.currentLevel - 1) % REALMS.length];
    const { scene } = this.three;

    // Preserve particle points while rebuilding stage objects
    const vfxPoints = this.vfx?.points;
    for (let i = scene.children.length - 1; i >= 0; i--) {
      const ch = scene.children[i];
      if (!ch.isLight && ch !== vfxPoints && !(ch.geometry?.type === 'SphereGeometry' && ch.material?.side === THREE.BackSide)) {
        scene.remove(ch);
      }
    }

    scene.background = new THREE.Color(realm.sky);
    scene.fog = new THREE.FogExp2(realm.fog, 0.015);

    // PBR Courtyard Floor
    const pbr = createPBRTextureSet(realm.ground, 10, 6);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 30),
      new THREE.MeshStandardMaterial({ map: pbr.map, normalMap: pbr.normalMap, roughnessMap: pbr.roughnessMap, roughness: 0.82 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Outer Meadow & Forest Backdrop
    const outerPbr = createPBRTextureSet('turf', 24, 24);
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ map: outerPbr.map, normalMap: outerPbr.normalMap, roughness: 0.92 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.08;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    buildForestProps(scene, { count: 32, minRadius: 27, maxRadius: 68 });
    buildFloatingClouds(scene, { count: 10, radius: 75, yMin: 22, yMax: 34 });

    // Stone Arena Border & Ruined Ember Braziers
    this.pillars = [];
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.15 });
    const brazierMat = new THREE.MeshStandardMaterial({ color: realm.accent, emissive: realm.accent, emissiveIntensity: 2.2 });
    const pillarCoords = [[-7, -5], [0, 6], [6, -6], [-3, 1], [8, 5]];
    pillarCoords.forEach(([px, pz], idx) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 2.1), wallMat);
      base.position.y = 1.6;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);
      if (idx % 2 === 0) {
        const bowl = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.7, 8), brazierMat);
        bowl.position.y = 3.55;
        g.add(bowl);
      }
      g.position.set(px, 0, pz);
      scene.add(g);
      this.pillars.push({ x: px, z: pz, r: 1.35 });
    });

    // Player Hero Knight
    this.player.x = -16;
    this.player.z = 0;
    this.player.hp = 100;
    this.player.facing = Math.PI / 2;
    this.heroMesh = createArticulatedCharacter({
      primaryColor: 0x2563eb,
      secondaryColor: 0x1e293b,
      accentColor: realm.accent,
      weapon: 'sword',
      hasCape: true,
      scale: 1.05
    });
    this.heroMesh.position.set(this.player.x, 0, this.player.z);
    scene.add(this.heroMesh);

    this.heroLight = new THREE.PointLight(realm.accent, 2.2, 12);
    this.heroLight.position.set(0, 2.2, 0);
    this.heroMesh.add(this.heroLight);

    // Glowing Sword Slash Arc
    this.slashArc = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.12, 8, 20, Math.PI * 0.75),
      new THREE.MeshBasicMaterial({ color: realm.accent, transparent: true, opacity: 0 })
    );
    this.slashArc.rotation.x = Math.PI / 2;
    this.slashArc.position.y = 1.2;
    this.heroMesh.add(this.slashArc);

    // Relics
    this.relics = [];
    this.relicsCollected = 0;
    this.relicsTarget = 3 + Math.floor(this.currentLevel / 8);
    const relicGeo = new THREE.OctahedronGeometry(0.65, 0);
    const relicMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      metalness: 0.4,
      roughness: 0.1,
      clearcoat: 1
    });
    for (let i = 0; i < this.relicsTarget; i++) {
      const rx = -8 + i * 7 + (Math.sin(i * 2.1) * 2);
      const rz = ((i % 2 === 0) ? 1 : -1) * (5 + (i % 3) * 2.5);
      const m = new THREE.Mesh(relicGeo, relicMat);
      m.position.set(rx, 1.35, rz);
      m.castShadow = true;
      scene.add(m);
      this.relics.push({ x: rx, z: rz, mesh: m, collected: false });
    }

    // Runic Portal
    this.portalOpen = false;
    this.portalGroup = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.22, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.6 })
    );
    ring.position.y = 2.2;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    disc.position.y = 2.2;
    this.portalGroup.add(ring, disc);
    this.portalGroup.position.copy(this.portalPos);
    this.portalGroup.rotation.y = Math.PI / 2;
    this.portalGroup.visible = false;
    scene.add(this.portalGroup);

    // Articulated Enemies
    this.enemies = [];
    const enemyCount = 4 + Math.min(10, this.currentLevel);
    for (let i = 0; i < enemyCount; i++) {
      const ex = -4 + (i % 4) * 5.5;
      const ez = -9 + Math.floor(i / 4) * 6;
      const isCaster = i % 3 === 2;
      const mesh = createArticulatedCharacter({
        primaryColor: isCaster ? 0x7c3aed : 0x16a34a,
        secondaryColor: 0x1e293b,
        accentColor: isCaster ? 0xe879f9 : 0xef4444,
        weapon: isCaster ? 'staff' : 'sword',
        hasCape: isCaster,
        scale: isCaster ? 0.95 : 1.05
      });
      mesh.position.set(ex, 0, ez);
      scene.add(mesh);
      this.enemies.push({
        x: ex, z: ez, vx: 0, vz: 0,
        hp: 50 + this.currentLevel * 5,
        speed: 3.1 + Math.min(2.5, this.currentLevel * 0.12),
        mesh
      });
    }

    this.hud?.banner('');
  }

  update(dt) {
    if (this.paused || !this.running) return;
    this.time += dt;
    const p = this.player;
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invuln = Math.max(0, p.invuln - dt);

    let mx = 0;
    let mz = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) mz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) mz += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;

    const len = Math.hypot(mx, mz);
    const spd = p.dashTimer > 0 ? 22 : 9.5;
    if (len > 0) {
      mx /= len;
      mz /= len;
      p.vx = mx * spd;
      p.vz = mz * spd;
      p.facing = Math.atan2(mx, mz);
    } else {
      p.vx *= 0.82;
      p.vz *= 0.82;
    }

    p.x = Math.max(-21, Math.min(21, p.x + p.vx * dt));
    p.z = Math.max(-13, Math.min(13, p.z + p.vz * dt));

    for (const pil of this.pillars) {
      const dx = p.x - pil.x;
      const dz = p.z - pil.z;
      const d = Math.hypot(dx, dz);
      if (d < pil.r + 0.6 && d > 0.01) {
        p.x = pil.x + (dx / d) * (pil.r + 0.6);
        p.z = pil.z + (dz / d) * (pil.r + 0.6);
      }
    }

    if (this.heroMesh) {
      this.heroMesh.position.set(p.x, 0, p.z);
      this.heroMesh.rotation.y = p.facing;
      animateCharacter(this.heroMesh, {
        time: this.time,
        speed: Math.hypot(p.vx, p.vz),
        grounded: true,
        attacking: p.attackTimer > 0 ? p.attackTimer / 0.24 : 0,
        dash: p.dashTimer > 0
      });
    }
    if (this.slashArc) {
      this.slashArc.material.opacity = p.attackTimer > 0 ? 0.85 : 0;
      this.slashArc.rotation.z = (1 - p.attackTimer / 0.24) * 2.2;
    }

    // Relics
    for (const r of this.relics) {
      if (r.collected) continue;
      r.mesh.rotation.y += dt * 2.4;
      r.mesh.position.y = 1.35 + Math.sin(this.time * 3 + r.x) * 0.22;
      if (Math.hypot(p.x - r.x, p.z - r.z) < 1.6) {
        r.collected = true;
        r.mesh.visible = false;
        this.relicsCollected++;
        this.score += 100;
        if (this.onScore) this.onScore(this.score);
        this.vfx?.spawn(r.x, 1.4, r.z, { count: 24, color: '#facc15', speed: 8 });
        if (this.relicsCollected >= this.relicsTarget) {
          this.portalOpen = true;
          this.portalGroup.visible = true;
        }
      }
    }

    // Portal win
    if (this.portalOpen) {
      this.portalGroup.children[0].rotation.z += dt * 2.2;
      if (Math.hypot(p.x - this.portalPos.x, p.z - this.portalPos.z) < 2.2) {
        this.score += 250;
        if (this.onScore) this.onScore(this.score);
        if (this.onStageComplete) {
          this.onStageComplete({ stage: this.currentLevel, score: this.score });
        } else {
          this.loadLevel(this.currentLevel + 1);
        }
        return;
      }
    }

    // Enemies AI
    for (const en of this.enemies) {
      const dx = p.x - en.x;
      const dz = p.z - en.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < 22) {
        en.x += (dx / dist) * en.speed * dt + en.vx * dt;
        en.z += (dz / dist) * en.speed * dt + en.vz * dt;
      }
      en.vx *= 0.86;
      en.vz *= 0.86;
      en.mesh.position.set(en.x, 0, en.z);
      en.mesh.rotation.y = Math.atan2(dx, dz);
      animateCharacter(en.mesh, { time: this.time + en.x, speed: en.speed, grounded: true });

      if (dist < 1.35 && p.invuln <= 0) {
        p.hp = Math.max(0, p.hp - 18);
        p.invuln = 0.75;
        this.vfx?.spawn(p.x, 1.2, p.z, { count: 16, color: '#ef4444', speed: 7 });
        if (p.hp <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }
    }

    // Smooth Isometric-Action 3D Chase Camera
    const cam = this.three.camera;
    const targetCamX = p.x * 0.75;
    const targetCamZ = p.z * 0.65 + 16.5;
    cam.position.x += (targetCamX - cam.position.x) * Math.min(1, dt * 6);
    cam.position.y += (14.5 - cam.position.y) * Math.min(1, dt * 6);
    cam.position.z += (targetCamZ - cam.position.z) * Math.min(1, dt * 6);
    cam.lookAt(p.x * 0.85, 0.8, p.z * 0.85);

    this.vfx?.update(dt);
    const realm = REALMS[(this.currentLevel - 1) % REALMS.length];
    this.hud?.update([
      { label: `STAGE ${this.currentLevel}/30`, value: realm.name, color: '#ffc94a' },
      { label: 'HP', value: `${p.hp}%`, color: p.hp > 40 ? '#32c46a' : '#ef4444' },
      { label: 'RELICS', value: `${this.relicsCollected}/${this.relicsTarget}`, color: '#facc15' },
      { label: 'FOES', value: `${this.enemies.length}`, color: '#ff795c' }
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
      if (this.canvas) this.canvas.removeEventListener('mousedown', this.handleMouseDown);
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
