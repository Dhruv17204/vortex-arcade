// Realistic Character & Vehicle Rendering Library
// Eliminates neon glowing boxes in favor of authentic human anatomy, skin tones, clothing, and realistic vehicles

export class CharacterRenderer {
  // 1. Realistic Human Street Fighter
  static drawHumanBrawler(ctx, x, y, facing, state, animTime, walkCycle, isEnemy = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    const isPunch = state === 'punch';
    const isKick = state === 'kick';
    const isBlock = state === 'block';
    const isWalk = state === 'walk';
    const isHit = state === 'hit';

    const breath = Math.sin(animTime * 3) * 1.8;
    const walkSwing = isWalk ? Math.sin(walkCycle) * 0.45 : 0;

    // Skin & Clothing Palette (Authentic Street Style)
    const skinTone = isEnemy ? '#d49b6a' : '#f2c18d';
    const skinShadow = isEnemy ? '#b07746' : '#d29b66';
    const hairColor = isEnemy ? '#171717' : '#451a03'; // Jet black or Chestnut brown
    const jacketColor = isEnemy ? '#b91c1c' : '#1e3a8a'; // Crimson Red or Navy Blue jacket
    const pantsColor = isEnemy ? '#18181b' : '#334155'; // Black tactical cargo or Slate denim

    // Natural Drop Shadow (No neon glow!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 52, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Back Arm (Under Torso)
    ctx.save();
    ctx.translate(-10, -18 + breath);
    ctx.rotate(isPunch ? 0.35 : -0.2 - walkSwing);
    // Sleeve
    ctx.fillStyle = jacketColor;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 18, 4);
    ctx.fill();
    // Bare Forearm
    ctx.fillStyle = skinTone;
    ctx.beginPath();
    ctx.roundRect(-4, 16, 8, 16, 3);
    ctx.fill();
    // Glove
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(-5, 26, 10, 10, 3);
    ctx.fill();
    ctx.restore();

    // 2. Back Leg & Sneaker
    ctx.save();
    ctx.translate(-8, 14);
    ctx.rotate(-walkSwing);
    // Pants
    ctx.fillStyle = pantsColor;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 28, 4);
    ctx.fill();
    // White/Black High-Top Sneaker
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-6, 26, 16, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, 26, 8, 4); // Toe cap
    ctx.restore();

    // 3. Torso & Bomber Jacket
    ctx.save();
    ctx.translate(0, -8 + breath);
    if (isHit) ctx.rotate(-0.18);

    // Inner White T-Shirt
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-10, -16, 20, 34, 4);
    ctx.fill();

    // Open Leather Bomber Jacket
    ctx.fillStyle = jacketColor;
    ctx.beginPath();
    ctx.roundRect(-16, -18, 10, 36, 4); // Left lapel
    ctx.roundRect(6, -18, 10, 36, 4);  // Right lapel
    ctx.fill();

    // Belt & Buckle
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-12, 16, 24, 5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-3, 16, 6, 5);
    ctx.restore();

    // 4. Human Head, Facial Features & Styled Hair
    ctx.save();
    ctx.translate(isHit ? -4 : 0, -36 + breath);

    // Neck
    ctx.fillStyle = skinShadow;
    ctx.fillRect(-5, 8, 10, 8);

    // Head / Face
    ctx.fillStyle = skinTone;
    ctx.beginPath();
    ctx.roundRect(-12, -14, 24, 24, 6);
    ctx.fill();

    // Ear
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.arc(-11, -2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Realistic Styled Hair (Pompadour / Undercut)
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.roundRect(-14, -18, 27, 10, 5);
    ctx.fill();
    // Bangs
    ctx.beginPath();
    ctx.arc(6, -12, 5, 0, Math.PI * 2);
    ctx.fill();

    // Facial Features: Eyebrows & Eyes with Pupils
    ctx.fillStyle = hairColor;
    ctx.fillRect(2, -7, 7, 2); // Eyebrow
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, -4, 6, 4); // Sclera
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(5, -4, 3, 4); // Pupil

    // Mouth / Expression
    ctx.fillStyle = isHit ? '#991b1b' : '#a16207';
    ctx.fillRect(2, 4, isHit ? 5 : 4, isHit ? 3 : 2);
    ctx.restore();

    // 5. Front Leg & Sneaker
    ctx.save();
    ctx.translate(6, 14);
    if (isKick) {
      ctx.rotate(-1.3); // High roundhouse kick extension!
    } else {
      ctx.rotate(walkSwing);
    }
    // Cargo Pants
    ctx.fillStyle = pantsColor;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 13, 30, 4);
    ctx.fill();
    // Side Cargo Pocket
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(2, 8, 6, 10);

    // High-Top Sneaker
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-6, 28, 18, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, 28, 8, 5); // Rubber sole & toe cap
    ctx.restore();

    // 6. Front Arm & Combat Fist
    ctx.save();
    ctx.translate(8, -18 + breath);
    if (isPunch) {
      // Full arm punch extension
      ctx.rotate(-0.05);
      // Sleeve
      ctx.fillStyle = jacketColor;
      ctx.fillRect(0, -6, 20, 12);
      // Muscular Forearm
      ctx.fillStyle = skinTone;
      ctx.fillRect(18, -5, 24, 10);
      // Clenched Fist with Fingerless Leather Glove
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.roundRect(40, -8, 16, 16, 4);
      ctx.fill();
      // Exposed Knuckles
      ctx.fillStyle = skinTone;
      ctx.fillRect(52, -6, 4, 12);
    } else if (isBlock) {
      // Defensive Cross Guard
      ctx.rotate(-0.85);
      ctx.fillStyle = jacketColor;
      ctx.fillRect(0, 0, 12, 22);
      ctx.fillStyle = skinTone;
      ctx.fillRect(0, 18, 10, 16);
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.roundRect(-2, 28, 14, 12, 3);
      ctx.fill();
    } else {
      // Natural Guard Stance
      ctx.rotate(0.35 + walkSwing);
      ctx.fillStyle = jacketColor;
      ctx.beginPath();
      ctx.roundRect(-4, 0, 12, 20, 4);
      ctx.fill();
      ctx.fillStyle = skinTone;
      ctx.fillRect(-3, 16, 9, 14);
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.roundRect(-4, 26, 12, 12, 3);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // 2. Realistic Top-Down Sports / Muscle Car
  static drawRealisticCar(ctx, x, y, angle, bodyColor, isPlayer = false, scale = 1.35) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const w = 54;
    const h = 28;

    // Natural Drop Shadow onto asphalt
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 5, 8);
    ctx.fill();

    // 4 Rubber Tires with Grooved Treads & Alloy Rims
    const wheels = [
      { x: -w / 2 + 8, y: -h / 2 - 3 },
      { x: w / 2 - 14, y: -h / 2 - 3 },
      { x: -w / 2 + 8, y: h / 2 - 2 },
      { x: w / 2 - 14, y: h / 2 - 2 }
    ];
    wheels.forEach(wh => {
      // Black tire rubber
      ctx.fillStyle = '#18181b';
      ctx.fillRect(wh.x, wh.y, 12, 5);
      // Silver alloy rim
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wh.x + 3, wh.y + 1, 6, 3);
    });

    // Metallic Chiseled Body with Car Paint Gradient
    const carGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    carGrad.addColorStop(0, '#0f172a');
    carGrad.addColorStop(0.3, bodyColor);
    carGrad.addColorStop(0.7, bodyColor);
    carGrad.addColorStop(1, '#ffffff');

    ctx.fillStyle = carGrad;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 6);
    ctx.fill();

    // Hood Air Scoops & Carbon Details
    ctx.fillStyle = '#18181b';
    ctx.fillRect(w / 2 - 16, -4, 8, 8);

    // Clear Tinted Glass Windshield with Driver Silhouette Inside
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 10, -h / 2 + 4, 18, h - 8, 3);
    ctx.fill();

    // Driver Helmet Silhouette inside
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-w / 2 + 16, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    // Glass Sun Reflection Glare
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 12, -h / 2 + 6);
    ctx.lineTo(-w / 2 + 24, h / 2 - 6);
    ctx.stroke();

    // Rear Spoiler
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-w / 2 - 4, -h / 2 + 2, 4, h - 4);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-w / 2 - 5, -h / 2, 2, h);

    // Front Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w / 2 - 2, -h / 2 + 2, 3, 5);
    ctx.fillRect(w / 2 - 2, h / 2 - 7, 3, 5);

    // Rear Red Taillights
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-w / 2, -h / 2 + 2, 2, 4);
    ctx.fillRect(-w / 2, h / 2 - 6, 2, 4);

    ctx.restore();
  }

  // 3. Realistic Military Combat Tank
  static drawMilitaryTank(ctx, x, y, angle, primaryColor, recoil = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const w = 42;
    const h = 30;

    // Soft Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 4);
    ctx.fill();

    // Caterpillar Treads with Road Wheels
    const treadH = 8;
    [-h / 2, h / 2 - treadH].forEach(ty => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-w / 2, ty, w, treadH);
      ctx.fillStyle = '#475569';
      for (let tx = -w / 2 + 4; tx < w / 2; tx += 7) {
        ctx.fillRect(tx, ty + 1, 4, treadH - 2);
      }
    });

    // Armored Camo / Steel Hull
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 3);
    ctx.fill();

    // Cast Steel Turret Dome
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    // Commander Hatch
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(-2, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Long Rifled Cannon with Recoil Spring
    ctx.fillStyle = '#64748b';
    ctx.fillRect(7 - recoil, -4, 22, 8); // Cannon barrel
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(26 - recoil, -5, 5, 10); // Muzzle brake

    ctx.restore();
  }

  // 4. Realistic Dirt Bike / Motocross Trials Bike & Rider
  static drawRealisticMotorcycle(ctx, x, y, angle, lean = 0, wheelSpin = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 32, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels (Spoked rims with knobby dirt tires)
    const drawWheel = (wx, wy) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(wheelSpin);
      // Knobby Tire
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      // Rim
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      // Hub
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      // Spokes
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
        ctx.moveTo(0, -10); ctx.lineTo(0, 10);
        ctx.stroke();
        ctx.rotate(Math.PI / 4);
      }
      ctx.restore();
    };

    drawWheel(-25, 12); // Rear
    drawWheel(25, 12);  // Front

    // Metal Frame, Swingarm & Exhaust
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-25, 12);
    ctx.lineTo(-5, 0);
    ctx.lineTo(15, -4);
    ctx.lineTo(25, 12);
    ctx.stroke();

    // Chrome Exhaust Pipe
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(-18, 2);
    ctx.lineTo(-24, -2);
    ctx.stroke();

    // Engine Block
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-8, -2, 14, 12, 2);
    ctx.fill();

    // Bike Body Plastics (Competition Orange)
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(12, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(-12, -1);
    ctx.closePath();
    ctx.fill();

    // Front Fender & Handlebars
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(28, -6);
    ctx.lineTo(16, -4);
    ctx.closePath();
    ctx.fill();

    // Rider (Human in Motocross Gear)
    ctx.save();
    ctx.translate(lean * 5, -8);
    ctx.rotate(lean * 0.2);

    // Torso / Jersey (Navy / Orange with Racing Number)
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(-8, -24, 14, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-6, -20, 10, 4);

    // Rider Helmet with Tinted Visor
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -32, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a'; // Goggles/Visor
    ctx.beginPath();
    ctx.roundRect(2, -34, 7, 5, 2);
    ctx.fill();

    // Rider Arms reaching to Handlebars
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, -20);
    ctx.lineTo(8, -14);
    ctx.lineTo(16, -10);
    ctx.stroke();

    // Rider Legs & Boots gripping pegs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-8, 2);
    ctx.lineTo(-2, 8);
    ctx.stroke();
    ctx.fillStyle = '#18181b'; // Motocross Boot
    ctx.fillRect(-4, 7, 7, 5);

    ctx.restore();
    ctx.restore();
  }

  // 5. Realistic Soccer Ball & Goalkeeper
  static drawSoccerBall(ctx, x, y, radius, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, radius + 2, radius * 0.8, radius * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sphere Gradient (3D Shading)
    const ballGrad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.1, 0, 0, radius);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.8, '#e2e8f0');
    ballGrad.addColorStop(1, '#94a3b8');

    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Black Pentagonal Leather Patches
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    // Center pentagon
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      const px = Math.cos(a) * (radius * 0.38);
      const py = Math.sin(a) * (radius * 0.38);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Seams to edge
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      const px = Math.cos(a) * (radius * 0.38);
      const py = Math.sin(a) * (radius * 0.38);
      const ex = Math.cos(a) * radius;
      const ey = Math.sin(a) * radius;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    ctx.restore();
  }

  static drawRealisticGoalkeeper(ctx, x, y, diveX, diveY, state = 'ready') {
    ctx.save();
    ctx.translate(x, y);

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(diveX * 0.5, 48, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(diveX, diveY);

    // Goalie Jersey (Vibrant Neon Volt / Yellow)
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.roundRect(-16, -26, 32, 38, 5);
    ctx.fill();

    // Goalie Shorts (Black)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-14, 12, 28, 18, 3);
    ctx.fill();

    // Head, Hair & Natural Facial Features
    ctx.fillStyle = '#f2c18d'; // Skin tone
    ctx.beginPath();
    ctx.roundRect(-8, -44, 16, 17, 4);
    ctx.fill();
    ctx.fillStyle = '#3e2723'; // Dark brown hair
    ctx.beginPath();
    ctx.roundRect(-9, -47, 18, 7, 3);
    ctx.fill();

    // Padded Goalkeeper Gloves
    const drawGlove = (gx, gy) => {
      ctx.fillStyle = '#f97316'; // Orange latex foam
      ctx.beginPath();
      ctx.roundRect(gx - 6, gy - 6, 12, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff'; // Palm grip
      ctx.fillRect(gx - 4, gy - 4, 8, 8);
    };

    if (state === 'dive-left') {
      ctx.rotate(-0.4);
      drawGlove(-32, -28);
      drawGlove(-26, -38);
    } else if (state === 'dive-right') {
      ctx.rotate(0.4);
      drawGlove(32, -28);
      drawGlove(26, -38);
    } else {
      // Ready stance (arms raised)
      drawGlove(-24, -14);
      drawGlove(24, -14);
    }

    // Goalie Athletic Cleats
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-12, 30, 8, 16);
    ctx.fillRect(4, 30, 8, 16);
    ctx.fillStyle = '#ef4444'; // Red cleats
    ctx.fillRect(-14, 44, 12, 6);
    ctx.fillRect(2, 44, 12, 6);

    ctx.restore();
  }

  // 6. Realistic Sniper Crosshair & Scope
  static drawSniperScope(ctx, cx, cy, w, h, zoom = 1) {
    ctx.save();

    // Dark Vignette outside scope lens
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(cx, cy, 180, 0, Math.PI * 2, true);
    ctx.fill();

    // Optical Glass Tint & Rim
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 180, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 172, 0, Math.PI * 2);
    ctx.stroke();

    // Mil-Dot Sniper Crosshairs
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 1.5;

    // Crosshair Lines
    ctx.beginPath();
    ctx.moveTo(cx - 170, cy); ctx.lineTo(cx + 170, cy);
    ctx.moveTo(cx, cy - 170); ctx.lineTo(cx, cy + 170);
    ctx.stroke();

    // Mil dots on lines
    ctx.fillStyle = '#ef4444';
    [-120, -80, -40, 40, 80, 120].forEach(offset => {
      ctx.beginPath();
      ctx.arc(cx + offset, cy, 2, 0, Math.PI * 2);
      ctx.arc(cx, cy + offset, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center Aiming Reticle
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // 7. Realistic Urban Civilian / Sniper Target
  static drawUrbanPerson(ctx, x, y, walkCycle = 0, isTarget = false, isAlert = false) {
    ctx.save();
    ctx.translate(x, y);

    // Natural shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 36, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const legSwing = Math.sin(walkCycle) * 0.35;

    // Legs & Slacks
    ctx.fillStyle = isTarget ? '#1e293b' : '#334155';
    // Back leg
    ctx.save();
    ctx.translate(-3, 10);
    ctx.rotate(-legSwing);
    ctx.fillRect(-3, 0, 6, 24);
    ctx.restore();
    // Front leg
    ctx.save();
    ctx.translate(3, 10);
    ctx.rotate(legSwing);
    ctx.fillRect(-3, 0, 6, 24);
    ctx.restore();

    // Leather Dress Shoes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-6 + legSwing * 10, 33, 8, 4);
    ctx.fillRect(2 - legSwing * 10, 33, 8, 4);

    // Trenchcoat / Business Suit Jacket
    ctx.fillStyle = isTarget ? '#b91c1c' : '#475569';
    ctx.beginPath();
    ctx.roundRect(-8, -14, 16, 25, 3);
    ctx.fill();

    // Tie & Collar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -14, 4, 5);
    ctx.fillStyle = isTarget ? '#fbbf24' : '#0284c7';
    ctx.fillRect(-1.5, -10, 3, 10);

    // Head, Hair & Natural Skin
    ctx.fillStyle = '#f2c18d';
    ctx.beginPath();
    ctx.roundRect(-6, -26, 12, 12, 3);
    ctx.fill();

    // Hair
    ctx.fillStyle = isTarget ? '#171717' : '#78350f';
    ctx.beginPath();
    ctx.roundRect(-7, -29, 14, 6, 2);
    ctx.fill();

    // Target Briefcase
    if (isTarget) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(8, -2, 8, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(11, -3, 2, 2);
    }

    ctx.restore();
  }

  // 8. Realistic Zombie Character
  static drawZombie(ctx, x, y, walkCycle = 0, isDamaged = false) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 36, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const limp = Math.sin(walkCycle) * 0.3;

    // Ragged Pants
    ctx.fillStyle = '#292524';
    ctx.fillRect(-6, 10, 5, 23);
    ctx.fillRect(1, 10, 5, 20);

    // Shambling Torso & Torn Shirt
    ctx.fillStyle = isDamaged ? '#7f1d1d' : '#3f3f46';
    ctx.beginPath();
    ctx.roundRect(-9, -14, 18, 25, 2);
    ctx.fill();

    // Shambling Arms reaching out forward
    ctx.fillStyle = '#84cc16'; // Pale decaying zombie skin
    ctx.beginPath();
    ctx.roundRect(4, -12, 18, 6, 2);
    ctx.roundRect(6, -4, 16, 6, 2);
    ctx.fill();

    // Zombie Head & Jaw
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.roundRect(-7, -27, 14, 13, 3);
    ctx.fill();

    // Hollow Red / White Eyes
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(1, -23, 3, 3);
    ctx.fillRect(5, -23, 2, 3);

    ctx.restore();
  }

  // 9. Realistic Staunton Chess Pieces (Maple & Walnut Wood)
  static drawChessPiece(ctx, x, y, type, isWhite = true, size = 38) {
    ctx.save();
    ctx.translate(x, y);

    const s = size / 40;
    ctx.scale(s, s);

    // Warm Maple Wood vs Dark Walnut Shading
    const woodGrad = ctx.createLinearGradient(-15, -25, 15, 15);
    if (isWhite) {
      woodGrad.addColorStop(0, '#fef3c7');
      woodGrad.addColorStop(0.5, '#fde68a');
      woodGrad.addColorStop(1, '#d97706');
    } else {
      woodGrad.addColorStop(0, '#451a03');
      woodGrad.addColorStop(0.5, '#291508');
      woodGrad.addColorStop(1, '#0c0a09');
    }

    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = isWhite ? '#b45309' : '#1c1917';
    ctx.lineWidth = 1.2;

    // Weighted Base Pedestal
    ctx.beginPath();
    ctx.roundRect(-15, 10, 30, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Stem / Torso
    ctx.beginPath();
    ctx.moveTo(-11, 10);
    ctx.lineTo(-6, -8);
    ctx.lineTo(6, -8);
    ctx.lineTo(11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head specific to Piece Type
    if (type === 'P' || type === 'p') {
      // Pawn Spherical Top
      ctx.beginPath();
      ctx.arc(0, -14, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'R' || type === 'r') {
      // Rook Castle Turret / Battlement
      ctx.fillRect(-9, -18, 18, 10);
      ctx.strokeRect(-9, -18, 18, 10);
      // Crenellations
      ctx.clearRect(-3, -18, 6, 4);
    } else if (type === 'N' || type === 'n') {
      // Knight Horse Mane & Muzzle
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(-8, -20);
      ctx.lineTo(4, -22);
      ctx.lineTo(10, -12);
      ctx.lineTo(2, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'B' || type === 'b') {
      // Bishop Slit Miter
      ctx.beginPath();
      ctx.ellipse(0, -14, 6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -24, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'Q' || type === 'q') {
      // Queen Coronet
      ctx.beginPath();
      ctx.moveTo(-9, -10);
      ctx.lineTo(-11, -22);
      ctx.lineTo(-4, -14);
      ctx.lineTo(0, -24);
      ctx.lineTo(4, -14);
      ctx.lineTo(11, -22);
      ctx.lineTo(9, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'K' || type === 'k') {
      // King Crown with Latin Cross
      ctx.beginPath();
      ctx.roundRect(-8, -18, 16, 10, 2);
      ctx.fill();
      ctx.stroke();
      // Cross
      ctx.fillRect(-1.5, -26, 3, 9);
      ctx.fillRect(-4.5, -23, 9, 3);
    }

    ctx.restore();
  }
}
