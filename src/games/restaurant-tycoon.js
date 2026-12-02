// Restaurant Tycoon - Culinary Diner Management Simulation with 30 Levels
export class RestaurantTycoon {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.score = 0;
    this.cash = 0;
    this.currentLevel = 1;
    this.reputation = 100;

    // Kitchen Stations & Assembly
    this.grillState = 'empty'; // 'empty', 'cooking', 'ready', 'burnt'
    this.grillTimer = 0;
    this.assembledBurger = { bun: false, patty: false, lettuce: false };
    this.drinkPoured = false;

    // Customers queue (up to 3)
    this.customers = [];
    this.orderTimer = 0;

    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return 'Click Patty: Grill on Stove | Click Bun / Lettuce: Assemble | Click Drink: Pour Soda | Click Customer: Serve Order';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.resetKitchen();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.reputation = 100;
    this.resetKitchen();
  }

  resetKitchen() {
    this.customers = [];
    this.grillState = 'empty';
    this.grillTimer = 0;
    this.assembledBurger = { bun: false, patty: false, lettuce: false };
    this.drinkPoured = false;
    this.spawnCustomer();
  }

  spawnCustomer() {
    if (this.customers.length < 3) {
      const needsBurger = true;
      const needsDrink = Math.random() < 0.5 + this.currentLevel * 0.01;
      this.customers.push({
        patience: 100,
        needsBurger,
        needsDrink,
        x: 260 + this.customers.length * 160,
        y: 140
      });
    }
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('click', this.handleClick);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('click', this.handleClick);
    }
    this.listenersAttached = false;
  }

  handleClick(e) {
    if (!this.running) return;

    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // 1. Grill Stove Station (X: 200, Y: 320, W: 110, H: 80)
    if (mx >= 200 && mx <= 310 && my >= 320 && my <= 400) {
      if (this.grillState === 'empty') {
        this.grillState = 'cooking';
        this.grillTimer = 80;
        if (this.sound) this.sound.click();
      } else if (this.grillState === 'ready') {
        // Collect cooked patty to assembly plate
        this.grillState = 'empty';
        this.assembledBurger.patty = true;
        if (this.sound) this.sound.score();
      } else if (this.grillState === 'burnt') {
        // Trash burnt patty
        this.grillState = 'empty';
        if (this.sound) this.sound.impact();
      }
      return;
    }

    // 2. Bun Bin (X: 340, Y: 320, W: 80, H: 80)
    if (mx >= 340 && mx <= 420 && my >= 320 && my <= 400) {
      this.assembledBurger.bun = true;
      if (this.sound) this.sound.click();
      return;
    }

    // 3. Lettuce Bin (X: 440, Y: 320, W: 80, H: 80)
    if (mx >= 440 && mx <= 520 && my >= 320 && my <= 400) {
      this.assembledBurger.lettuce = true;
      if (this.sound) this.sound.click();
      return;
    }

    // 4. Soda Dispenser (X: 680, Y: 300, W: 80, H: 100)
    if (mx >= 680 && mx <= 760 && my >= 300 && my <= 400) {
      this.drinkPoured = true;
      if (this.sound) this.sound.pour();
      return;
    }

    // 5. Serve Customer (Click on customer in queue)
    for (let i = 0; i < this.customers.length; i++) {
      const c = this.customers[i];
      if (mx >= c.x - 50 && mx <= c.x + 50 && my >= c.y - 40 && my <= c.y + 40) {
        this.tryServeCustomer(i);
        return;
      }
    }
  }

  tryServeCustomer(idx) {
    const c = this.customers[idx];
    const hasBurger = this.assembledBurger.bun && this.assembledBurger.patty;
    const hasDrink = this.drinkPoured;

    if (c.needsBurger && !hasBurger) return;
    if (c.needsDrink && !hasDrink) return;

    // Successful order serve!
    this.customers.splice(idx, 1);
    this.score += 500;
    this.cash += 25;
    this.assembledBurger = { bun: false, patty: false, lettuce: false };
    if (c.needsDrink) this.drinkPoured = false;

    if (this.sound) this.sound.levelUp();
    if (this.onScore) this.onScore(this.score);
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.cash = 0;
    this.reputation = 100;
    this.resetKitchen();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Grill timer
    if (this.grillState === 'cooking') {
      this.grillTimer--;
      if (this.grillTimer <= 0) {
        this.grillState = 'ready';
        this.grillTimer = 140; // Burnt timer
      }
    } else if (this.grillState === 'ready') {
      this.grillTimer--;
      if (this.grillTimer <= 0) {
        this.grillState = 'burnt';
      }
    }

    // Customer patience
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      c.patience -= 0.12 + this.currentLevel * 0.008;

      if (c.patience <= 0) {
        // Customer stormed out!
        this.customers.splice(i, 1);
        this.reputation -= 20;
        if (this.sound) this.sound.impact();

        if (this.reputation <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }
    }

    // Spawn new customer on timer
    this.orderTimer++;
    if (this.orderTimer > 180) {
      this.orderTimer = 0;
      this.spawnCustomer();
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Kitchen Diner Interior
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Diner Counter Wall & Floor
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(100, 240, w - 200, 260);
    ctx.fillStyle = '#334155';
    ctx.fillRect(100, 230, w - 200, 14);

    // Draw Customers waiting in line
    this.customers.forEach(c => {
      ctx.save();
      ctx.translate(c.x, c.y);

      // Customer Head & Torso
      ctx.fillStyle = '#d6a85f';
      ctx.beginPath();
      ctx.arc(0, -10, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.roundRect(-16, 6, 32, 28, 4);
      ctx.fill();

      // Patience Bar
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-24, -36, 48, 6);
      ctx.fillStyle = c.patience > 40 ? '#10b981' : '#ef4444';
      ctx.fillRect(-24, -36, 48 * (c.patience / 100), 6);

      // Order Bubble
      ctx.fillStyle = '#ffffff';
      ctx.roundRect(-30, 40, 60, 24, 4);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px monospace';
      ctx.fillText(c.needsDrink ? '🍔 + 🥤' : '🍔', -22, 56);
      ctx.restore();
    });

    // 1. Grill Stove Station
    ctx.fillStyle = '#0a0d14';
    ctx.roundRect(200, 320, 110, 80, 6);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('STOVE GRILL', 215, 340);

    if (this.grillState === 'cooking') {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(255, 370, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.grillState === 'ready') {
      ctx.fillStyle = '#78350f'; // Cooked brown patty
      ctx.beginPath();
      ctx.arc(255, 370, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.fillText('READY!', 240, 395);
    } else if (this.grillState === 'burnt') {
      ctx.fillStyle = '#171717'; // Burnt black
      ctx.beginPath();
      ctx.arc(255, 370, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillText('BURNT!', 240, 395);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('CLICK TO COOK', 215, 375);
    }

    // 2. Bun Bin
    ctx.fillStyle = '#fde68a';
    ctx.roundRect(340, 320, 80, 80, 6);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('BUN BIN', 355, 365);

    // 3. Lettuce Bin
    ctx.fillStyle = '#86efac';
    ctx.roundRect(440, 320, 80, 80, 6);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('LETTUCE', 455, 365);

    // 4. Burger Prep Plate
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(580, 360, 32, 0, Math.PI * 2);
    ctx.fill();

    if (this.assembledBurger.bun) {
      ctx.fillStyle = '#d97706';
      ctx.roundRect(560, 370, 40, 8, 3);
      ctx.fill();
    }
    if (this.assembledBurger.patty) {
      ctx.fillStyle = '#78350f';
      ctx.roundRect(560, 360, 40, 8, 2);
      ctx.fill();
    }
    if (this.assembledBurger.lettuce) {
      ctx.fillStyle = '#22c55e';
      ctx.roundRect(558, 352, 44, 6, 2);
      ctx.fill();
    }

    // 5. Soda Dispenser
    ctx.fillStyle = '#0284c7';
    ctx.roundRect(680, 300, 80, 100, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SODA', 705, 340);
    if (this.drinkPoured) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(705, 360, 30, 35);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('POURED', 695, 380);
    }

    // HUD (Reputation, Cash, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: RESTAURANT TYCOON`, 24, 45);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`REVENUE: $${this.cash}`, 24, 75);

    ctx.fillStyle = this.reputation > 40 ? '#10b981' : '#ef4444';
    ctx.fillText(`REPUTATION: ${Math.round(this.reputation)}%`, 24, 105);
  }

  loop() {
    if (!this.running) return;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  }

  destroy() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.detachListeners();
  }
}
