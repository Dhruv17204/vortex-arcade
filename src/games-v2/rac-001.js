import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createVehicleMesh, createPBRTextureSet, buildCitySkyline, buildFloatingClouds } from '../shared/v2/three-kit.js';

export class VelocityCityOfDreams extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Brake • A/D: Steer • Shift: Nitro • T: Tune Spec (Grip/TopSpeed) • P: Pause';
  }

  getSceneOptions() {
    return {
      bg: 0x0c162b,
      fogColor: 0x10203a,
      fogDensity: 0.006,
      skyColor: 0x60a5fa,
      groundColor: 0x1e293b,
      sunColor: 0xffd29d
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.roadWidth = 18;
    this.trackLength = 2400 + this.level * 250;
    this.z = 0;
    this.x = 0;
    this.speed = 0;
    this.nitro = 100;
    this.tuneMode = 'BALANCED';
    this.monsoon = false;
    this.monsoonTimer = 14;
    this.tokensCollected = 0;
    this.timeLeft = 85;
    this.zone = 'Marine Promenade';

    // Ocean + ground
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(400, this.trackLength + 600),
      new THREE.MeshStandardMaterial({ color: 0x0b3b5b, roughness: 0.25, metalness: 0.6 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(-130, -0.3, -this.trackLength / 2);
    scene.add(sea);

    const roadTex = createRoadTexture({ asphalt: '#141b29', edge: '#f59e0b', dash: '#f8fafc', lanes: 4, repeatY: 140 });
    const asphaltPbr = createPBRTextureSet('asphalt', 4, 160);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(this.roadWidth, this.trackLength + 300),
      new THREE.MeshStandardMaterial({
        map: roadTex,
        normalMap: asphaltPbr.normalMap,
        roughnessMap: asphaltPbr.roughnessMap,
        roughness: 0.36,
        metalness: 0.28
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.trackLength / 2);
    road.receiveShadow = true;
    scene.add(road);

    // Coastal Promenade Curb & Neon Light Poles
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    for (let z = -30; z > -this.trackLength; z -= 65) {
      for (const sx of [-10.2, 10.2]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 6), poleMat);
        pole.position.set(sx, 3.1, z);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.35), lampMat);
        lamp.position.set(sx * 0.9, 6.2, z);
        scene.add(pole, lamp);
      }
    }
    buildCitySkyline(scene, { count: 32, minRadius: 48, maxRadius: 130, neon: true, corridorHalfWidth: 18 });
    buildFloatingClouds(scene, { count: 12, radius: 120, yMin: 26, yMax: 44 });

    // Bandra Cable Bridge Pylons + BKC Skyscrapers
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.4 });
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let z = -350; z > -this.trackLength; z -= 140) {
      if (z < -400 && z > -1300) {
        for (const side of [-10.5, 10.5]) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 28, 1.4), pylonMat);
          tower.position.set(side, 14, z);
          scene.add(tower);
          const cable = new THREE.Mesh(new THREE.BoxGeometry(0.12, 26, 0.12), cableMat);
          cable.position.set(side * 0.85, 13, z + 18);
          cable.rotation.x = 0.55;
          scene.add(cable);
        }
      } else {
        const h = 18 + ((Math.abs(z) * 13) % 34);
        const col = z < -1300 ? 0x1e3a8a : 0x334155;
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(12, h, 14),
          new THREE.MeshStandardMaterial({ color: col, emissive: 0x0f172a, roughness: 0.35 })
        );
        bldg.position.set(18 + ((Math.abs(z) % 5) * 2), h / 2, z);
        scene.add(bldg);
      }
    }

    // Player & Pink-Slip Rival
    this.player = createVehicleMesh({ bodyColor: 0x06b6d4, accentColor: 0xf43f5e, style: 'hypercar' });
    scene.add(this.player);

    this.rival = createVehicleMesh({ bodyColor: 0xf97316, accentColor: 0xfacc15, style: 'hypercar' });
    this.rivalZ = -28;
    this.rivalX = 3.2;
    this.rival.position.set(this.rivalX, 0, this.rivalZ);
    scene.add(this.rival);

    // Traffic & Nitro Tokens
    this.traffic = [];
    const trafficCols = [0x94a3b8, 0xfef08a, 0x38bdf8, 0xec4899];
    for (let i = 0; i < 24; i++) {
      const m = createVehicleMesh({
        bodyColor: trafficCols[i % trafficCols.length],
        accentColor: 0xffffff,
        style: 'hypercar'
      });
      const laneX = [-6, -2, 2, 6][i % 4];
      const tz = -90 - i * 95;
      m.position.set(laneX, 0, tz);
      scene.add(m);
      this.traffic.push({ mesh: m, x: laneX, z: tz, speed: 18 + (i % 4) * 4 });
    }

    this.tokens = [];
    const tokGeo = new THREE.OctahedronGeometry(0.95, 0);
    const tokMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
    for (let i = 0; i < 16; i++) {
      const t = new THREE.Mesh(tokGeo, tokMat);
      t.position.set([-5.5, 0, 5.5][i % 3], 1.2, -130 - i * 140);
      scene.add(t);
      this.tokens.push({ mesh: t, active: true });
    }

    // Rain particles
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 40;
      rainPos[i * 3 + 1] = Math.random() * 20;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.16, transparent: true, opacity: 0.7 }));
    this.rain.visible = false;
    scene.add(this.rain);

    camera.position.set(0, 4.8, 10);
  }

  update(dt) {
    if (this.input.consumePress('KeyT')) {
      const modes = ['BALANCED', 'GRIP', 'TOP SPEED'];
      this.tuneMode = modes[(modes.indexOf(this.tuneMode) + 1) % modes.length];
      if (this.sound?.click) this.sound.click();
    }

    this.monsoonTimer -= dt;
    if (this.monsoonTimer <= 0) {
      this.monsoon = !this.monsoon;
      this.monsoonTimer = 14;
      this.rain.visible = this.monsoon;
      this.ctx3d.scene.fog.density = this.monsoon ? 0.015 : 0.006;
    }

    const maxSpd = this.tuneMode === 'TOP SPEED' ? 88 : (this.tuneMode === 'GRIP' ? 74 : 81);
    const grip = (this.tuneMode === 'GRIP' ? 24 : 18) * (this.monsoon ? 0.78 : 1);

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const boost = this.input.anyDown(['ShiftLeft', 'ShiftRight', 'Space']) && this.nitro > 4;

    if (boost) {
      this.speed = Math.min(maxSpd * 1.28, this.speed + 55 * dt);
      this.nitro = Math.max(0, this.nitro - 28 * dt);
      this.fx3d?.spawn(this.x, 0.45, this.z + 2.2, { count: 4, color: '#38bdf8', speed: 8, gravity: 2 });
    } else if (throttle) {
      this.speed = Math.min(maxSpd, this.speed + 36 * dt);
      this.nitro = Math.min(100, this.nitro + 4 * dt);
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 65 * dt);
    } else {
      this.speed = Math.max(0, this.speed - 14 * dt);
      this.nitro = Math.min(100, this.nitro + 6 * dt);
    }

    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.x = Math.max(-7.6, Math.min(7.6, this.x + steer * grip * (0.3 + 0.7 * (this.speed / maxSpd)) * dt));
    this.z -= this.speed * dt;

    this.player.position.set(this.x, 0, this.z);
    this.player.rotation.z = -steer * 0.07;

    // Rival AI
    const rivalTargetSpeed = 62 + this.level * 1.4 + (this.rivalZ > this.z ? 8 : -2);
    this.rivalZ -= rivalTargetSpeed * dt;
    this.rival.position.set(this.rivalX, 0, this.rivalZ);

    // Traffic
    for (const tr of this.traffic) {
      tr.z -= tr.speed * dt;
      if (tr.z > this.z + 25) tr.z -= 2100;
      tr.mesh.position.z = tr.z;
      if (Math.abs(tr.z - this.z) < 3.6 && Math.abs(tr.x - this.x) < 1.8) {
        this.speed *= 0.45;
        tr.z -= 120;
        this.fx3d?.spawn(this.x, 0.8, this.z - 1.5, { count: 16, color: '#f97316', speed: 12 });
        if (this.sound?.hit) this.sound.hit();
      }
    }

    // Collectibles
    for (const tok of this.tokens) {
      if (!tok.active) continue;
      tok.mesh.rotation.y += 2.5 * dt;
      if (Math.abs(tok.mesh.position.z - this.z) < 3.2 && Math.abs(tok.mesh.position.x - this.x) < 2.2) {
        tok.active = false;
        tok.mesh.visible = false;
        this.tokensCollected++;
        this.nitro = Math.min(100, this.nitro + 30);
        this.fx3d?.spawn(this.x, 1.1, this.z, { count: 14, color: '#facc15', speed: 10 });
        if (this.sound?.score) this.sound.score();
      }
    }

    // Zone indicator
    const dist = Math.abs(this.z);
    if (dist < 450) this.zone = 'Marine Promenade';
    else if (dist < 1300) this.zone = 'Bandra Cable Bridge';
    else this.zone = 'BKC Skyscraper Loop';

    if (this.rain.visible) {
      this.rain.position.set(this.x, 0, this.z - 12);
    }

    this.ctx3d.camera.position.set(this.x * 0.65, 4.6, this.z + 9.8);
    this.ctx3d.camera.lookAt(this.x * 0.85, 1.4, this.z - 22);

    this.timeLeft -= dt;
    this.reportScore(dist * 0.5 + this.tokensCollected * 120 + (this.z < this.rivalZ ? 250 : 0));

    if (dist >= this.trackLength) {
      const stars = this.z <= this.rivalZ ? 3 : 2;
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    const pct = Math.min(100, Math.round((Math.abs(this.z) / this.trackLength) * 100));
    const pos = this.z <= this.rivalZ ? '1st / 2 (PINK SLIP LEAD)' : '2nd / 2';
    this.hud.update({
      topLeft: `<div style="font-size:11px;color:#38bdf8;">${this.zone.toUpperCase()}</div><div style="font-size:18px;font-weight:800;">${Math.round(this.speed * 3.2)} KM/H</div><div style="font-size:11px;color:#94a3b8;">Spec: ${this.tuneMode} • ${this.monsoon ? 'MONSOON' : 'CLEAR'}</div>`,
      topCenter: `${pos} • ${pct}%`,
      topRight: `<div style="font-size:11px;color:#facc15;">TIME LEFT</div><div style="font-size:18px;font-weight:800;">${Math.max(0, this.timeLeft).toFixed(1)}s</div><div style="font-size:11px;">Tokens: ${this.tokensCollected}</div>`,
      bottomLeft: `T: Tune Spec • Shift/Space: Nitro`,
      bottomRight: `<div style="font-size:11px;color:#38bdf8;">NITRO</div><div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:4px;"><div style="width:${Math.round(this.nitro)}%;height:100%;background:linear-gradient(90deg,#06b6d4,#f43f5e);"></div></div>`,
      bannerText: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }
}

export default VelocityCityOfDreams;
