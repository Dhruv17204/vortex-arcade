// Vortex Arcade - Centralized Cinematic Artwork Engine
// Provides high-fidelity, resolution-independent promotional artwork and cinematic environments

export class ArtworkEngine {
  // =========================================================================
  // 1. CINEMATIC HERO ENVIRONMENTS (Full-width backgrounds for Hero banner)
  // =========================================================================

  static drawHeroEnvironment(ctx, w, h, gameId = 'neon-drift', animTime = 0) {
    ctx.save();

    switch (gameId) {
      case 'football-stars':
        this.drawHeroFootballStadium(ctx, w, h, animTime);
        break;
      case 'zombie-survival':
        this.drawHeroZombieOutbreak(ctx, w, h, animTime);
        break;
      case 'chess-online':
        this.drawHeroChessGrandmaster(ctx, w, h, animTime);
        break;
      case 'neon-drift':
      default:
        this.drawHeroNeonDriftCircuit(ctx, w, h, animTime);
        break;
    }

    ctx.restore();
  }

  // Hero: Neon Drift Apex Circuit (Night Race Track with Drift Hypercar)
  static drawHeroNeonDriftCircuit(ctx, w, h, animTime) {
    // 1. Deep Midnight Atmosphere & Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#040711');
    skyGrad.addColorStop(0.4, '#0a1020');
    skyGrad.addColorStop(0.7, '#111a30');
    skyGrad.addColorStop(1, '#080d1a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Stars & Atmospheric Glow
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const stars = [
      [w * 0.1, 40, 1.2], [w * 0.25, 25, 1], [w * 0.45, 60, 1.5],
      [w * 0.6, 30, 0.8], [w * 0.85, 45, 1.4], [w * 0.95, 20, 1.1],
      [w * 0.72, 70, 1], [w * 0.35, 80, 1.2]
    ];
    stars.forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Distant City Skyline & Mountain Silhouettes
    ctx.fillStyle = '#090e1c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.45);
    ctx.lineTo(w * 0.15, h * 0.38);
    ctx.lineTo(w * 0.32, h * 0.44);
    ctx.lineTo(w * 0.55, h * 0.36);
    ctx.lineTo(w * 0.75, h * 0.42);
    ctx.lineTo(w * 0.9, h * 0.35);
    ctx.lineTo(w, h * 0.4);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // Distant skyscraper window clusters
    ctx.fillStyle = 'rgba(214, 168, 95, 0.35)';
    for (let i = 0; i < 18; i++) {
      const bx = w * 0.48 + i * 28;
      const by = h * 0.36 + (i % 3) * 12;
      ctx.fillRect(bx, by, 3, 4);
      ctx.fillRect(bx + 6, by + 2, 3, 4);
    }

    // 3. Curved 3D Race Track Asphalt
    const roadGrad = ctx.createLinearGradient(w * 0.3, h * 0.4, w * 0.85, h);
    roadGrad.addColorStop(0, '#131b2c');
    roadGrad.addColorStop(0.5, '#1e283d');
    roadGrad.addColorStop(1, '#0e1524');

    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.44);
    ctx.bezierCurveTo(w * 0.55, h * 0.48, w * 0.72, h * 0.58, w * 1.05, h * 0.82);
    ctx.lineTo(w * 1.05, h);
    ctx.lineTo(w * 0.28, h);
    ctx.bezierCurveTo(w * 0.38, h * 0.82, w * 0.42, h * 0.65, w * 0.42, h * 0.44);
    ctx.fill();

    // 4. Red & White Apex Kerb Stones (Racetrack Border)
    ctx.lineWidth = 14;
    ctx.setLineDash([24, 20]);
    ctx.strokeStyle = '#dc2626'; // Red
    ctx.beginPath();
    ctx.moveTo(w * 0.41, h * 0.44);
    ctx.bezierCurveTo(w * 0.54, h * 0.48, w * 0.71, h * 0.58, w * 1.04, h * 0.82);
    ctx.stroke();

    ctx.setLineDash([24, 20]);
    ctx.lineDashOffset = 22;
    ctx.strokeStyle = '#f8fafc'; // White
    ctx.beginPath();
    ctx.moveTo(w * 0.41, h * 0.44);
    ctx.bezierCurveTo(w * 0.54, h * 0.48, w * 0.71, h * 0.58, w * 1.04, h * 0.82);
    ctx.stroke();
    ctx.setLineDash([]);

    // 5. Grandstand & Floodlight Towers
    ctx.strokeStyle = '#27354f';
    ctx.lineWidth = 4;
    // Tower 1 (Right)
    const tX = w * 0.88;
    ctx.beginPath();
    ctx.moveTo(tX - 18, h * 0.42);
    ctx.lineTo(tX, 70);
    ctx.lineTo(tX + 18, h * 0.42);
    ctx.stroke();

    // Floodlight Head & Volumetric Light Beam
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(tX - 22, 60, 44, 12);

    const beamGrad = ctx.createRadialGradient(tX, 66, 10, tX - 120, h * 0.75, 450);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
    beamGrad.addColorStop(0.35, 'rgba(120, 184, 255, 0.12)');
    beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(tX - 22, 66);
    ctx.lineTo(tX - 280, h);
    ctx.lineTo(tX + 120, h);
    ctx.lineTo(tX + 22, 66);
    ctx.fill();

    // 6. Realistic Skid Marks on Asphalt
    ctx.strokeStyle = 'rgba(7, 10, 18, 0.85)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(w * 0.55, h * 0.62);
    ctx.bezierCurveTo(w * 0.64, h * 0.67, w * 0.74, h * 0.74, w * 0.82, h * 0.86);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.60);
    ctx.bezierCurveTo(w * 0.67, h * 0.65, w * 0.77, h * 0.72, w * 0.85, h * 0.84);
    ctx.stroke();

    // 7. Billowing Drift Smoke from Rear Tires
    const smokeX = w * 0.82;
    const smokeY = h * 0.76;
    for (let s = 0; s < 9; s++) {
      const rad = 28 + s * 14;
      const sox = (s % 3 - 1) * 22;
      const soy = -s * 8;
      const smokeGrad = ctx.createRadialGradient(smokeX + sox, smokeY + soy, 8, smokeX + sox, smokeY + soy, rad);
      smokeGrad.addColorStop(0, 'rgba(226, 232, 240, 0.28)');
      smokeGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.14)');
      smokeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = smokeGrad;
      ctx.beginPath();
      ctx.arc(smokeX + sox, smokeY + soy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. High-Resolution Drifting Sports Hypercar (Foreground Focal Element)
    this.drawCinematicSportsCar(ctx, w * 0.70, h * 0.70, -0.22, 1.35, '#d6a85f');

    // 9. Soft Left Text Gradient Vignette
    const vigGrad = ctx.createLinearGradient(0, 0, w, 0);
    vigGrad.addColorStop(0, 'rgba(9, 11, 16, 0.94)');
    vigGrad.addColorStop(0.35, 'rgba(9, 11, 16, 0.82)');
    vigGrad.addColorStop(0.55, 'rgba(9, 11, 16, 0.35)');
    vigGrad.addColorStop(0.8, 'rgba(9, 11, 16, 0.05)');
    vigGrad.addColorStop(1, 'rgba(9, 11, 16, 0.15)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Hero: Football Stars Stadium Environment
  static drawHeroFootballStadium(ctx, w, h, animTime) {
    // Night sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.5, '#09152e');
    sky.addColorStop(1, '#04101e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stadium Grandstands Silhouette & Crowd Glimmer
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, h * 0.28, w, h * 0.25);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 40; c++) {
        if ((r + c) % 3 === 0) {
          ctx.fillRect(w * 0.2 + c * 24, h * 0.32 + r * 8, 3, 2);
        }
      }
    }

    // 4 High-power floodlights
    [w * 0.45, w * 0.65, w * 0.85].forEach(flX => {
      const flBeam = ctx.createRadialGradient(flX, 50, 8, flX, h * 0.6, 420);
      flBeam.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
      flBeam.addColorStop(0.3, 'rgba(120, 184, 255, 0.15)');
      flBeam.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flBeam;
      ctx.beginPath();
      ctx.arc(flX, 50, 420, 0, Math.PI * 2);
      ctx.fill();

      // Floodlight housing
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(flX - 16, 42, 32, 10);
    });

    // Emerald Turf Pitch (Perspective 3D)
    const pitchGrad = ctx.createLinearGradient(w * 0.3, h * 0.48, w * 0.8, h);
    pitchGrad.addColorStop(0, '#064e3b');
    pitchGrad.addColorStop(0.5, '#047857');
    pitchGrad.addColorStop(1, '#065f46');
    ctx.fillStyle = pitchGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.48);
    ctx.lineTo(w, h * 0.48);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.15, h);
    ctx.fill();

    // Pitch Stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let s = 0; s < 6; s++) {
      if (s % 2 === 0) {
        ctx.fillRect(w * 0.3 + s * 110, h * 0.48, 55, h * 0.52);
      }
    }

    // White Penalty Box Lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.strokeRect(w * 0.52, h * 0.60, w * 0.38, h * 0.35);

    // Goal Post & Net
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(w * 0.62, h * 0.52, 220, 110);
    // Net mesh pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    for (let nx = 0; nx < 11; nx++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.62 + nx * 20, h * 0.52);
      ctx.lineTo(w * 0.62 + nx * 20, h * 0.52 + 110);
      ctx.stroke();
    }

    // Detailed 3D Football (In Flight Towards Top Corner)
    this.drawCinematicFootball(ctx, w * 0.72, h * 0.56, 32);

    // Vignette
    const vigGrad = ctx.createLinearGradient(0, 0, w, 0);
    vigGrad.addColorStop(0, 'rgba(9, 11, 16, 0.94)');
    vigGrad.addColorStop(0.35, 'rgba(9, 11, 16, 0.82)');
    vigGrad.addColorStop(0.65, 'rgba(9, 11, 16, 0.2)');
    vigGrad.addColorStop(1, 'rgba(9, 11, 16, 0.1)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Hero: Zombie Survival Outbreak Atmosphere
  static drawHeroZombieOutbreak(ctx, w, h, animTime) {
    // Desaturated foggy apocalyptic night
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#05080c');
    bg.addColorStop(0.4, '#0c131a');
    bg.addColorStop(0.8, '#141d24');
    bg.addColorStop(1, '#070a0d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Ruined skyline silhouette
    ctx.fillStyle = '#070b0f';
    ctx.fillRect(w * 0.4, h * 0.22, 110, h * 0.5);
    ctx.fillRect(w * 0.55, h * 0.15, 140, h * 0.55);
    ctx.fillRect(w * 0.72, h * 0.28, 90, h * 0.45);
    ctx.fillRect(w * 0.84, h * 0.18, 160, h * 0.55);

    // Broken windows with amber ember glints
    ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
    ctx.fillRect(w * 0.58, h * 0.22, 8, 12);
    ctx.fillRect(w * 0.76, h * 0.34, 10, 8);

    // Flickering Yellow Streetlight
    const lX = w * 0.62;
    const lY = h * 0.38;
    const lightBeam = ctx.createRadialGradient(lX, lY, 10, lX, h * 0.75, 380);
    lightBeam.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
    lightBeam.addColorStop(0.4, 'rgba(251, 191, 36, 0.15)');
    lightBeam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lightBeam;
    ctx.beginPath();
    ctx.arc(lX, lY, 380, 0, Math.PI * 2);
    ctx.fill();

    // Broken Street Lamp Pole
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lX, h * 0.8);
    ctx.lineTo(lX, lY);
    ctx.lineTo(lX + 24, lY);
    ctx.stroke();

    // Tactical Survivor Silhouette with Flashlight Cone
    ctx.fillStyle = '#111827';
    const sX = w * 0.52;
    const sY = h * 0.68;
    // Survivor body
    ctx.beginPath();
    ctx.arc(sX, sY - 42, 12, 0, Math.PI * 2); // Helmet
    ctx.fillRect(sX - 14, sY - 30, 28, 48); // Vest
    ctx.fillRect(sX - 16, sY + 18, 12, 42); // Left leg
    ctx.fillRect(sX + 4, sY + 18, 14, 42); // Right leg
    ctx.fill();

    // Rifle & Flashlight Cone
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sX + 12, sY - 14, 38, 8); // Gun
    // Flashlight beam slicing into darkness
    const fBeam = ctx.createRadialGradient(sX + 50, sY - 10, 5, sX + 320, sY - 10, 300);
    fBeam.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    fBeam.addColorStop(0.3, 'rgba(120, 184, 255, 0.25)');
    fBeam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fBeam;
    ctx.beginPath();
    ctx.moveTo(sX + 50, sY - 10);
    ctx.lineTo(sX + 350, sY - 80);
    ctx.lineTo(sX + 350, sY + 60);
    ctx.fill();

    // Approaching Zombie Silhouettes in Fog
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    [w * 0.78, w * 0.88, w * 0.96].forEach((zx, i) => {
      const zy = h * 0.68 + (i % 2) * 15;
      ctx.beginPath();
      ctx.arc(zx, zy - 38, 10, 0, Math.PI * 2);
      ctx.fillRect(zx - 10, zy - 28, 20, 44);
      // Reaching arms
      ctx.fillRect(zx - 28, zy - 18, 24, 6);
      ctx.fill();
    });

    // Vignette
    const vigGrad = ctx.createLinearGradient(0, 0, w, 0);
    vigGrad.addColorStop(0, 'rgba(9, 11, 16, 0.94)');
    vigGrad.addColorStop(0.35, 'rgba(9, 11, 16, 0.82)');
    vigGrad.addColorStop(0.65, 'rgba(9, 11, 16, 0.2)');
    vigGrad.addColorStop(1, 'rgba(9, 11, 16, 0.1)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Hero: Chess Online Grandmaster Environment
  static drawHeroChessGrandmaster(ctx, w, h, animTime) {
    // Warm atmospheric mahogany study
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0c0704');
    bg.addColorStop(0.5, '#1e110a');
    bg.addColorStop(1, '#080503');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm Studio Chiaroscuro Spotlight
    const spotX = w * 0.68;
    const spotY = h * 0.45;
    const spot = ctx.createRadialGradient(spotX, spotY, 20, spotX, spotY, 400);
    spot.addColorStop(0, 'rgba(214, 168, 95, 0.35)');
    spot.addColorStop(0.5, 'rgba(180, 120, 60, 0.12)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // 3D Perspective Staunton Board
    const bW = 420;
    const bH = 260;
    const bX = w * 0.50;
    const bY = h * 0.48;

    // Board Beveled Walnut Border
    ctx.fillStyle = '#2d180c';
    ctx.beginPath();
    ctx.moveTo(bX + 50, bY);
    ctx.lineTo(bX + bW - 40, bY);
    ctx.lineTo(bX + bW + 30, bY + bH);
    ctx.lineTo(bX - 30, bY + bH);
    ctx.fill();

    // Alternating Maple & Walnut Squares
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const isLight = (row + col) % 2 === 0;
        ctx.fillStyle = isLight ? '#f2e5cf' : '#6b4124';
        const sy = bY + row * (bH / 6);
        const pScale = 0.8 + (row / 6) * 0.35;
        const sx = bX + (col * (bW / 6) - (3 - col) * 6) * pScale;
        ctx.fillRect(sx, sy, (bW / 6.5) * pScale, (bH / 6.5));
      }
    }

    // Carved Ivory King (Detailed Hero Figure)
    this.drawCinematicChessPiece(ctx, bX + 170, bY + 110, 'king', '#fffbeb', 1.25);
    // Carved Walnut Queen
    this.drawCinematicChessPiece(ctx, bX + 260, bY + 90, 'queen', '#3d2010', 1.15);
    // Carved Ivory Knight in foreground
    this.drawCinematicChessPiece(ctx, bX + 90, bY + 160, 'knight', '#fffbeb', 1.4);

    // Vignette
    const vigGrad = ctx.createLinearGradient(0, 0, w, 0);
    vigGrad.addColorStop(0, 'rgba(9, 11, 16, 0.94)');
    vigGrad.addColorStop(0.35, 'rgba(9, 11, 16, 0.82)');
    vigGrad.addColorStop(0.65, 'rgba(9, 11, 16, 0.2)');
    vigGrad.addColorStop(1, 'rgba(9, 11, 16, 0.1)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // =========================================================================
  // 2. DETAILED GAME COVER ARTWORKS (For all 20 priority games)
  // =========================================================================

  static drawGameCover(ctx, w, h, gameId) {
    ctx.save();
    switch (gameId) {
      // RACING
      case 'neon-drift':
        this.drawCoverNeonDrift(ctx, w, h);
        break;
      case 'supercar-rush':
        this.drawCoverSupercarRush(ctx, w, h);
        break;
      case 'impossible-track':
        this.drawCoverImpossibleTrack(ctx, w, h);
        break;

      // ACTION
      case 'jungle-runner':
        this.drawCoverJungleRunner(ctx, w, h);
        break;
      case 'zombie-survival':
        this.drawCoverZombieSurvival(ctx, w, h);
        break;
      case 'space-blaster':
        this.drawCoverSpaceBlaster(ctx, w, h);
        break;

      // PUZZLE
      case 'bubble-shooter':
        this.drawCoverBubbleShooter(ctx, w, h);
        break;
      case 'water-sort':
        this.drawCoverWaterSort(ctx, w, h);
        break;

      // SPORTS
      case 'football-stars':
        this.drawCoverFootballStars(ctx, w, h);
        break;
      case 'cricket-super-six':
        this.drawCoverCricketSuperSix(ctx, w, h);
        break;

      // PLATFORMER
      case 'sky-jump':
        this.drawCoverSkyJump(ctx, w, h);
        break;

      // SIMULATION
      case 'restaurant-tycoon':
        this.drawCoverRestaurantTycoon(ctx, w, h);
        break;
      case 'city-builder-mini':
        this.drawCoverCityBuilder(ctx, w, h);
        break;

      // STRATEGY
      case 'tower-defense-kingdom':
        this.drawCoverTowerDefense(ctx, w, h);
        break;
      case 'monster-merge-army':
        this.drawCoverMonsterMerge(ctx, w, h);
        break;

      // MULTIPLAYER
      case 'chess-online':
        this.drawCoverChessOnline(ctx, w, h);
        break;
      case 'bouncy-royale-arena':
        this.drawCoverBouncyRoyale(ctx, w, h);
        break;

      // ARCADE
      case 'fruit-slice':
        this.drawCoverFruitSlice(ctx, w, h);
        break;
      case 'helix-drop':
        this.drawCoverHelixDrop(ctx, w, h);
        break;
      case 'piano-tiles':
        this.drawCoverPianoTiles(ctx, w, h);
        break;

      default:
        this.drawCoverGeneric(ctx, w, h, gameId);
        break;
    }
    ctx.restore();
  }

  // 1. NEON DRIFT COVER: Night circuit, red/white apex kerb, detailed gold sports hypercar drifting
  static drawCoverNeonDrift(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040711');
    bg.addColorStop(0.5, '#0d1527');
    bg.addColorStop(1, '#080d19');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Floodlight beam cutting through track
    const beam = ctx.createRadialGradient(w * 0.85, 30, 5, w * 0.5, h * 0.7, 280);
    beam.addColorStop(0, 'rgba(214, 168, 95, 0.45)');
    beam.addColorStop(0.4, 'rgba(120, 184, 255, 0.15)');
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // Curved asphalt
    ctx.fillStyle = '#182030';
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h);
    ctx.bezierCurveTo(w * 0.25, h * 0.55, w * 0.55, h * 0.45, w, h * 0.52);
    ctx.lineTo(w, h);
    ctx.fill();

    // Red/White apex kerb
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#dc2626';
    ctx.setLineDash([16, 16]);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h);
    ctx.bezierCurveTo(w * 0.24, h * 0.55, w * 0.54, h * 0.45, w, h * 0.52);
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineDashOffset = 16;
    ctx.stroke();
    ctx.setLineDash([]);

    // Tire smoke clouds
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(226, 232, 240, ${0.15 + i * 0.03})`;
      ctx.beginPath();
      ctx.arc(w * 0.68 + i * 16, h * 0.72 - i * 4, 26 + i * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // High-Resolution Gold Drift Car
    this.drawCinematicSportsCar(ctx, w * 0.52, h * 0.62, -0.25, 1.15, '#d6a85f');
  }

  // 2. SUPERCAR RUSH: Multi-lane Autobahn at sunset with nitro flames & motion blur
  static drawCoverSupercarRush(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1e102d');
    bg.addColorStop(0.35, '#581c87');
    bg.addColorStop(0.65, '#ea580c');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sunset sun setting on horizon
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, 48, 0, Math.PI * 2);
    ctx.fill();

    // 4-Lane Autobahn perspective vanishing to horizon
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.48);
    ctx.lineTo(w * 0.54, h * 0.48);
    ctx.lineTo(w * 0.95, h);
    ctx.lineTo(w * 0.05, h);
    ctx.fill();

    // Yellow and white dash lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([20, 18]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.48);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(w * 0.48, h * 0.48);
    ctx.lineTo(w * 0.28, h);
    ctx.moveTo(w * 0.52, h * 0.48);
    ctx.lineTo(w * 0.72, h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Speed light streaks
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.65);
    ctx.lineTo(w * 0.32, h * 0.95);
    ctx.stroke();

    // Center Cyan Hypercar with Nitro Thrusters
    this.drawCinematicSportsCar(ctx, w * 0.50, h * 0.72, 0, 1.2, '#06b6d4');

    // Nitro Blue Thruster Jet Flames
    const nitroGrad = ctx.createLinearGradient(w * 0.46, h * 0.78, w * 0.46, h * 0.92);
    nitroGrad.addColorStop(0, '#38bdf8');
    nitroGrad.addColorStop(0.6, '#0284c7');
    nitroGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = nitroGrad;
    ctx.fillRect(w * 0.44, h * 0.76, 8, 30);
    ctx.fillRect(w * 0.54, h * 0.76, 8, 30);
  }

  // 3. IMPOSSIBLE TRACK: 5,000m high-altitude floating stunt skyway over sea of clouds
  static drawCoverImpossibleTrack(ctx, w, h) {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0c1a30');
    sky.addColorStop(0.5, '#1e3a8a');
    sky.addColorStop(0.85, '#93c5fd');
    sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Billowing sea of clouds beneath
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(c * 60, h * 0.88, 65, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dramatic 3D Looping Skyway Track (Suspended in thin air)
    ctx.strokeStyle = '#dc2626'; // Bold red racing track
    ctx.lineWidth = 36;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    ctx.bezierCurveTo(w * 0.3, h * 0.3, w * 0.6, h * 0.1, w * 0.7, h * 0.4);
    ctx.bezierCurveTo(w * 0.8, h * 0.7, w * 0.85, h * 0.85, w, h * 0.82);
    ctx.stroke();

    // Track Metal Grate Texture & Neon Edge Rails
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65 - 18);
    ctx.bezierCurveTo(w * 0.3, h * 0.3 - 18, w * 0.6, h * 0.1 - 18, w * 0.7, h * 0.4 - 18);
    ctx.bezierCurveTo(w * 0.8, h * 0.7 - 18, w * 0.85, h * 0.85 - 18, w, h * 0.82 - 18);
    ctx.stroke();

    // Futuristic Red Stunt Car Launching off Ramp
    this.drawCinematicSportsCar(ctx, w * 0.62, h * 0.38, -0.45, 1.1, '#ef4444');
  }

  // 4. JUNGLE RUNNER: Ancient Aztec temple ruins, waterfalls, mossy canopy, sprinting adventurer
  static drawCoverJungleRunner(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#022c22');
    bg.addColorStop(0.4, '#064e3b');
    bg.addColorStop(0.7, '#047857');
    bg.addColorStop(1, '#06281e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Golden sunbeams piercing through jungle canopy
    const beam = ctx.createLinearGradient(w * 0.7, 0, w * 0.3, h);
    beam.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
    beam.addColorStop(0.5, 'rgba(253, 224, 71, 0.15)');
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * 0.6, 0);
    ctx.lineTo(w * 0.85, 0);
    ctx.lineTo(w * 0.45, h);
    ctx.lineTo(w * 0.2, h);
    ctx.fill();

    // Ancient Aztec Temple Pyramid Steps in Background
    ctx.fillStyle = '#1c1917';
    for (let step = 0; step < 7; step++) {
      const sw = 220 - step * 26;
      ctx.fillRect(w * 0.5 - sw / 2, h * 0.22 + step * 16, sw, 16);
    }
    // Temple top shrine
    ctx.fillRect(w * 0.5 - 28, h * 0.16, 56, 16);

    // Hanging Jungle Vines & Giant Palm Leaves
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 4;
    for (let v = 0; v < 8; v++) {
      ctx.beginPath();
      ctx.moveTo(v * 50, 0);
      ctx.bezierCurveTo(v * 50 + 20, 60, v * 50 - 20, 120, v * 50 + 10, 160);
      ctx.stroke();
    }

    // Sprinting Adventurer (Indiana Jones style fedora, leather jacket, torch with flame)
    const px = w * 0.45;
    const py = h * 0.68;
    // Torch Glow
    const tGlow = ctx.createRadialGradient(px + 28, py - 35, 4, px + 28, py - 35, 80);
    tGlow.addColorStop(0, 'rgba(249, 115, 22, 0.85)');
    tGlow.addColorStop(0.4, 'rgba(234, 88, 12, 0.35)');
    tGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = tGlow;
    ctx.beginPath();
    ctx.arc(px + 28, py - 35, 80, 0, Math.PI * 2);
    ctx.fill();

    // Adventurer Figure
    ctx.fillStyle = '#451a03'; // Fedora hat
    ctx.fillRect(px - 14, py - 46, 28, 6);
    ctx.fillRect(px - 10, py - 54, 20, 10);
    ctx.fillStyle = '#f2c18d'; // Face
    ctx.beginPath();
    ctx.arc(px, py - 36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f'; // Leather Jacket
    ctx.fillRect(px - 12, py - 27, 24, 30);
    // Legs in full stride
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(px - 10, py + 3); ctx.lineTo(px - 28, py + 36); ctx.lineTo(px - 18, py + 38); ctx.lineTo(px - 4, py + 3);
    ctx.moveTo(px + 4, py + 3); ctx.lineTo(px + 24, py + 34); ctx.lineTo(px + 34, py + 32); ctx.lineTo(px + 10, py + 3);
    ctx.fill();
  }

  // 5. ZOMBIE SURVIVAL: Foggy abandoned city street, yellow streetlight, barricades, survivor vs horde
  static drawCoverZombieSurvival(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#030712');
    bg.addColorStop(0.5, '#111827');
    bg.addColorStop(1, '#0b0f19');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Glowing Streetlight & Ground Puddle Reflection
    const lX = w * 0.65;
    const lY = h * 0.28;
    const lGrad = ctx.createRadialGradient(lX, lY, 6, lX, h * 0.7, 200);
    lGrad.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
    lGrad.addColorStop(0.4, 'rgba(251, 191, 36, 0.15)');
    lGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lGrad;
    ctx.fillRect(0, 0, w, h);

    // Abandoned Barricade & Sandbags
    ctx.fillStyle = '#374151';
    ctx.fillRect(w * 0.15, h * 0.68, 120, 28);
    ctx.strokeStyle = '#ef4444'; // Warning biohazard paint
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.15, h * 0.68, 120, 28);

    // Armed Survivor Behind Sandbags
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(w * 0.28, h * 0.56, 11, 0, Math.PI * 2); // Helmet
    ctx.fillRect(w * 0.22, h * 0.62, 24, 20); // Vest
    ctx.fill();
    // Assault Rifle Flash
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(w * 0.42, h * 0.63, 10, 0, Math.PI * 2);
    ctx.fill();

    // Approaching Zombie Silhouettes
    ctx.fillStyle = '#090d16';
    [w * 0.68, w * 0.82, w * 0.92].forEach((zx, i) => {
      ctx.beginPath();
      ctx.arc(zx, h * 0.58 + (i % 2) * 8, 10, 0, Math.PI * 2);
      ctx.fillRect(zx - 8, h * 0.66, 16, 36);
      ctx.fillRect(zx - 20, h * 0.68, 18, 5); // Arm reaching out
      ctx.fill();
    });
  }

  // 6. SPACE BLASTER: Deep cosmic nebula, dreadnought starship, glowing plasma cannons
  static drawCoverSpaceBlaster(ctx, w, h) {
    // Deep Space Nebula Background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 260);
    bg.addColorStop(0, '#581c87');
    bg.addColorStop(0.4, '#1e1b4b');
    bg.addColorStop(0.8, '#030712');
    bg.addColorStop(1, '#02040a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Distant Ringed Planet
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.28, 38, 0, Math.PI * 2);
    ctx.fill();
    // Planet rings
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(w * 0.82, h * 0.28, 62, 14, Math.PI * 0.15, 0, Math.PI * 2);
    ctx.stroke();

    // Star Dust Particles
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i++) {
      ctx.fillRect((i * 37) % w, (i * 53) % h, 1.5, 1.5);
    }

    // Heavy Dreadnought Starfighter (Detailed 3D Angular Chieftain)
    const sx = w * 0.48;
    const sy = h * 0.62;
    // Main Hull
    const hullGrad = ctx.createLinearGradient(sx - 50, sy, sx + 50, sy);
    hullGrad.addColorStop(0, '#334155');
    hullGrad.addColorStop(0.5, '#64748b');
    hullGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 60); // Cockpit nose
    ctx.lineTo(sx + 55, sy + 35); // Right wing tip
    ctx.lineTo(sx + 25, sy + 28);
    ctx.lineTo(sx, sy + 42); // Thruster center
    ctx.lineTo(sx - 25, sy + 28);
    ctx.lineTo(sx - 55, sy + 35); // Left wing tip
    ctx.closePath();
    ctx.fill();

    // Cockpit Canopy (Glowing Neon Cyan)
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 35);
    ctx.lineTo(sx + 10, sy - 10);
    ctx.lineTo(sx - 10, sy - 10);
    ctx.closePath();
    ctx.fill();

    // Twin Plasma Cannon Bolts Firing Forward
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 12;
    ctx.fillRect(sx - 48, sy - 90, 6, 42);
    ctx.fillRect(sx + 42, sy - 90, 6, 42);
    ctx.shadowBlur = 0;
  }

  // 7. BUBBLE SHOOTER: Crystalline glass spheres with glossy specular highlights & brass cannon
  static drawCoverBubbleShooter(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#1e1b4b');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Glowing Ceiling Grid of Crystalline Bubbles
    const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
    const r = 18;
    for (let row = 0; row < 4; row++) {
      const count = 9 - (row % 2);
      const offset = (row % 2) * r;
      for (let col = 0; col < count; col++) {
        const bx = 32 + offset + col * (r * 2 + 3);
        const by = 26 + row * (r * 1.75);
        const color = colors[(row + col) % colors.length];

        this.drawGlossyBubble(ctx, bx, by, r, color);
      }
    }

    // Brass Aiming Cannon at Bottom
    const cx = w * 0.5;
    const cy = h * 0.88;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.15);

    // Cannon Barrel
    const brassGrad = ctx.createLinearGradient(-14, 0, 14, 0);
    brassGrad.addColorStop(0, '#92400e');
    brassGrad.addColorStop(0.5, '#f59e0b');
    brassGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = brassGrad;
    ctx.fillRect(-12, -45, 24, 45);

    // Muzzle Ring
    ctx.fillRect(-16, -48, 32, 6);
    ctx.restore();

    // Base Turret Mount
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 36, Math.PI, 0);
    ctx.fill();
  }

  // 8. WATER SORT: Sleek laboratory rack, glowing illuminated test tubes with separated colored fluids
  static drawCoverWaterSort(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#061325');
    bg.addColorStop(0.5, '#0c2444');
    bg.addColorStop(1, '#030b14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Laboratory Workbench Surface
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.strokeStyle = 'rgba(120, 184, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.lineTo(w, h * 0.78);
    ctx.stroke();

    // 4 Distinct Laboratory Test Tubes
    const tubeColors = [
      ['#ef4444', '#3b82f6', '#10b981', '#f59e0b'],
      ['#8b5cf6', '#ec4899', '#06b6d4', '#eab308'],
      ['#10b981', '#10b981', '#10b981', '#10b981'], // Completed pure tube
      [] // Empty tube
    ];

    tubeColors.forEach((layers, idx) => {
      const tx = w * 0.22 + idx * (w * 0.18);
      const ty = h * 0.28;
      const tw = 38;
      const th = 110;

      // Tube Glow
      const tg = ctx.createRadialGradient(tx + tw / 2, ty + th / 2, 10, tx + tw / 2, ty + th / 2, 70);
      tg.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
      tg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = tg;
      ctx.fillRect(tx - 15, ty - 10, tw + 30, th + 25);

      // Glass Wall Outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, [0, 0, 18, 18]);
      ctx.stroke();

      // Liquid Layers Inside
      const layerH = (th - 10) / 4;
      layers.forEach((c, lIdx) => {
        const ly = ty + th - (lIdx + 1) * layerH - 4;
        ctx.fillStyle = c;
        ctx.beginPath();
        if (lIdx === 0) {
          ctx.roundRect(tx + 2, ly, tw - 4, layerH, [0, 0, 16, 16]);
        } else {
          ctx.fillRect(tx + 2, ly, tw - 4, layerH);
        }
        ctx.fill();

        // Meniscus curve
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.ellipse(tx + tw / 2, ly + 2, tw / 2 - 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Glass Specular Sheen (Vertical Highlight)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillRect(tx + 4, ty + 6, 3, th - 18);
    });
  }

  // 9. FOOTBALL STARS: Dazzling stadium floodlights, emerald grass pitch, goal net, soccer ball swerve
  static drawCoverFootballStars(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.4, '#0f172a');
    bg.addColorStop(0.8, '#064e3b');
    bg.addColorStop(1, '#022c22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Floodlight Flare
    const flare = ctx.createRadialGradient(w * 0.75, 40, 10, w * 0.75, 40, 260);
    flare.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    flare.addColorStop(0.35, 'rgba(120, 184, 255, 0.25)');
    flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = flare;
    ctx.fillRect(0, 0, w, h);

    // Stadium Goalpost in background
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(w * 0.45, h * 0.35, 160, 80);

    // Goal Net Pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.45 + i * 18, h * 0.35);
      ctx.lineTo(w * 0.45 + i * 18, h * 0.35 + 80);
      ctx.stroke();
    }

    // 3D Soccer Ball in Foreground with motion curve trail
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h * 0.85);
    ctx.bezierCurveTo(w * 0.25, h * 0.72, w * 0.42, h * 0.65, w * 0.58, h * 0.52);
    ctx.stroke();
    ctx.setLineDash([]);

    this.drawCinematicFootball(ctx, w * 0.62, h * 0.50, 36);
  }

  // 10. CRICKET SUPER SIX: Floodlit cricket ground, emerald pitch, batsman in mid-air swing
  static drawCoverCricketSuperSix(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040b17');
    bg.addColorStop(0.4, '#09213f');
    bg.addColorStop(0.75, '#15803d');
    bg.addColorStop(1, '#047857');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Packed Stadium Lights & Crowd
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, h * 0.22, w, 50);

    // Cricket Pitch 22-yard Clay Strip
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.52);
    ctx.lineTo(w * 0.62, h * 0.52);
    ctx.lineTo(w * 0.75, h);
    ctx.lineTo(w * 0.25, h);
    ctx.fill();

    // 3 Stumps & Bails
    ctx.fillStyle = '#fef08a';
    [w * 0.48, w * 0.50, w * 0.52].forEach(sx => {
      ctx.fillRect(sx, h * 0.44, 3, 24);
    });
    ctx.fillRect(w * 0.47, h * 0.44, 8, 2); // Bail

    // Batsman in Golden Willow Bat Swing Stance
    const bx = w * 0.56;
    const by = h * 0.60;
    // Helmet
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(bx, by - 36, 11, 0, Math.PI * 2);
    ctx.fill();
    // Jersey
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(bx - 12, by - 25, 24, 28);
    // Bat in follow-through swing
    ctx.save();
    ctx.translate(bx + 14, by - 12);
    ctx.rotate(-0.85);
    ctx.fillStyle = '#ca8a04'; // English Willow
    ctx.fillRect(0, -50, 8, 50);
    ctx.fillStyle = '#ffffff'; // Grip
    ctx.fillRect(1, 0, 6, 16);
    ctx.restore();

    // Red Cricket Ball Launching into Sky
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.28, 10, 0, Math.PI * 2);
    ctx.fill();
    // Seam
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.28, 10, -0.6, 0.6);
    ctx.stroke();
  }

  // 11. SKY JUMP: Pastel clouds, gold floating platforms, bouncy springs, sky fantasy
  static drawCoverSkyJump(ctx, w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.5, '#38bdf8');
    sky.addColorStop(0.85, '#bae6fd');
    sky.addColorStop(1, '#fbcfe8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Pastel Puffy Clouds
    ctx.fillStyle = '#ffffff';
    for (let c = 0; c < 5; c++) {
      ctx.beginPath();
      ctx.arc(40 + c * 80, h * 0.82, 45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating Green & Gold Platforms at Altitude
    const plats = [
      [w * 0.2, h * 0.68, 80],
      [w * 0.55, h * 0.48, 90],
      [w * 0.3, h * 0.28, 75]
    ];
    plats.forEach(([px, py, pw]) => {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(px, py, pw, 14, 6);
      ctx.fill();
      // Gold trim
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px, py + 11, pw, 3);
    });

    // Coil Spring on Center Platform
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.55 + 38, h * 0.48);
    ctx.lineTo(w * 0.55 + 50, h * 0.48 - 8);
    ctx.lineTo(w * 0.55 + 38, h * 0.48 - 16);
    ctx.lineTo(w * 0.55 + 50, h * 0.48 - 24);
    ctx.stroke();

    // Leaping Jumper Character in Mid-Air
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(w * 0.42, h * 0.32, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // 12. RESTAURANT TYCOON: Sizzling gourmet grill, stacked burger patty, melted cheddar, brioche
  static drawCoverRestaurantTycoon(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1c1917');
    bg.addColorStop(0.5, '#292524');
    bg.addColorStop(1, '#0c0a09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm Stainless Steel Kitchen Backsplash
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h * 0.6; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Cast Iron Skillet / Cutting Board
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(w * 0.25, h * 0.65, w * 0.5, 24, 6);
    ctx.fill();

    // Detailed Gourmet Burger Stack
    const bx = w * 0.5;
    const by = h * 0.58;

    // Bottom Toasted Bun
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(bx - 55, by + 12, 110, 18, 5);
    ctx.fill();

    // Sizzling Beef Patty with Char Marks
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.roundRect(bx - 60, by - 4, 120, 20, 4);
    ctx.fill();

    // Melted Sharp Cheddar Cheese Drips
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(bx - 62, by);
    ctx.lineTo(bx + 62, by);
    ctx.lineTo(bx + 54, by + 14);
    ctx.lineTo(bx + 40, by + 4);
    ctx.lineTo(bx + 20, by + 16);
    ctx.lineTo(bx - 10, by + 6);
    ctx.lineTo(bx - 35, by + 16);
    ctx.lineTo(bx - 55, by + 4);
    ctx.closePath();
    ctx.fill();

    // Crisp Green Lettuce Leaves
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.roundRect(bx - 62, by - 14, 124, 12, 6);
    ctx.fill();

    // Red Ripe Tomato Slices
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx - 48, by - 22, 45, 10);
    ctx.fillRect(bx + 5, by - 22, 45, 10);

    // Golden Brioche Top Bun with Sesame Seeds
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(bx, by - 24, 60, Math.PI, 0);
    ctx.fill();

    // White Sesame Seeds
    ctx.fillStyle = '#ffffff';
    for (let s = 0; s < 12; s++) {
      ctx.fillRect(bx - 40 + s * 7, by - 40 - (s % 3) * 6, 3, 2);
    }
  }

  // 13. CITY BUILDER: Isometric illuminated glass metropolis, skyline, suspension bridge
  static drawCoverCityBuilder(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#090d16');
    bg.addColorStop(0.5, '#111c30');
    bg.addColorStop(1, '#050a12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // River / Waterfront
    ctx.fillStyle = '#0e7490';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.bezierCurveTo(w * 0.35, h * 0.65, w * 0.65, h * 0.85, w, h * 0.75);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // Illuminated Isometric Skyscraper Towers
    const towers = [
      [w * 0.18, h * 0.32, 45, 120, '#1e293b'],
      [w * 0.32, h * 0.20, 55, 160, '#0f172a'],
      [w * 0.48, h * 0.14, 65, 180, '#1e3a8a'], // Hero Spire Tower
      [w * 0.68, h * 0.25, 50, 145, '#1e293b'],
      [w * 0.82, h * 0.36, 40, 110, '#334155']
    ];

    towers.forEach(([tx, ty, tw, th, tc]) => {
      ctx.fillStyle = tc;
      ctx.fillRect(tx, ty, tw, th);

      // Glowing Golden/Cyan Office Window Grids
      ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
      for (let r = 0; r < th - 20; r += 14) {
        for (let c = 6; c < tw - 6; c += 10) {
          if ((r + c) % 3 === 0) {
            ctx.fillRect(tx + c, ty + 12 + r, 4, 6);
          }
        }
      }
    });

    // Spire Beacon on Tallest Tower
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.48 + 32, h * 0.14);
    ctx.lineTo(w * 0.48 + 32, h * 0.08);
    ctx.stroke();
  }

  // 14. TOWER DEFENSE: Medieval fortress mountain pass, stone archer tower, flaming arrows
  static drawCoverTowerDefense(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#180d24');
    bg.addColorStop(0.4, '#3b0764');
    bg.addColorStop(0.8, '#581c87');
    bg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Winding Dirt Pathway
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.4);
    ctx.bezierCurveTo(w * 0.4, h * 0.5, w * 0.3, h * 0.8, w, h * 0.85);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // Stone Defense Bastion Tower
    const tx = w * 0.52;
    const ty = h * 0.32;
    ctx.fillStyle = '#475569';
    ctx.fillRect(tx - 30, ty, 60, 110);

    // Crenellations / Parapets on Top
    for (let c = 0; c < 4; c++) {
      ctx.fillRect(tx - 32 + c * 18, ty - 14, 12, 14);
    }

    // Archer on top firing flaming arrow
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(tx, ty - 24, 7, 0, Math.PI * 2);
    ctx.fill();

    // Flaming Arrow in flight
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx + 12, ty - 20);
    ctx.lineTo(tx + 95, ty + 40);
    ctx.stroke();

    // Approaching Armored Invaders
    ctx.fillStyle = '#1e293b';
    [w * 0.82, w * 0.92].forEach(ix => {
      ctx.beginPath();
      ctx.arc(ix, h * 0.82, 8, 0, Math.PI * 2);
      ctx.fillRect(ix - 6, h * 0.84, 12, 20);
      ctx.fill();
    });
  }

  // 15. MONSTER MERGE: Tactical runic hex battlefield, summoning vortex, merged titan dragons
  static drawCoverMonsterMerge(ctx, w, h) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, 260);
    bg.addColorStop(0, '#4c1d95');
    bg.addColorStop(0.5, '#1e1b4b');
    bg.addColorStop(1, '#090514');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Glowing Runic Summoning Circle
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.65, 120, 45, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hexagonal Grid Nodes
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
    ctx.lineWidth = 2;
    [-60, 0, 60].forEach(ox => {
      ctx.strokeRect(w * 0.5 + ox - 20, h * 0.65 - 15, 40, 30);
    });

    // Merged Tier-5 Fire Dragon Titan
    const dx = w * 0.5;
    const dy = h * 0.42;
    // Dragon Horns & Head
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(dx, dy - 30);
    ctx.lineTo(dx + 25, dy + 10);
    ctx.lineTo(dx, dy);
    ctx.lineTo(dx - 25, dy + 10);
    ctx.closePath();
    ctx.fill();

    // Glowing Dragon Eyes
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(dx - 12, dy - 8, 5, 5);
    ctx.fillRect(dx + 7, dy - 8, 5, 5);

    // Flaming Wings Spread
    ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
    ctx.beginPath();
    ctx.moveTo(dx - 10, dy); ctx.lineTo(dx - 75, dy - 35); ctx.lineTo(dx - 45, dy + 25);
    ctx.moveTo(dx + 10, dy); ctx.lineTo(dx + 75, dy - 35); ctx.lineTo(dx + 45, dy + 25);
    ctx.fill();
  }

  // 16. CHESS ONLINE: Walnut & Maple Staunton board, carved ivory king & knight, studio lighting
  static drawCoverChessOnline(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1c100a');
    bg.addColorStop(0.5, '#2e1c12');
    bg.addColorStop(1, '#0f0805');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm Studio Chiaroscuro Spot
    const spot = ctx.createRadialGradient(w * 0.55, h * 0.45, 10, w * 0.55, h * 0.45, 220);
    spot.addColorStop(0, 'rgba(214, 168, 95, 0.35)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // Inlaid Checkerboard Surface
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 7; c++) {
        const isL = (r + c) % 2 === 0;
        ctx.fillStyle = isL ? '#f3e8d2' : '#6b4124';
        ctx.fillRect(c * 62, h * 0.48 + r * 30, 62, 30);
      }
    }

    // Carved Ivory King & Knight
    this.drawCinematicChessPiece(ctx, w * 0.42, h * 0.52, 'king', '#fffbeb', 1.05);
    this.drawCinematicChessPiece(ctx, w * 0.62, h * 0.56, 'knight', '#fffbeb', 1.15);
  }

  // 17. BOUNCY ROYALE ARENA: Original obstacle gauntlet, rotating sweeper, clouds, spherical acrobat
  static drawCoverBouncyRoyale(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ec4899');
    bg.addColorStop(0.4, '#a855f7');
    bg.addColorStop(0.8, '#38bdf8');
    bg.addColorStop(1, '#06b6d4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Whimsical Cloud Floor
    ctx.fillStyle = '#ffffff';
    for (let c = 0; c < 7; c++) {
      ctx.beginPath();
      ctx.arc(45 + c * 75, h * 0.88, 55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Giant Rotating Yellow/Orange Sweeper Arm
    const cx = w * 0.5;
    const cy = h * 0.52;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 95, cy - 14, 190, 28);
    // Sweeper Soft Padding Rings
    ctx.fillStyle = '#ec4899';
    [-70, -25, 25, 70].forEach(rx => {
      ctx.fillRect(cx + rx, cy - 16, 12, 32);
    });

    // Bean Character Tumble
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.roundRect(cx - 45, cy - 65, 26, 42, 13);
    ctx.fill();
    // Faceplate
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 32, cy - 50, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 18. FRUIT SLICE: Dojo cutting board, flying sliced watermelon with seeds, orange, katana streak
  static drawCoverFruitSlice(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1c1917');
    bg.addColorStop(0.5, '#292524');
    bg.addColorStop(1, '#0c0a09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Katana Blade Slashing Trail (Silver & Cyan Arc)
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowColor = '#0284c7';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h * 0.85);
    ctx.quadraticCurveTo(w * 0.45, h * 0.25, w * 0.9, h * 0.35);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Sliced Watermelon Halves
    const wx = w * 0.42;
    const wy = h * 0.46;
    // Left Half
    ctx.fillStyle = '#ef4444'; // Red pulp
    ctx.beginPath();
    ctx.arc(wx - 25, wy - 15, 34, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
    ctx.strokeStyle = '#15803d'; // Green rind
    ctx.lineWidth = 6;
    ctx.stroke();
    // Black Seeds
    ctx.fillStyle = '#000000';
    ctx.fillRect(wx - 35, wy - 22, 3, 5);
    ctx.fillRect(wx - 42, wy - 10, 3, 5);

    // Right Half
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(wx + 25, wy + 20, 34, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Sliced Orange with Citrus Droplets
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.62, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fed7aa'; // Segments
    for (let o = 0; o < 6; o++) {
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.62, 18, (o * Math.PI) / 3 + 0.1, ((o + 1) * Math.PI) / 3 - 0.1);
      ctx.lineTo(w * 0.72, h * 0.62);
      ctx.fill();
    }
  }

  // 19. HELIX DROP: 3D spiral tower cylinder with helical platforms, red hazards, bouncing chrome ball
  static drawCoverHelixDrop(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#1e293b');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Central Metallic Cylinder Pole
    const cx = w * 0.5;
    const poleGrad = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
    poleGrad.addColorStop(0, '#334155');
    poleGrad.addColorStop(0.5, '#94a3b8');
    poleGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = poleGrad;
    ctx.fillRect(cx - 28, 0, 56, h);

    // Multi-tier Helical Platforms (Spiraling downwards)
    const tiers = [h * 0.22, h * 0.44, h * 0.66, h * 0.88];
    tiers.forEach((ty, idx) => {
      // Safe Green platform sector
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.ellipse(cx, ty, 110, 32, 0, 0, Math.PI);
      ctx.fill();

      // Red Hazard Sector
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cx, ty, 110, 32, 0, Math.PI * 1.1, Math.PI * 1.6);
      ctx.lineTo(cx, ty);
      ctx.fill();
    });

    // Bouncing Chrome Sphere Dropping through Gap
    const bx = cx + 55;
    const by = h * 0.38;
    const ballGrad = ctx.createRadialGradient(bx - 4, by - 6, 2, bx, by, 16);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.4, '#38bdf8');
    ballGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(bx, by, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // 20. PIANO TILES: Concert grand piano keyboard, glossy ebony/ivory keys, floating gold musical notes
  static drawCoverPianoTiles(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#05070f');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#020408');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Starlight Bokeh
    ctx.fillStyle = 'rgba(214, 168, 95, 0.2)';
    for (let b = 0; b < 12; b++) {
      ctx.beginPath();
      ctx.arc((b * 60) % w, (b * 38) % h, 14 + (b % 4) * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4 Musical Falling Rhythm Lanes
    const laneW = w / 4;
    for (let l = 0; l < 4; l++) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(l * laneW, 0);
      ctx.lineTo(l * laneW, h);
      ctx.stroke();
    }

    // Hit Falling Black Tiles (Polished Obsidian Piano Tiles)
    const tiles = [
      [0, h * 0.45],
      [1, h * 0.18],
      [2, h * 0.65],
      [3, h * 0.32]
    ];
    tiles.forEach(([lane, ty]) => {
      const tileGrad = ctx.createLinearGradient(lane * laneW, ty, lane * laneW, ty + 85);
      tileGrad.addColorStop(0, '#1e293b');
      tileGrad.addColorStop(0.5, '#0f172a');
      tileGrad.addColorStop(1, '#020617');
      ctx.fillStyle = tileGrad;
      ctx.fillRect(lane * laneW + 4, ty, laneW - 8, 85);

      // Gold Glow Edge
      ctx.strokeStyle = '#d6a85f';
      ctx.lineWidth = 2;
      ctx.strokeRect(lane * laneW + 4, ty, laneW - 8, 85);
    });

    // Floating Golden Musical Notes (♪, ♫)
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 36px serif';
    ctx.fillText('♪', w * 0.22, h * 0.38);
    ctx.fillText('♫', w * 0.72, h * 0.26);
    ctx.fillText('♩', w * 0.85, h * 0.68);
  }

  // Generic Fallback Cover
  static drawCoverGeneric(ctx, w, h, id) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#d6a85f';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(id.toUpperCase().replace('-', ' '), w / 2, h / 2);
  }

  // =========================================================================
  // HELPER RENDERING METHODS (High-res vehicle, ball, and chess models)
  // =========================================================================

  static drawCinematicSportsCar(ctx, x, y, angle, scale = 1, bodyColor = '#d6a85f') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const w = 120;
    const h = 58;

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 4, -h / 2 - 2, w + 12, h + 8, 8);
    ctx.fill();

    // 4 Wide Racing Wheels with Alloy Rims
    const wheelW = 24;
    const wheelH = 11;
    [
      [-w / 2 + 18, -h / 2 - 4],
      [w / 2 - 24, -h / 2 - 4],
      [-w / 2 + 18, h / 2 - 7],
      [w / 2 - 24, h / 2 - 7]
    ].forEach(([wx, wy]) => {
      // Rubber tire
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(wx, wy, wheelW, wheelH, 3);
      ctx.fill();
      // Silver alloy rim
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx + 6, wy + 2, wheelW - 12, wheelH - 4);
    });

    // Sleek Aerodynamic Body Shell
    const carGrad = ctx.createLinearGradient(-w / 2, -h / 2, -w / 2, h / 2);
    carGrad.addColorStop(0, '#ffffff'); // Sun reflection on roof
    carGrad.addColorStop(0.2, bodyColor);
    carGrad.addColorStop(0.8, bodyColor);
    carGrad.addColorStop(1, '#090d16'); // Undercarriage shadow
    ctx.fillStyle = carGrad;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 14);
    ctx.fill();

    // Aerodynamic Hood Vents
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w / 2 - 32, -8, 16, 16);

    // Tinted Curved Glass Cockpit
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 24, -h / 2 + 8, 44, h - 16, 8);
    ctx.fill();

    // Specular Glass Reflection
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 30, -h / 2 + 12);
    ctx.lineTo(-w / 2 + 60, h / 2 - 12);
    ctx.stroke();

    // Rear Carbon Spoiler Wing
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-w / 2 - 10, -h / 2 + 2, 8, h - 4);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-w / 2 - 12, -h / 2 - 2, 4, h + 4);

    // Xenon Dual Headlights (Illuminating forward)
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w / 2 - 4, -h / 2 + 5, 6, 10);
    ctx.fillRect(w / 2 - 4, h / 2 - 15, 6, 10);

    // Headlight Light Cones Projecting Forward
    const coneGrad = ctx.createLinearGradient(w / 2, 0, w / 2 + 140, 0);
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(w / 2, -h / 2 + 10);
    ctx.lineTo(w / 2 + 140, -h / 2 - 25);
    ctx.lineTo(w / 2 + 140, -h / 2 + 45);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - 10);
    ctx.lineTo(w / 2 + 140, h / 2 - 45);
    ctx.lineTo(w / 2 + 140, h / 2 + 25);
    ctx.fill();

    // Red LED Rear Taillights
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-w / 2, -h / 2 + 6, 4, 8);
    ctx.fillRect(-w / 2, h / 2 - 14, 4, 8);

    ctx.restore();
  }

  static drawCinematicFootball(ctx, x, y, r = 32) {
    ctx.save();
    ctx.translate(x, y);

    // Ball Base Sphere with 3D Shading
    const ballGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.75, '#e2e8f0');
    ballGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Black Pentagons (Telstar Pattern)
    ctx.fillStyle = '#0f172a';
    // Center pentagon
    this.drawPentagon(ctx, 0, 0, r * 0.35);
    // Outer pentagons
    for (let p = 0; p < 5; p++) {
      const angle = (p * Math.PI * 2) / 5 - Math.PI / 2;
      const px = Math.cos(angle) * (r * 0.72);
      const py = Math.sin(angle) * (r * 0.72);
      this.drawPentagon(ctx, px, py, r * 0.28);
    }

    ctx.restore();
  }

  static drawPentagon(ctx, x, y, radius) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  static drawCinematicChessPiece(ctx, x, y, type = 'king', color = '#fffbeb', scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Piece Material Gradient
    const pGrad = ctx.createLinearGradient(-16, -40, 16, 20);
    pGrad.addColorStop(0, '#ffffff');
    pGrad.addColorStop(0.4, color);
    pGrad.addColorStop(1, color === '#fffbeb' ? '#cbd5e1' : '#1a0d05');
    ctx.fillStyle = pGrad;

    // Piece Base
    ctx.beginPath();
    ctx.roundRect(-20, 14, 40, 10, 4);
    ctx.roundRect(-16, 8, 32, 6, 2);
    ctx.fill();

    if (type === 'king') {
      // King Body & Collar
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.bezierCurveTo(-8, -15, -14, -25, -12, -32);
      ctx.lineTo(12, -32);
      ctx.bezierCurveTo(14, -25, 8, -15, 12, 8);
      ctx.closePath();
      ctx.fill();

      // Crown & Cross
      ctx.fillRect(-15, -36, 30, 4);
      ctx.fillRect(-2, -48, 4, 12);
      ctx.fillRect(-6, -44, 12, 4);
    } else if (type === 'queen') {
      // Queen Body
      ctx.beginPath();
      ctx.moveTo(-11, 8);
      ctx.bezierCurveTo(-7, -15, -12, -24, -10, -30);
      ctx.lineTo(10, -30);
      ctx.bezierCurveTo(12, -24, 7, -15, 11, 8);
      ctx.closePath();
      ctx.fill();

      // Coronet Ball
      ctx.beginPath();
      ctx.arc(0, -36, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'knight') {
      // Horse Head Silhouette
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-14, -10);
      ctx.lineTo(-24, -18); // Snout
      ctx.lineTo(-18, -26);
      ctx.lineTo(-10, -28); // Forehead
      ctx.lineTo(-6, -38); // Ear
      ctx.lineTo(4, -32);
      ctx.lineTo(14, -8); // Mane
      ctx.lineTo(12, 8);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  static drawGlossyBubble(ctx, x, y, r, color) {
    ctx.save();
    // Inner Glow
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, color);
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular Highlight Glare
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.35, r * 0.2, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
