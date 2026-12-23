import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;
const GROUND_Y = 468;

const COMBO_BARKS = [
  "BAM! I AM VENGEANCE!",
  "POW! I AM THE NIGHT!",
  "KICK! MERCURY IS THE SEED OF ALL METALS!",
];

const REVEAL_LINES = [
  {
    speaker: "William Chaloner",
    text: "Alright! You win, Warden! Take it—take all of it! I clipped the silver coins, just spare my life!",
    pitch: 310,
    grab: false,
    chalonerExpr: "terrified",
    passBag: true,
    voice: "ch5_reveal_1.wav",
  },
  {
    speaker: "The Warden (Newton)",
    text: "Where is it.",
    pitch: 185,
    grab: true,
    zoom: true,
    chalonerExpr: "terrified",
    voice: "ch5_reveal_2.wav",
  },
  {
    speaker: "William Chaloner",
    text: "Where is what?! The printing plates? The counterfeit molds?! They're under the floorboards!",
    pitch: 325,
    grab: true,
    zoom: true,
    chalonerExpr: "confused",
    voice: "ch5_reveal_3.wav",
  },
  {
    speaker: "The Warden (Newton)",
    text: "DON'T PLAY DUMB WITH ME! THE FORMULA! HOW DID YOU TRANSMUTE BASE METALS INTO GOLD?! IS IT SULFUR?! RED LION EXTRACT?!",
    pitch: 170,
    grab: true,
    shake: 14,
    zoom: true,
    chalonerExpr: "terrified",
    voice: "ch5_reveal_4.wav",
  },
  {
    speaker: "William Chaloner",
    text: "...I'm a criminal, mate. I just melt down spoons and paint them yellow. What the hell are you talking about?",
    pitch: 280,
    grab: true,
    zoom: true,
    chalonerExpr: "bewildered",
    voice: "ch5_reveal_5.wav",
  },
];

export class Chapter5MintVigilante {
  constructor(ui, onNextChapter) {
    this.ui = ui;
    this.onNextChapter = onNextChapter;

    this.bgImg = new Image();
    this.bgImg.src = "assets/london_bg.jpg";
    this.warehouseImg = new Image();
    this.warehouseImg.src = "assets/london_warehouse.jpg";
    this.thugImg = new Image();
    this.thugImg.src = "assets/thug_body.svg";
    this.chalonerImg = new Image();
    this.chalonerImg.src = "assets/chaloner_body.svg";
    this.prismImg = new Image();
    this.prismImg.src = "assets/prism.svg";
    this.coinBagImg = new Image();
    this.coinBagImg.src = "assets/coin_bag.svg";

    // Pre-generate rain streaks
    this.rain = Array.from({ length: 48 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      len: 14 + Math.random() * 14,
      spd: 520 + Math.random() * 200,
    }));

    this.reset();
  }

  reset() {
    // "intro" -> "street1" -> "walk_to_boss" -> "boss" -> "reveal" -> "reveal_silence" -> "reveal_oh" -> "walk_off" -> "win" | "fail"
    this.phase = "intro";
    this.time = 0;
    this.shake = 0;
    this.lightningAlpha = 0;
    this.bannerTimer = 0;
    this.floatingTexts = [];
    this.particles = [];

    // Side-scrolling camera
    this.cameraX = 0;

    // Player (The Warden)
    this.player = {
      x: 220,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 3,
      maxHp: 3,
      attackTimer: 0,
      attackType: null, // "punch" | "kick"
      attackHitDone: false,
      prismCooldown: 0,
      invuln: 0,
      comboCount: 0,
      comboResetTimer: 0,
    };

    // Active controls (PC keyboard + Mobile on-screen buttons)
    this.moveLeft = false;
    this.moveRight = false;

    // Enemies, projectiles, comic barks
    this.enemies = [];
    this.prisms = [];
    this.coinBags = [];
    this.barks = []; // { x, y, text, life }

    // Boss & Reveal state
    this.chaloner = {
      x: 780,
      y: GROUND_Y,
      vx: -110,
      facing: -1,
      hp: 6,
      maxHp: 6,
      stunTimer: 0,
      throwTimer: 1.5,
      throwAnim: 0,
      attackTimer: 0,
      attackCooldown: 1.0,
      attackKind: "punch",
      hurtTimer: 0,
      kneeling: false,
    };
    this.revealIdx = 0;
    this.silenceTimer = 0;
    this.grabShake = 0;
    this.zoomFactor = 1;
    this.revealBag = { active: false, x: 650, y: GROUND_Y - 50, targetX: 505, heldByNewton: false, onGround: false };
    this.returnPauseTimer = 0;
    this.tiptoeAcc = 0;
    this.tiptoeStep = 0;

    // Multi-touch pointer tracking for Left/Right movement buttons
    this.movePointers = new Map();

    // On-screen mobile touch buttons
    this.buttons = [
      { id: "left", label: "◀", x: 52, y: H - 48, r: 28 },
      { id: "right", label: "▶", x: 122, y: H - 48, r: 28 },
      { id: "jump", label: "▲", x: 87, y: H - 108, r: 26 },
      { id: "punch", label: "PUNCH", x: W - 186, y: H - 48, r: 30, color: "#D96B66" },
      { id: "kick", label: "KICK", x: W - 114, y: H - 56, r: 30, color: "#E8AC38" },
      { id: "prism", label: "PRISM", x: W - 46, y: H - 94, r: 26, color: "#5BC0FF" },
    ];

    this._spawnStreetWave(1);
    sfx.speakBlip(185);
    this.ui.showDialogue(
      "The Warden (Newton)",
      "1696 London. Coin clippers & counterfeiters everywhere... Tonight, I am VENGEANCE.",
      { voice: "ch5_intro.wav" }
    );
  }

  _spawnStreetWave(wave) {
    this.enemies = [];
    // Spawn thugs from BOTH left and right sides to flank Newton!
    const spawns = wave === 1 ? [80, 780] : [65, 720, 860];
    for (let i = 0; i < spawns.length; i++) {
      this.enemies.push({
        x: spawns[i],
        y: GROUND_Y,
        vx: 0,
        facing: spawns[i] < 400 ? 1 : -1,
        hp: 3,
        stunTimer: 0,
        hurtTimer: 0,
        attackTimer: 0,
        attackKind: "punch",
        attackCooldown: 0.9 + i * 0.4,
        dead: false,
        deadTimer: 0,
        fallRot: 0,
      });
    }
    this.wave = wave;
  }

  _showBanner(text, duration = 2.8) {
    this.ui.showBanner(text);
    this.bannerTimer = duration;
  }

  _addBark(x, y, text) {
    this.barks.push({ x, y, text, life: 1.35 });
  }

  _spawnSparks(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 90 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 80,
        r: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  // Called by main.js keyboard & touch
  setKey(code, isDown) {
    if (code === "ArrowLeft" || code === "KeyA") this.moveLeft = isDown;
    if (code === "ArrowRight" || code === "KeyD") this.moveRight = isDown;
    if (isDown) {
      if (code === "ArrowUp" || code === "KeyW" || code === "Space") this._doJump();
      if (code === "KeyJ" || code === "KeyZ") this._doAttack("punch");
      if (code === "KeyK" || code === "KeyX") this._doAttack("kick");
      if (code === "KeyL" || code === "KeyC") this._doPrism();
    }
  }

  _doJump() {
    if ((this.phase === "street" || this.phase === "walk_to_boss" || this.phase === "boss") && this.player.y >= GROUND_Y - 2) {
      this.player.vy = -590;
      sfx.jump();
    }
  }

  _doAttack(type) {
    if (this.phase !== "street" && this.phase !== "boss") return;
    if (this.player.attackTimer > 0) return;
    this.player.attackType = type;
    this.player.attackTimer = type === "kick" ? 0.28 : 0.22;
    this.player.attackHitDone = false;
    sfx.swingWhoosh();
  }

  _doPrism() {
    if (this.phase !== "street" && this.phase !== "boss") return;
    if (this.player.prismCooldown > 0) return;
    this.player.prismCooldown = 1.1;
    this.prisms.push({
      x: this.player.x + this.player.facing * 26,
      y: this.player.y - 82,
      vx: this.player.facing * 520,
      rot: 0,
    });
    sfx.prismChime();
  }

  onPointerAdvance() {
    if (this.phase === "intro") {
      this.ui.hideDialogue();
      this.phase = "street";
      this._showBanner("WASD/ARROWS TO MOVE · J/K PUNCH & KICK · L GLASS PRISM", 4.0);
      return true;
    }
    if (this.phase === "reveal") {
      this.revealIdx++;
      if (this.revealIdx >= REVEAL_LINES.length) {
        this.ui.hideDialogue();
        this.phase = "reveal_silence";
        this.silenceTimer = 2.6; // 3-second deadpan silence!
        sfx.stopMusic();
        sfx.crickets();
        return true;
      }
      const line = REVEAL_LINES[this.revealIdx];
      if (line.shake) this.grabShake = line.shake;
      sfx.speakBlip(line.pitch);
      this.ui.showDialogue(line.speaker, line.text, { voice: line.voice });
      return true;
    }
    if (this.phase === "reveal_oh") {
      this.ui.hideDialogue();
      this.phase = "walk_off_bag";
      this.player.facing = 1;
      this.revealBag.heldByNewton = true;
      return true;
    }
    if (this.phase === "fail") {
      this.reset();
      return true;
    }
    if (this.phase === "win") {
      if (this.onNextChapter) {
        this.onNextChapter();
      } else {
        this.reset();
      }
      return true;
    }
    return false;
  }

  onPointerDown(cx, cy, pointerId = "mouse") {
    if (this.phase !== "street" && this.phase !== "walk_to_boss" && this.phase !== "boss") return;
    for (const b of this.buttons) {
      if (Math.hypot(cx - b.x, cy - b.y) <= b.r + 10) {
        if (b.id === "left") {
          this.movePointers.set(pointerId, "left");
          this.moveLeft = true;
        }
        if (b.id === "right") {
          this.movePointers.set(pointerId, "right");
          this.moveRight = true;
        }
        if (b.id === "jump") this._doJump();
        if (b.id === "punch") this._doAttack("punch");
        if (b.id === "kick") this._doAttack("kick");
        if (b.id === "prism") this._doPrism();
        return;
      }
    }
  }

  onPointerMove() {}

  onPointerUp(cx, cy, pointerId) {
    if (pointerId !== undefined && this.movePointers.size > 0) {
      this.movePointers.delete(pointerId);
      let leftHeld = false;
      let rightHeld = false;
      for (const dir of this.movePointers.values()) {
        if (dir === "left") leftHeld = true;
        if (dir === "right") rightHeld = true;
      }
      this.moveLeft = leftHeld;
      this.moveRight = rightHeld;
      return;
    }
    this.movePointers.clear();
    this.moveLeft = false;
    this.moveRight = false;
  }

  setPointerY() {}
  nudgeNewton() {}

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.grabShake > 0) this.grabShake = Math.max(0, this.grabShake - dt * 24);
    if (this.lightningAlpha > 0) this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.2);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.ui.hideBanner();
    }

    // Rain animation
    for (const r of this.rain) {
      r.x -= r.spd * 0.25 * dt;
      r.y += r.spd * dt;
      if (r.y > H) {
        r.y = -20;
        r.x = Math.random() * (W + 120);
      }
    }

    for (let i = this.barks.length - 1; i >= 0; i--) {
      this.barks[i].y -= dt * 24;
      this.barks[i].life -= dt;
      if (this.barks[i].life <= 0) this.barks.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += 640 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // --- Reveal Deadpan Silence -> "...Oh." -> Walk Off With Bag -> Return Bag -> Tiptoe Away ---
    if (this.phase === "reveal_silence") {
      this.silenceTimer -= dt;
      if (this.silenceTimer <= 0) {
        this.phase = "reveal_oh";
        sfx.speakBlip(210);
        this.ui.showDialogue("The Warden (Newton)", "...Oh.", { voice: "ch5_oh.wav" });
      }
      return;
    }

    if (this.phase === "walk_off_bag") {
      this.zoomFactor += (1 - this.zoomFactor) * Math.min(1, dt * 6);
      this.player.x += dt * 105; // cartoonishly slow sneaky tiptoe!
      this.tiptoeAcc += dt;
      if (this.tiptoeAcc >= 0.125) {
        this.tiptoeAcc -= 0.125;
        sfx.tiptoePluck(this.tiptoeStep++);
      }
      this.revealBag.x = this.player.x + 26;
      this.revealBag.y = GROUND_Y - 82;
      if (this.player.x >= W + 90) {
        this.phase = "return_pause";
        this.returnPauseTimer = 0.5;
      }
      return;
    }

    if (this.phase === "return_pause") {
      this.returnPauseTimer -= dt;
      if (this.returnPauseTimer <= 0) {
        this.phase = "return_bag";
        this.player.facing = -1;
        this.player.x = W + 85;
      }
      return;
    }

    if (this.phase === "return_bag") {
      this.player.x -= dt * 105; // tiptoes back in behind Chaloner
      this.tiptoeAcc += dt;
      if (this.tiptoeAcc >= 0.125) {
        this.tiptoeAcc -= 0.125;
        sfx.tiptoePluck(this.tiptoeStep++);
      }
      this.revealBag.x = this.player.x - 26;
      this.revealBag.y = GROUND_Y - 82;
      if (this.player.x <= 755) {
        this.player.x = 755;
        this.phase = "bend_drop";
        this.returnPauseTimer = 0.55;
      }
      return;
    }

    if (this.phase === "bend_drop") {
      // Bends over to gently place the bag behind Chaloner (a little too far!)
      this.returnPauseTimer -= dt;
      const t = 1 - Math.max(0, this.returnPauseTimer) / 0.55;
      this.revealBag.heldByNewton = false;
      this.revealBag.onGround = true;
      this.revealBag.x = 720;
      this.revealBag.y = GROUND_Y - 82 + t * 60;
      if (this.returnPauseTimer <= 0) {
        this.revealBag.y = GROUND_Y - 22;
        this.phase = "nudge_foot";
        this.returnPauseTimer = 0.75;
        sfx.paperSnap();
      }
      return;
    }

    if (this.phase === "nudge_foot") {
      // Quietly nudges/slides the bag closer to Chaloner with his leg!
      this.returnPauseTimer -= dt;
      const t = 1 - Math.max(0, this.returnPauseTimer) / 0.75;
      this.revealBag.x = 720 - t * 55;
      if (this.returnPauseTimer <= 0) {
        this.revealBag.x = 665;
        this.phase = "tiptoe_off";
        this.player.facing = 1;
      }
      return;
    }

    if (this.phase === "tiptoe_off") {
      // Cartoonishly slow tiptoe exit!
      this.player.x += dt * 100;
      this.tiptoeAcc += dt;
      if (this.tiptoeAcc >= 0.125) {
        this.tiptoeAcc -= 0.125;
        sfx.tiptoePluck(this.tiptoeStep++);
      }
      if (this.player.x >= W + 90) {
        this.phase = "win";
        sfx.victory();
        this.ui.showDialogue("The Warden", "The Warden's work here is done.", { manual: true, voice: "ch5_win.wav" });
        progress.unlockAchievement("ch5_win");
      }
      return;
    }

    if (this.phase === "reveal") {
      if (this.chaloner.hurtTimer > 0) this.chaloner.hurtTimer = Math.max(0, this.chaloner.hurtTimer - dt);
      const targetZoom = REVEAL_LINES[this.revealIdx]?.zoom ? 1.24 : 1;
      this.zoomFactor += (targetZoom - this.zoomFactor) * Math.min(1, dt * 6);
      // Smoothly slide the coin pouch from behind Chaloner into Newton's hand on line 0!
      if (this.revealBag.active && !this.revealBag.heldByNewton && !this.revealBag.onGround) {
        this.revealBag.x += (this.revealBag.targetX - this.revealBag.x) * Math.min(1, dt * 5);
        if (Math.abs(this.revealBag.x - this.revealBag.targetX) < 6) {
          this.revealBag.heldByNewton = true;
        }
      }
      return;
    }

    if (this.phase === "boss_enter") {
      this.player.x += dt * 260;
      if (this.player.x >= 180) {
        this.player.x = 180;
        this.phase = "boss";
        this._showBanner("BOSS: WILLIAM CHALONER! JUMP COINS & DROP-KICK HIM!", 3.6);
      }
      return;
    }

    if (this.phase !== "street" && this.phase !== "walk_to_boss" && this.phase !== "boss") return;

    // --- Player Movement & Combat ---
    const p = this.player;
    if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
    if (p.prismCooldown > 0) p.prismCooldown = Math.max(0, p.prismCooldown - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboCount = 0;
    }

    const moveDir = (this.moveRight ? 1 : 0) - (this.moveLeft ? 1 : 0);
    if (moveDir !== 0) p.facing = moveDir;
    p.vx = moveDir * 290;
    p.x += p.vx * dt;

    // Walk off right edge of London street -> clean cut into Mint Warehouse!
    if (this.phase === "walk_to_boss") {
      p.x = Math.max(60, p.x);
      if (p.x >= W + 65) {
        this.cameraX = W;
        this.enemies = [];
        this.player.x = -60;
        this.chaloner.x = 810;
        this.phase = "boss_enter";
      }
    } else {
      p.x = Math.max(60, Math.min(W - 60, p.x));
    }

    p.vy += 1550 * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y;
      p.vy = 0;
    }

    // Check Melee Hitbox (Punch / Kick)
    if (p.attackTimer > 0.08 && !p.attackHitDone) {
      const reach = p.attackType === "kick" ? 95 : 78;
      const hitX = p.x + p.facing * (reach * 0.6);

      if (this.phase === "street") {
        for (const e of this.enemies) {
          if (!e.dead && Math.abs(e.x - hitX) < 62 && Math.abs(e.y - p.y) < 70) {
            p.attackHitDone = true;
            this._hitEnemy(e, p.attackType === "kick" ? 2 : 1);
            break;
          }
        }
      } else if (this.phase === "boss") {
        const ch = this.chaloner;
        if (Math.abs(ch.x - hitX) < 68 && Math.abs(ch.y - p.y) < 75) {
          p.attackHitDone = true;
          this._hitChaloner(p.attackType === "kick" ? 2 : 1);
        }
      }
    }

    // Update Thrown Glass Prisms
    for (let i = this.prisms.length - 1; i >= 0; i--) {
      const pr = this.prisms[i];
      pr.x += pr.vx * dt;
      pr.rot += dt * 14;

      let hit = false;
      if (this.phase === "street") {
        for (const e of this.enemies) {
          if (!e.dead && Math.abs(pr.x - e.x) < 42 && Math.abs(pr.y - (e.y - 80)) < 75) {
            e.stunTimer = 1.8;
            this._hitEnemy(e, 1);
            this._spawnSparks(pr.x, pr.y, "#74EBD5", 14);
            hit = true;
            break;
          }
        }
      } else if (this.phase === "boss") {
        if (Math.abs(pr.x - this.chaloner.x) < 48 && Math.abs(pr.y - (this.chaloner.y - 80)) < 75) {
          this.chaloner.stunTimer = 1.6;
          this._hitChaloner(1);
          this._spawnSparks(pr.x, pr.y, "#74EBD5", 14);
          hit = true;
        }
      }

      if (hit || pr.x < -40 || pr.x > W + 40) {
        this.prisms.splice(i, 1);
      }
    }

    // --- Street Wave Enemies AI & Knockout Fade-Out ---
    if (this.phase === "street" || this.phase === "walk_to_boss") {
      let aliveCount = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.hurtTimer > 0) e.hurtTimer = Math.max(0, e.hurtTimer - dt);
        if (e.attackTimer > 0) e.attackTimer = Math.max(0, e.attackTimer - dt);

        if (e.dead) {
          e.fallRot = Math.min(Math.PI / 2, e.fallRot + dt * 6);
          e.deadTimer -= dt;
          if (e.deadTimer <= 0) {
            this.enemies.splice(i, 1);
          }
          continue;
        }
        aliveCount++;
        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          continue;
        }

        const dx = p.x - e.x;
        if (Math.abs(dx) > 6) e.facing = Math.sign(dx);
        if (Math.abs(dx) > 84) {
          e.x += Math.sign(dx) * 105 * dt;
        } else {
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 1.25;
            e.attackTimer = 0.45;
            e.attackKind = Math.random() < 0.5 ? "punch" : "kick";
            this._damagePlayer(e.facing);
          }
        }
      }

      if (this.phase === "street" && aliveCount === 0) {
        if (this.wave === 1) {
          this._spawnStreetWave(2);
          this._showBanner("MORE COUNTERFEITERS! KEEP GOING!", 2.4);
        } else {
          this.phase = "walk_to_boss";
          this._showBanner("WALK RIGHT → TO THE COUNTERFEIT WAREHOUSE!", 3.4);
        }
      }
    }

    // --- Boss Fight: William Chaloner (throws coin bags + punches/kicks at close range!) ---
    if (this.phase === "boss") {
      const ch = this.chaloner;
      if (ch.hurtTimer > 0) ch.hurtTimer = Math.max(0, ch.hurtTimer - dt);
      if (ch.throwAnim > 0) ch.throwAnim = Math.max(0, ch.throwAnim - dt);
      if (ch.attackTimer > 0) ch.attackTimer = Math.max(0, ch.attackTimer - dt);
      if (ch.attackCooldown > 0) ch.attackCooldown = Math.max(0, ch.attackCooldown - dt);

      if (ch.stunTimer > 0) {
        ch.stunTimer -= dt;
      } else {
        const dx = p.x - ch.x;
        ch.facing = dx >= 0 ? 1 : -1;

        if (Math.abs(dx) < 82 && ch.attackCooldown <= 0) {
          // Close-range boss punch or kick!
          ch.attackCooldown = 1.3;
          ch.attackTimer = 0.4;
          ch.attackKind = Math.random() < 0.5 ? "punch" : "kick";
          this._damagePlayer(ch.facing);
        } else {
          ch.x += ch.vx * dt;
          if (ch.x < 140) ch.vx = 135;
          if (ch.x > 840) ch.vx = -135;

          ch.throwTimer -= dt;
          if (ch.throwTimer <= 0) {
            ch.throwTimer = 1.9;
            ch.throwAnim = 0.3;
            this.coinBags.push({
              x: ch.x + ch.facing * 24,
              y: GROUND_Y - 24,
              vx: ch.facing * 340,
              rot: 0,
            });
            sfx.wallBounce();
          }
        }
      }

      // Rolling bags of fake silver coins
      for (let i = this.coinBags.length - 1; i >= 0; i--) {
        const b = this.coinBags[i];
        b.x += b.vx * dt;
        b.rot += dt * 10 * Math.sign(b.vx || -1);
        if (Math.abs(b.x - p.x) < 36 && p.y > GROUND_Y - 42) {
          this._damagePlayer(Math.sign(b.vx || -1));
          this.coinBags.splice(i, 1);
          continue;
        }
        if (b.x < -50 || b.x > W + 50) this.coinBags.splice(i, 1);
      }
    }
  }

  _hitEnemy(e, dmg) {
    e.hp -= dmg;
    e.hurtTimer = 0.2;
    e.x += this.player.facing * 24;
    this.shake = 8;
    sfx.punchHit(dmg > 1);
    this._spawnSparks(e.x, e.y - 80, "#F4C542", 10);
    this._maybePlayHitBark();

    // 3-Hit Combo Barks!
    const bark = COMBO_BARKS[this.player.comboCount % COMBO_BARKS.length];
    this.player.comboCount++;
    this.player.comboResetTimer = 2.2;
    this._addBark(this.player.x, this.player.y - 175, bark);

    if (e.hp <= 0) {
      e.dead = true;
      e.deadTimer = 1.15;
      e.hurtTimer = 0;
    }
  }

  _hitChaloner(dmg) {
    const ch = this.chaloner;
    ch.hp = Math.max(0, ch.hp - dmg);
    ch.hurtTimer = 0.22;
    this.shake = 10;
    sfx.punchHit(dmg > 1);
    this._spawnSparks(ch.x, ch.y - 80, "#F4C542", 12);
    this._maybePlayHitBark();

    const bark = COMBO_BARKS[this.player.comboCount % COMBO_BARKS.length];
    this.player.comboCount++;
    this.player.comboResetTimer = 2.2;
    this._addBark(this.player.x, this.player.y - 175, bark);

    if (ch.hp <= 0) {
      // Trigger dramatic reveal cutscene & reset player combat/invuln state cleanly!
      this.coinBags = [];
      this.prisms = [];
      this.phase = "reveal";
      this.revealIdx = 0;
      this.lightningAlpha = 0.85;
      this.shake = 14;
      ch.kneeling = true;
      ch.hurtTimer = 0;
      ch.x = 610;
      ch.facing = -1;
      this.player.x = 470;
      this.player.y = GROUND_Y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.invuln = 0;
      this.player.attackTimer = 0;
      this.player.attackType = null;
      this.player.facing = 1;
      this.revealBag = { active: true, x: 645, y: GROUND_Y - 54, targetX: 505, heldByNewton: false, onGround: false };
      sfx.gavelRigged();
      this.ui.showDialogue(REVEAL_LINES[0].speaker, REVEAL_LINES[0].text, { voice: REVEAL_LINES[0].voice });
    }
  }

  _maybePlayHitBark() {
    if (sfx.isVoicePlaying()) return;
    const now = this.time || 0;
    if (now - (this._lastVoiceBark || -10) >= 4.2 && Math.random() < 0.18) {
      this._lastVoiceBark = now;
      const line = Math.random() < 0.55 ? "ch5_bark_vengeance.wav" : "ch5_bark_mercury.wav";
      sfx.playVoice(line);
      return;
    }
    if (now - (this._lastGrunt || -10) >= 1.0 && Math.random() < 0.55) {
      this._lastGrunt = now;
      sfx.playVoice(Math.random() < 0.5 ? "ch5_grunt_1.wav" : "ch5_grunt_2.wav", { volume: 0.8 });
    }
  }

  _damagePlayer(knockDir) {
    const p = this.player;
    if (p.invuln > 0) return;
    p.hp = Math.max(0, p.hp - 1);
    p.invuln = 1.0;
    p.x = Math.max(60, Math.min(W - 60, p.x + knockDir * 40));
    this.shake = 10;
    sfx.scoreBad();
    this._addBark(p.x, p.y - 165, "OOF!");
    if (!sfx.isVoicePlaying() && Math.random() < 0.5 && (this.time || 0) - (this._lastHurtBark || -10) >= 2.2) {
      this._lastHurtBark = this.time || 0;
      sfx.playVoice(Math.random() < 0.5 ? "ch5_hurt_wig.wav" : "ch5_hurt_treason.wav");
    }

    if (p.hp <= 0) {
      this.phase = "fail";
      this.ui.showDialogue("Counterfeiters Win", "The Warden got overwhelmed!", { manual: true });
      progress.unlockAchievement("ch5_fail");
    }
  }

  _drawMirrorTiledBg(ctx) {
    // Clean single-frame cut: Street 1 (london_bg.jpg) vs Mint Warehouse (london_warehouse.jpg)
    const useWarehouse = this.cameraX >= W;
    const img = useWarehouse ? this.warehouseImg : this.bgImg;
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#181C24";
      ctx.fillRect(0, 0, W, H);
    }
  }

  _drawEnemyLimbs(ctx, { walking = false, attackTimer = 0, attackKind = "punch", throwAnim = 0, kneeling = false, phaseOffset = 0 } = {}) {
    // Draws animated stickman legs & arms matching thug_body / chaloner_body (facing left by default!)
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, -2, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111111";
    ctx.fillStyle = "#111111";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // --- Legs ---
    if (!kneeling && attackTimer > 0 && attackKind === "kick") {
      // Back standing leg + front high kick straight left!
      ctx.beginPath();
      ctx.moveTo(14, -46);
      ctx.lineTo(16, -4);
      ctx.moveTo(-12, -46);
      ctx.lineTo(-76, -64);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(14, -3, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.ellipse(-80, -65, 8, 3.8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (kneeling) {
      ctx.beginPath();
      ctx.moveTo(-10, -46);
      ctx.lineTo(-14, -6);
      ctx.moveTo(14, -46);
      ctx.lineTo(18, -6);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-16, -4, 7, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(16, -4, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const stride = walking ? Math.sin(this.time * 12 + phaseOffset) : 0;
      for (const dir of [-1, 1]) {
        const s = stride * dir;
        const hipX = dir === -1 ? -10 : 14;
        const kneeX = hipX + s * 13;
        const kneeY = -24 - Math.abs(s) * 4;
        const footX = kneeX + s * 9;
        const footY = -4 - Math.max(0, s) * 8;
        ctx.beginPath();
        ctx.moveTo(hipX, -46);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(footX - 3, footY, 7, 3, -s * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- Arms ---
    const armSwing = walking ? Math.sin(this.time * 12 + phaseOffset) * 14 : 0;
    if (throwAnim > 0) {
      // Throw arm whipping forward left!
      ctx.beginPath();
      ctx.moveTo(-22, -88);
      ctx.lineTo(-78, -98);
      ctx.moveTo(22, -88);
      ctx.quadraticCurveTo(38, -72, 24, -60);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-80, -98, 6.5, 0, Math.PI * 2);
      ctx.arc(24, -60, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (attackTimer > 0 && attackKind === "punch") {
      // Front fist snapping straight left, back arm pulled back!
      ctx.beginPath();
      ctx.moveTo(-22, -88);
      ctx.lineTo(-88, -92);
      ctx.moveTo(22, -88);
      ctx.quadraticCurveTo(42, -74, 28, -58);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-92, -92, 8.5, 0, Math.PI * 2);
      ctx.arc(28, -58, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Brawler guard / walking arm swing
      ctx.beginPath();
      ctx.moveTo(-22, -88);
      ctx.quadraticCurveTo(-44, -74, -36 - armSwing * 0.5, -88);
      ctx.moveTo(22, -88);
      ctx.quadraticCurveTo(40, -70, 26 + armSwing * 0.5, -58);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-36 - armSwing * 0.5, -88, 6.5, 0, Math.PI * 2);
      ctx.arc(26 + armSwing * 0.5, -58, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawChalonerExpression(ctx, expr) {
    // Exact coordinates in Chaloner's head (eyes at x=-17, +4, y=-134; mouth at x=-6, y=-116)
    ctx.save();
    const activeVoice = sfx.getActiveVoiceName();
    const chalonerTalking =
      activeVoice === "ch5_reveal_1.wav" ||
      activeVoice === "ch5_reveal_3.wav" ||
      activeVoice === "ch5_reveal_5.wav";
    const chalonerFlap = chalonerTalking && Math.sin(performance.now() * 0.015) > 0;
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, -2, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111111";
    ctx.fillStyle = "#111111";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (expr === "smug") {
      ctx.beginPath();
      ctx.ellipse(-17, -134, 3.2, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(4, -134, 3.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-23, -145);
      ctx.quadraticCurveTo(-17, -151, -11, -145);
      ctx.moveTo(-1, -143);
      ctx.lineTo(11, -146);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-19, -118);
      ctx.quadraticCurveTo(-5, -110, 9, -121);
      ctx.stroke();
    } else if (expr === "terrified") {
      ctx.beginPath();
      ctx.ellipse(-17, -134, 4, 5.2, 0, 0, Math.PI * 2);
      ctx.ellipse(4, -134, 4, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-23, -144);
      ctx.lineTo(-12, -148);
      ctx.moveTo(-1, -148);
      ctx.lineTo(10, -144);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(-6, -116, chalonerFlap ? 10 : 5, chalonerFlap ? 7 : 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === "confused") {
      ctx.beginPath();
      ctx.arc(-17, -134, 3.2, 0, Math.PI * 2);
      ctx.arc(4, -134, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-23, -144);
      ctx.lineTo(-12, -142);
      ctx.moveTo(-1, -146);
      ctx.quadraticCurveTo(4, -152, 11, -145);
      ctx.moveTo(-14, -117);
      ctx.quadraticCurveTo(-6, -120, 2, -115);
      ctx.stroke();
    } else if (expr === "bewildered") {
      ctx.beginPath();
      ctx.arc(-17, -134, 2.8, 0, Math.PI * 2);
      ctx.arc(4, -134, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-23, -143);
      ctx.lineTo(-12, -143);
      ctx.moveTo(-1, -145);
      ctx.lineTo(10, -145);
      ctx.moveTo(-14, -116);
      ctx.lineTo(2, -116);
      ctx.stroke();
    }
    if (chalonerFlap && expr !== "terrified") {
      ctx.fillStyle = "#111111";
      ctx.beginPath();
      ctx.ellipse(-6, -116, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawHUD(ctx) {
    // Player HP Pill placed cleanly below the top-right mute button (never collides with chapter tabs)
    ctx.fillStyle = "rgba(22, 22, 29, 0.88)";
    ctx.beginPath();
    ctx.roundRect(W - 168, 58, 152, 34, 999);
    ctx.fill();
    ctx.fillStyle = "#F9F4E6";
    ctx.font = "700 10px 'Architects Daughter', cursive";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("WARDEN HP", W - 154, 69);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.roundRect(W - 156, 78, 128, 7, 999);
    ctx.fill();
    ctx.fillStyle = "#E8AC38";
    ctx.beginPath();
    ctx.roundRect(W - 156, 78, Math.max(0, (128 * this.player.hp) / this.player.maxHp), 7, 999);
    ctx.fill();

    // Boss HP Bar
    if (this.phase === "boss") {
      ctx.fillStyle = "rgba(22, 22, 29, 0.9)";
      ctx.beginPath();
      ctx.roundRect(W / 2 - 150, 56, 300, 26, 999);
      ctx.fill();
      ctx.fillStyle = "#B82925";
      ctx.beginPath();
      ctx.roundRect(W / 2 - 142, 62, Math.max(0, (284 * this.chaloner.hp) / this.chaloner.maxHp), 14, 999);
      ctx.fill();
      ctx.fillStyle = "#F9F4E6";
      ctx.font = "700 10.5px 'Architects Daughter', cursive";
      ctx.textAlign = "center";
      ctx.fillText("WILLIAM CHALONER", W / 2, 69);
    }

    // Touch controls overlay during combat
    if (this.phase === "street" || this.phase === "walk_to_boss" || this.phase === "boss") {
      for (const b of this.buttons) {
        ctx.save();
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = b.color || "#16161d";
        ctx.strokeStyle = "#F9F4E6";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = b.color ? "#16161d" : "#F9F4E6";
        ctx.font = b.label.length > 2 ? "700 10.5px 'Architects Daughter', cursive" : "700 16px 'Architects Daughter', cursive";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, b.x, b.y + 1);
        ctx.restore();
      }
    }
  }

  render(ctx) {
    // Always clear full canvas first so zoomed edges never smear raindrops!
    ctx.fillStyle = "#181C24";
    ctx.fillRect(0, 0, W, H);

    const p = this.player;
    ctx.save();
    const totalShake = this.shake + this.grabShake;
    if (totalShake > 0) {
      ctx.translate((Math.random() - 0.5) * totalShake, (Math.random() - 0.5) * totalShake);
    }

    // Reveal zoom anchored near bottom so london_bg.jpg always fills 0..540 cleanly
    if (this.zoomFactor > 1.01) {
      ctx.translate(W / 2, H * 0.72);
      ctx.scale(this.zoomFactor, this.zoomFactor);
      ctx.translate(-540, -H * 0.72);
    }

    // --- Mirror-Tiled 1690s London Gotham Street ---
    this._drawMirrorTiledBg(ctx);

    // --- Street Thugs (real animated limbs + XO knockout eyes!) ---
    for (let idx = 0; idx < this.enemies.length; idx++) {
      const e = this.enemies[idx];
      ctx.save();
      const lunge = e.attackTimer > 0 ? Math.sin((e.attackTimer / 0.45) * Math.PI) * 14 * e.facing : 0;
      ctx.translate(e.x + lunge, e.y + 15);
      ctx.scale(-e.facing * 1.38, 1.38); // thug_body.svg faces left by default; match Newton's scale
      if (e.dead) {
        ctx.rotate(e.fallRot);
        if (e.deadTimer < 0.4) ctx.globalAlpha = Math.max(0, e.deadTimer / 0.4);
      } else if (e.hurtTimer > 0) {
        ctx.globalAlpha = 0.65;
      }

      const isWalking = !e.dead && !e.stunTimer && Math.abs(p.x - e.x) > 84;
      this._drawEnemyLimbs(ctx, {
        walking: isWalking,
        attackTimer: e.dead ? 0 : e.attackTimer,
        attackKind: e.attackKind,
        phaseOffset: idx * 1.7,
      });

      if (this.thugImg.complete) {
        ctx.drawImage(this.thugImg, -72, -195, 144, 198);
      }
      if (e.dead) {
        // Cartoon X O knockout eyes over thug's face!
        ctx.fillStyle = "#F9CEAA";
        ctx.beginPath();
        ctx.ellipse(-3, -124, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        // Left X eye
        ctx.beginPath();
        ctx.moveTo(-16, -129);
        ctx.lineTo(-8, -121);
        ctx.moveTo(-8, -129);
        ctx.lineTo(-16, -121);
        ctx.stroke();
        // Right O eye
        ctx.beginPath();
        ctx.arc(9, -125, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      if (!e.dead && e.stunTimer > 0) {
        ctx.save();
        ctx.fillStyle = "#74EBD5";
        ctx.font = "700 14px 'Comic Neue', cursive";
        ctx.textAlign = "center";
        ctx.fillText("★ BLINDED ★", e.x, e.y - 245);
        ctx.restore();
      }
    }

    // --- Boss: William Chaloner ---
    const isRevealStage =
      this.phase === "reveal" ||
      this.phase === "reveal_silence" ||
      this.phase === "reveal_oh" ||
      this.phase === "walk_off_bag" ||
      this.phase === "return_pause" ||
      this.phase === "return_bag" ||
      this.phase === "bend_drop" ||
      this.phase === "nudge_foot" ||
      this.phase === "tiptoe_off" ||
      this.phase === "win";

    if (this.phase === "boss_enter" || this.phase === "boss" || isRevealStage) {
      const ch = this.chaloner;
      ctx.save();
      const throwTilt = ch.throwAnim > 0 ? Math.sin((ch.throwAnim / 0.3) * Math.PI) * -0.14 : 0;
      ctx.translate(ch.x, ch.y + 15);
      ctx.scale(-ch.facing * 1.35, 1.35); // chaloner_body.svg faces left by default; match Newton's scale
      ctx.rotate(throwTilt);
      if (ch.kneeling) ctx.scale(1, 0.8);
      if (ch.hurtTimer > 0) ctx.globalAlpha = 0.6;

      this._drawEnemyLimbs(ctx, {
        walking: this.phase === "boss" && ch.stunTimer <= 0 && ch.attackTimer <= 0,
        attackTimer: isRevealStage ? 0 : ch.attackTimer,
        attackKind: ch.attackKind,
        throwAnim: isRevealStage ? 0 : ch.throwAnim,
        kneeling: ch.kneeling,
      });

      if (this.chalonerImg.complete) {
        ctx.drawImage(this.chalonerImg, -78, -205, 156, 212);
      }
      const expr = isRevealStage
        ? this.phase === "reveal"
          ? REVEAL_LINES[this.revealIdx]?.chalonerExpr || "terrified"
          : "bewildered"
        : "smug";
      this._drawChalonerExpression(ctx, expr);
      ctx.restore();
    }

    // --- Rolling Coin Bags ---
    for (const b of this.coinBags) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      if (this.coinBagImg.complete) {
        ctx.drawImage(this.coinBagImg, -26, -34, 52, 68);
      }
      ctx.restore();
    }

    // --- Flying Glass Prisms ---
    for (const pr of this.prisms) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.rot);
      if (this.prismImg.complete) {
        ctx.drawImage(this.prismImg, -24, -30, 48, 60);
      }
      ctx.restore();
    }

    // --- The Warden (Batman Newton) ---
    const isGrabbing =
      (this.phase === "reveal" && REVEAL_LINES[this.revealIdx]?.grab) ||
      this.phase === "reveal_silence";
    const isWalking = Math.abs(p.vx) > 10 || this.phase === "boss_enter";
    const isTiptoe =
      this.phase === "walk_off_bag" ||
      this.phase === "return_bag" ||
      this.phase === "tiptoe_off";
    const isBending = this.phase === "bend_drop";
    const isNudging = this.phase === "nudge_foot" && this.returnPauseTimer < 0.55;

    const armPose = isGrabbing || isBending
      ? "grab"
      : p.attackTimer > 0 && p.attackType === "punch"
      ? "punch"
      : isTiptoe
      ? "tiptoe"
      : isWalking
      ? "running"
      : "idle";

    // Grounded shadow (stays on GROUND_Y while Newton jumps)
    const jumpHeight = Math.max(0, GROUND_Y - p.y);
    const shadowScale = Math.max(0.45, 1 - jumpHeight / 260);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.42 * shadowScale).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, GROUND_Y + 22, 42 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    if (!isRevealStage && p.invuln > 0 && Math.floor(this.time * 16) % 2 === 0) ctx.globalAlpha = 0.5;
    drawPuppet(ctx, {
      x: p.x,
      y: p.y - 79,
      scale: 1.25,
      facing: p.facing,
      character: "newton",
      warden: true,
      kickPose: (p.attackTimer > 0 && p.attackType === "kick") || isNudging,
      running: isWalking,
      tiptoe: isTiptoe,
      leanAngle: isBending ? 0.34 : isTiptoe ? 0.1 : 0,
      armPose,
      showShadow: false,
      time: this.time,
    });
    ctx.restore();

    // --- Reveal Coin Pouch (slid from Chaloner -> held by Newton -> set back down!) ---
    if (isRevealStage && this.revealBag.active && this.coinBagImg.complete) {
      let bx = this.revealBag.x;
      let by = this.revealBag.y;
      if (this.revealBag.heldByNewton) {
        bx = p.x + p.facing * 28;
        by = p.y - 79;
      }
      ctx.drawImage(this.coinBagImg, bx - 26, by - 34, 52, 68);
    }

    // --- Sparks ---
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- Comic-Book Combo Barks ---
    for (const b of this.barks) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life * 1.4);
      ctx.font = "17px 'Luckiest Guy', cursive";
      const tw = ctx.measureText(b.text).width + 24;
      ctx.fillStyle = "#FFDE59";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(b.x - tw / 2, b.y - 18, tw, 36, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.text, b.x, b.y);
      ctx.restore();
    }

    // --- Falling Diagonal Rain ---
    ctx.strokeStyle = "rgba(200, 225, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const r of this.rain) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.25, r.y + r.len);
    }
    ctx.stroke();

    // --- Dramatic Lightning Flash ---
    if (this.lightningAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.lightningAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();

    // Draw HUD unzoomed on top
    this._drawHUD(ctx);
  }
}
