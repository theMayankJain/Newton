import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;
const GROUND_Y = 468;
const CHASE_DURATION = 14.5;
const MAX_TUMBLES = 2;

// Deterministic chase schedule: 2.0s clean sprint, then 6 crates + 5 high-jump apples!
const CHASE_EVENTS = [
  { t: 2.0, type: "crate" },
  { t: 3.0, type: "apple" },
  { t: 4.1, type: "crate" },
  { t: 5.1, type: "apple" },
  { t: 6.2, type: "crate" },
  { t: 7.2, type: "apple" },
  { t: 8.3, type: "crate" },
  { t: 9.3, type: "apple" },
  { t: 10.4, type: "crate" },
  { t: 11.4, type: "apple" },
  { t: 12.5, type: "crate" },
];

export class Chapter4AppleIncident {
  constructor(ui, onNextChapter) {
    this.ui = ui;
    this.onNextChapter = onNextChapter;

    this.skyImg = new Image();
    this.skyImg.src = "assets/sky_hills.svg";
    this.groundImg = new Image();
    this.groundImg.src = "assets/ground_path.svg";
    this.treeImg = new Image();
    this.treeImg.src = "assets/apple_tree.svg";

    this.hookeBodyImg = new Image();
    this.hookeBodyImg.src = "assets/hooke_body.svg";
    this.slingshotImg = new Image();
    this.slingshotImg.src = "assets/slingshot.svg";
    this.appleImg = new Image();
    this.appleImg.src = "assets/apple.svg";
    this.crateImg = new Image();
    this.crateImg.src = "assets/crate.svg";
    this.diaryImg = new Image();
    this.diaryImg.src = "assets/diary.svg";
    this.goldBookImg = new Image();
    this.goldBookImg.src = "assets/gold_book.svg";

    this.reset();
  }

  reset() {
    // "intro_sit" -> "intro_read" -> "intro_fall" -> "intro_bonk_pause" -> "intro_idea" -> "intro_stand" -> "intro_walkoff" -> "ambush_walk" -> "ambush_throw" -> "chase" -> "slingshot" -> "win" | "fail_escape" | "fail"
    this.phase = "intro_sit";
    this.time = 0;
    this.shake = 0;
    this.scrollX = 0;
    this.bannerTimer = 0;
    this.floatingTexts = [];
    this.particles = [];

    this.introAppleY = 205;
    this.introNewtonX = 342;
    this.introWaitTimer = 0;
    this.standProgress = 0; // 0 = sitting, 1 = standing
    this.newtonExpr = "angry";
    this.failReason = "";

    // Ambush cutscene state
    this.ambushNewtonX = 150;
    this.ambushHookeX = 830;
    this.ambushHookeFacing = -1;
    this.ambushApple = null;
    this.ambushTimer = 0;

    // Chase state
    this.chaseTimer = 0;
    this.chaseNewtonX = 220;
    this.newtonY = GROUND_Y;
    this.newtonVy = 0;
    this.tumbles = 0;
    this.tumbleTimer = 0;
    this.tumbleRot = 0;

    this.hookeX = 680; // starts closer so tumbles visibly push him away!
    this.hookeY = GROUND_Y;
    this.hookeVy = 0;

    // Slingshot enter state
    this.enterNewtonX = -60;

    this.ammo = 1; // 1 base apple + 5 chase apples = max 6
    this.obstacles = [];
    this.collectibles = [];
    this.nextEventIdx = 0;

    // Slingshot state
    this.aiming = false;
    this.forkLeft = { x: 180, y: 355 };
    this.forkRight = { x: 220, y: 353 };
    this.slingOrigin = { x: 200, y: 354 };
    this.pullPos = { ...this.slingOrigin };
    this.projectiles = [];
    this.crates = [];
    this.hookeHP = 3; // 3 hits to KO
    this.hookeKnocked = false;
    this.hookeFallRot = 0;

    // Win petty crate-sliding choreography
    this.winStage = "run_off"; // "run_off" -> "slide_in" -> "yoink_pause" -> "flee"
    this.winNewtonX = 126;
    this.winNewtonFacing = 1;
    this.pettyCrateX = W + 100;
    this.winPauseTimer = 0;
    this.diaryTaken = false;
    this.pettyCover = false;
    this.endDialogueShown = false;

    sfx.speakBlip(235);
    sfx.stopMusic();
    sfx.playAmbience("birds.mp3", 0.35);
    this.ui.showDialogue("Newton", "Ugh... Robert Hooke! Stealing all the spotlight... I hate that guy.", { voice: "ch4_intro.wav" });
  }

  _showBanner(text, duration = 2.8) {
    this.ui.showBanner(text);
    this.bannerTimer = duration;
  }

  _addFloat(x, y, text, color = "#F9F4E6") {
    this.floatingTexts.push({ x, y, text, color, life: 1.4 });
  }

  _spawnDebris(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 200;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        r: 4 + Math.random() * 5,
        color,
        life: 0.55 + Math.random() * 0.3,
      });
    }
  }

  _setupSlingshotFort() {
    this.phase = "slingshot_enter";
    this.enterNewtonX = -60;
    this.newtonExpr = "smug";
    this.projectiles = [];
    this.hookeHP = 3;
    this.hookeKnocked = false;
    this.hookeFallRot = 0;
    this.hookeX = 725; // moved left so knocked-over gag is cleanly centered in view!
    this.pettyCover = false;
    // Flush-stacked 2-column fort shifted left (515 & 605)
    this.crates = [
      { x: 515, y: GROUND_Y - 32, w: 72, h: 62, vx: 0, vy: 0, rot: 0, dead: false },
      { x: 515, y: GROUND_Y - 94, w: 72, h: 62, vx: 0, vy: 0, rot: 0, dead: false },
      { x: 605, y: GROUND_Y - 32, w: 72, h: 62, vx: 0, vy: 0, rot: 0, dead: false },
      { x: 605, y: GROUND_Y - 94, w: 72, h: 62, vx: 0, vy: 0, rot: 0, dead: false },
      { x: 605, y: GROUND_Y - 156, w: 72, h: 62, vx: 0, vy: 0, rot: 0, dead: false },
    ];
  }

  onPointerAdvance() {
    if (this.phase === "intro_sit") {
      this.ui.hideDialogue();
      this.phase = "intro_read";
      this.introWaitTimer = 3.6; // chill reading pause before apple drops!
      this.newtonExpr = "deadpan";
      return true;
    }
    if (this.phase === "intro_idea") {
      this.ui.hideDialogue();
      // Smoothly stand up from sitting before walking off-screen!
      this.phase = "intro_stand";
      this.standProgress = 0;
      this.newtonExpr = "smug";
      this.introNewtonX = 342;
      return true;
    }
    if (this.phase === "fail") {
      sfx.stopAmbience();
      this.reset();
      return true;
    }
    if (this.phase === "win") {
      sfx.stopAmbience();
      if (!this.endDialogueShown) return true;
      if (this.onNextChapter) {
        this.onNextChapter();
      } else {
        this.reset();
      }
      return true;
    }
    return false;
  }

  onPointerDown(cx, cy) {
    if (this.phase === "chase") {
      if (this.newtonY >= GROUND_Y - 2) {
        this.newtonVy = -660;
        sfx.jump();
      }
      return;
    }
    if (this.phase === "slingshot" && this.ammo > 0) {
      if (Math.hypot(cx - this.slingOrigin.x, cy - this.slingOrigin.y) < 130 || cx < 340) {
        this.aiming = true;
        this.pullPos = { x: cx, y: cy };
      }
    }
  }

  onPointerMove(cx, cy) {
    if (this.phase === "slingshot" && this.aiming) {
      const dx = cx - this.slingOrigin.x;
      const dy = cy - this.slingOrigin.y;
      const maxPull = 115;
      const d = Math.hypot(dx, dy);
      if (d > maxPull) {
        this.pullPos = {
          x: this.slingOrigin.x + (dx / d) * maxPull,
          y: this.slingOrigin.y + (dy / d) * maxPull,
        };
      } else {
        this.pullPos = { x: cx, y: cy };
      }
    }
  }

  onPointerUp() {
    if (this.phase === "slingshot" && this.aiming) {
      this.aiming = false;
      const dx = this.slingOrigin.x - this.pullPos.x;
      const dy = this.slingOrigin.y - this.pullPos.y;
      if (Math.hypot(dx, dy) > 18 && this.ammo > 0) {
        this.ammo--;
        this.projectiles.push({
          x: this.pullPos.x,
          y: this.pullPos.y,
          vx: dx * 7.6,
          vy: dy * 7.6,
          rot: 0,
          r: 20,
        });
        sfx.twang();
      }
      this.pullPos = { ...this.slingOrigin };
    }
  }

  setPointerY() {}
  nudgeNewton() {}

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.ui.hideBanner();
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= dt * 34;
      f.life -= dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += 680 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // --- Intro Reading Pause (3.6s chill before apple drops) ---
    if (this.phase === "intro_read") {
      this.introWaitTimer -= dt;
      if (this.introWaitTimer <= 0) {
        this.phase = "intro_fall";
      }
      return;
    }

    // --- Intro Apple Drop ---
    if (this.phase === "intro_fall") {
      this.introAppleY += dt * 520;
      if (this.introAppleY >= 332) {
        this.introAppleY = 332;
        this.phase = "intro_bonk_pause";
        this.introWaitTimer = 0.55; // 0.55s shock beat before dialogue pops up!
        this.newtonExpr = "panic";
        this.shake = 12;
        sfx.thwack();
        this._addFloat(340, 285, "*BONK!*", "#D93832");
      }
      return;
    }

    if (this.phase === "intro_bonk_pause") {
      this.introWaitTimer -= dt;
      if (this.introWaitTimer <= 0) {
        this.phase = "intro_idea";
        this.ui.showDialogue("Newton", "That gives me an idea.", { voice: "ch4_idea.wav" });
      }
      return;
    }

    // --- Intro Smooth Sit -> Stand ---
    if (this.phase === "intro_stand") {
      this.standProgress = Math.min(1, this.standProgress + dt * 2.8);
      if (this.standProgress >= 1) {
        this.phase = "intro_walkoff";
      }
      return;
    }

    // --- Intro Stand Up & Walk Off-Screen ---
    if (this.phase === "intro_walkoff") {
      this.introNewtonX += dt * 210;
      if (this.introNewtonX >= W + 70) {
        this.phase = "ambush_walk";
        this.newtonExpr = "smug";
        this.ambushNewtonX = 140;
        this.ambushHookeX = 820;
        this.ambushHookeFacing = -1;
      }
      return;
    }

    // --- Ambush Cutscene: Walking casually toward each other, then WHIP! ---
    if (this.phase === "ambush_walk") {
      this.ambushNewtonX += dt * 95;
      this.ambushHookeX -= dt * 85;
      if (this.ambushNewtonX >= 280) {
        this.phase = "ambush_throw";
        this.ambushTimer = 0;
        this.newtonExpr = "angry";
        this.ambushApple = {
          x: this.ambushNewtonX + 26,
          y: GROUND_Y - 88,
          vx: 760,
          vy: -130,
          hit: false,
        };
        sfx.thwack();
      }
      return;
    }

    if (this.phase === "ambush_throw") {
      this.ambushTimer += dt;
      if (this.ambushApple && !this.ambushApple.hit) {
        this.ambushApple.vy += 420 * dt;
        this.ambushApple.x += this.ambushApple.vx * dt;
        this.ambushApple.y += this.ambushApple.vy * dt;
        if (this.ambushApple.x >= this.ambushHookeX - 28) {
          this.ambushApple.hit = true;
          this.ambushHookeFacing = 1; // spins around!
          this.shake = 10;
          sfx.bonk();
          this._spawnDebris(this.ambushHookeX, GROUND_Y - 85, "#D93832", 10);
          this._addFloat(this.ambushHookeX, GROUND_Y - 145, "ACK!!", "#D93832");
        }
      } else {
        // Hooke bolts to the right!
        sfx.stopAmbience();
        sfx.playVoice("ch4_hooke_bolt.wav");
        sfx.playMusic("jaunty_gumption.mp3", 0.22);
        this.ambushHookeX += dt * 420;
        if (this.ambushHookeX >= 680) {
          this.phase = "chase";
          this.hookeX = 680;
          this._showBanner("JUMP FOR APPLES · DON'T FALL BEHIND!", 3.4);
        }
      }
      return;
    }

    // --- Phase 1: Parallax Chase ---
    if (this.phase === "chase") {
      const speed = this.tumbleTimer > 0 ? 220 : 390;
      if (this.tumbleTimer > 0) {
        this.tumbleTimer = Math.max(0, this.tumbleTimer - dt);
        this.tumbleRot += dt * 13;
      } else {
        this.tumbleRot = 0;
      }

      this.scrollX += speed * dt;
      this.chaseTimer += dt;

      this.newtonVy += 1550 * dt;
      this.newtonY += this.newtonVy * dt;
      if (this.newtonY >= GROUND_Y) {
        this.newtonY = GROUND_Y;
        this.newtonVy = 0;
      }

      this.hookeVy += 1550 * dt;
      this.hookeY += this.hookeVy * dt;
      if (this.hookeY >= GROUND_Y) {
        this.hookeY = GROUND_Y;
        this.hookeVy = 0;
      }

      // Guaranteed 6 crates + 5 high-jump apples after 2.0s clean sprint!
      while (this.nextEventIdx < CHASE_EVENTS.length && this.chaseTimer >= CHASE_EVENTS[this.nextEventIdx].t) {
        const ev = CHASE_EVENTS[this.nextEventIdx++];
        if (ev.type === "crate") {
          this.obstacles.push({ x: W + 40, y: GROUND_Y - 34, w: 68, h: 68, hit: false, hookeJumped: false });
        } else {
          this.collectibles.push({ x: W + 40, y: GROUND_Y - 222, r: 22, taken: false });
        }
      }

      // Smoothly advance Hooke's position if Newton tumbled once (visual distance!)
      const targetHookeX = this.tumbles === 0 ? 680 : 825;
      this.hookeX += (targetHookeX - this.hookeX) * Math.min(1, dt * 3.5);

      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        o.x -= speed * dt;

        if (!o.hookeJumped && o.x < this.hookeX + 75 && o.x > this.hookeX - 20 && this.hookeY >= GROUND_Y - 2) {
          o.hookeJumped = true;
          this.hookeVy = -600;
        }

        if (!o.hit && Math.abs(o.x - 220) < 42 && this.newtonY > GROUND_Y - 58) {
          o.hit = true;
          this.tumbles++;
          this.tumbleTimer = 0.55;
          this.tumbleRot = 0;
          this.newtonVy = -260;
          this.shake = 10;
          sfx.scoreBad();
          this._addFloat(220, this.newtonY - 120, "OOF!", "#FF7675");

          if (this.tumbles >= MAX_TUMBLES) {
            // Escape directly from the chase scene!
            this.escapeFrom = "chase";
            this.phase = "fail_escape";
            this.failReason = "You tumbled twice and Hooke outran you!";
            sfx.scoreBad();
            return;
          }
        }
        if (o.x < -60) this.obstacles.splice(i, 1);
      }

      for (let i = this.collectibles.length - 1; i >= 0; i--) {
        const a = this.collectibles[i];
        a.x -= speed * dt;
        if (!a.taken && Math.abs(a.x - 220) < 48 && Math.abs(a.y - (this.newtonY - 105)) < 68) {
          a.taken = true;
          this.ammo++;
          sfx.powerup();
          this._addFloat(a.x, a.y - 20, "+1 AMMO!", "#F4C542");
          this.collectibles.splice(i, 1);
          continue;
        }
        if (a.x < -50) this.collectibles.splice(i, 1);
      }

      if (this.chaseTimer >= CHASE_DURATION) {
        this.phase = "chase_exit";
        this.chaseNewtonX = 220;
      }
      return;
    }

    // --- Smooth Exit from Chase -> Enter Slingshot Scene ---
    if (this.phase === "chase_exit") {
      this.newtonVy += 1550 * dt;
      this.newtonY = Math.min(GROUND_Y, this.newtonY + this.newtonVy * dt);
      this.hookeVy += 1550 * dt;
      this.hookeY = Math.min(GROUND_Y, this.hookeY + this.hookeVy * dt);

      this.hookeX += dt * 440;
      this.chaseNewtonX += dt * 430;
      if (this.chaseNewtonX >= W + 90) {
        this._setupSlingshotFort();
      }
      return;
    }

    if (this.phase === "slingshot_enter") {
      this.enterNewtonX += dt * 260;
      if (this.enterNewtonX >= 126) {
        this.enterNewtonX = 126;
        this.phase = "slingshot";
        this._showBanner("LOB OVER THE FORT OR SMASH THE BASE!", 3.4);
      }
      return;
    }

    // --- Fail Escape Animation: Hooke visibly sprints off-screen from whichever scene! ---
    if (this.phase === "fail_escape") {
      if (this.escapeFrom === "chase") {
        this.scrollX += 220 * dt;
      }
      this.hookeX += dt * 460;
      this.hookeVy += 1550 * dt;
      this.hookeY = Math.min(GROUND_Y, this.hookeY + this.hookeVy * dt);
      if (this.hookeX > W + 90) {
        this.phase = "fail";
        const isChaseFail = this.failReason.includes("outran");
        this.ui.showDialogue("Hooke Escaped!", this.failReason, {
          manual: true,
          voice: isChaseFail ? "ch4_hooke_escape.wav" : undefined,
          keepVoice: !isChaseFail,
        });
      progress.unlockAchievement("ch4_fail");
      }
      return;
    }

    // --- Phase 2: Angry Birds Apple Slingshot ---
    if (this.phase === "slingshot" || this.phase === "win") {
      // Gravity collapse for stacked crates!
      for (const c of this.crates) {
        if (c.dead) {
          c.vy += 900 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vx * 0.015 * dt;
        } else {
          const maxY = GROUND_Y - 32;
          const supported =
            c.y >= maxY - 2 ||
            this.crates.some((other) => !other.dead && other !== c && Math.abs(other.x - c.x) < 35 && other.y > c.y && other.y - c.y < 66);
          if (!supported) {
            c.vy += 900 * dt;
            c.y = Math.min(maxY, c.y + c.vy * dt);
          } else {
            c.vy = 0;
          }
        }
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.vy += 880 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += dt * 9;

        // 1 apple bonks ONLY 1 crate and is consumed!
        let consumed = false;
        for (const c of this.crates) {
          if (!c.dead && Math.abs(p.x - c.x) < c.w * 0.55 && Math.abs(p.y - c.y) < c.h * 0.55) {
            c.dead = true;
            c.vx = 180 + Math.random() * 160;
            c.vy = -220 - Math.random() * 140;
            this.shake = 8;
            sfx.thwack();
            this._spawnDebris(c.x, c.y, "#8B5A3C", 10);
            this.projectiles.splice(i, 1);
            consumed = true;
            break;
          }
        }
        if (consumed) continue;

        if (!this.hookeKnocked && Math.abs(p.x - 725) < 62 && Math.abs(p.y - (GROUND_Y - 78)) < 88) {
          this.hookeHP--;
          this.shake = 12;
          sfx.scoreGood();
          this._spawnDebris(725, GROUND_Y - 75, "#D93832", 14);
          this.projectiles.splice(i, 1);

          if (this.hookeHP <= 0) {
            this.hookeKnocked = true;
            this.phase = "win";
            this.winStage = "run_off";
            this.winNewtonX = 126;
            this.winNewtonFacing = 1;
            this.pettyCrateX = W + 110;
            this.diaryTaken = false;
            this.endDialogueShown = false;
            sfx.victory();
            this._addFloat(725, GROUND_Y - 155, "K.O.!", "#F4C542");
          } else {
            this._addFloat(725, GROUND_Y - 150, "BONK!", "#D93832");
          }
          continue;
        }

        if (p.y > GROUND_Y + 30 || p.x > W + 40 || p.x < -40) {
          this.projectiles.splice(i, 1);
        }
      }

      // Out of ammo -> Hooke visibly runs away off-screen!
      if (this.phase === "slingshot" && this.ammo <= 0 && this.projectiles.length === 0 && !this.hookeKnocked) {
        this.escapeFrom = "slingshot";
        this.phase = "fail_escape";
        this.hookeX = 725;
        this.failReason = "Out of apples! Hooke got away!";
        sfx.scoreBad();
        this.newtonExpr = "angry";
        this._addFloat(725, GROUND_Y - 150, "SEE YA, NERD!", "#F4C542");
        sfx.playVoice("ch4_hooke_nerd.wav");
        return;
      }

      // --- Win Sequence (paced slower so the whole petty gag reads cleanly!) ---
      if (this.phase === "win") {
        this.hookeFallRot = Math.min(Math.PI / 2, this.hookeFallRot + dt * 4.5);
        if (this.winStage === "run_off") {
          this.winNewtonFacing = 1;
          this.winNewtonX += dt * 310;
          if (this.winNewtonX >= W + 90) {
            this.winStage = "slide_in";
            this.winNewtonFacing = -1;
            this.pettyCover = true;
            this.winNewtonX = W + 115;
            this.pettyCrateX = W + 55;
          }
        } else if (this.winStage === "slide_in") {
          // Hooke's fallen head sits around x = 845; slide crate right over x = 845!
          this.winNewtonX -= dt * 165;
          this.pettyCrateX -= dt * 165;
          if (this.pettyCrateX <= 845) {
            this.pettyCrateX = 845;
            this.winNewtonX = 905;
            this.winStage = "yoink_pause";
            this.winPauseTimer = 0.65;
            this.diaryTaken = true;
            sfx.powerup();
            this._addFloat(790, GROUND_Y - 135, "YOINK!", "#F4C542");
          }
        } else if (this.winStage === "yoink_pause") {
          this.winPauseTimer -= dt;
          if (this.winPauseTimer <= 0) {
            this.winStage = "flee";
            this.winNewtonFacing = 1;
            this.winPauseTimer = 1.0; // wait 1s after fleeing before showing banner!
          }
        } else if (this.winStage === "flee") {
          this.winNewtonX += dt * 320;
          if (this.winNewtonX >= W + 90) {
            this.winPauseTimer -= dt;
            if (this.winPauseTimer <= 0 && !this.endDialogueShown) {
              this.endDialogueShown = true;
              this.ui.showDialogue("Isaac Newton", "Gravity... and a brand new book. Splendid.", { manual: true, voice: "ch4_win.wav" });
        progress.unlockAchievement("ch4_win");
            }
          }
        }
      }
    }
  }

  _drawDynamicGroundShadow(ctx, x, y, width = 56) {
    const heightAboveGround = Math.max(0, GROUND_Y - y);
    const scale = Math.max(0.35, 1 - heightAboveGround / 240);
    const alpha = Math.max(0.12, 0.38 * scale);
    ctx.save();
    ctx.fillStyle = `rgba(17, 17, 17, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 4, width * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawAnimatedHooke(ctx, x, y, { running = false, walking = false, cowering = false, facing = 1, rot = 0, showDiary = true } = {}) {
    const shiverX = cowering ? Math.sin(this.time * 32) * 2.5 : 0;
    const scaleY = cowering ? 0.84 : 1;

    ctx.save();
    ctx.translate(x + shiverX, y);
    ctx.scale(facing, scaleY);
    ctx.rotate(rot);

    ctx.strokeStyle = "#111111";
    ctx.fillStyle = "#111111";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Scaled taller Hooke (~182x248) to match Newton's height!
    const freq = running ? 16 : walking ? 8 : 0;
    const stride = freq ? Math.sin(this.time * freq + 1.2) : 0;
    const isAirborne = y < GROUND_Y - 4;
    for (const dir of [-1, 1]) {
      const s = isAirborne ? dir * 0.65 : stride * dir;
      const hipX = dir === -1 ? -17 : 15;
      const hipY = -52;
      const kneeX = hipX + s * 17;
      const kneeY = -27 - Math.abs(s) * 6;
      const footX = kneeX + s * 12;
      const footY = -4 - Math.max(0, s) * 12;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(footX + 5, footY, 7, 3.2, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.hookeBodyImg.complete && this.hookeBodyImg.naturalWidth > 0) {
      ctx.drawImage(this.hookeBodyImg, -91, -228, 182, 248);
    }

    if (showDiary && this.diaryImg.complete && this.diaryImg.naturalWidth > 0) {
      // Keep diary cover text unmirrored even when Hooke is flipped facing left!
      ctx.save();
      if (ctx.getTransform().a < 0) {
        ctx.translate(-2, -116);
        ctx.scale(-1, 1);
        ctx.drawImage(this.diaryImg, -52, -70, 104, 140);
      } else {
        ctx.drawImage(this.diaryImg, -54, -186, 104, 140);
      }
      ctx.restore();

      // Hooke's arms & hands visibly gripping the sides of his diary!
      ctx.strokeStyle = "#111111";
      ctx.fillStyle = "#111111";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-34, -86);
      ctx.quadraticCurveTo(-62, -94, -44, -116);
      ctx.moveTo(28, -86);
      ctx.quadraticCurveTo(56, -94, 38, -116);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-44, -116, 5, 0, Math.PI * 2);
      ctx.arc(38, -116, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawParallaxLoop(ctx, img, offsetX) {
    if (!img.complete || img.naturalWidth <= 0) return;
    const sx = ((offsetX % W) + W) % W;
    ctx.drawImage(img, -sx, 0, W, H);
    if (sx > 0) {
      ctx.drawImage(img, -sx + W, 0, W, H);
    }
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    ctx.fillStyle = "#87CEEB";
    ctx.fillRect(0, 0, W, H);
    this._drawParallaxLoop(ctx, this.skyImg, this.scrollX * 0.35);
    this._drawParallaxLoop(ctx, this.groundImg, this.scrollX);

    // Apple tree in all sitting/reading/standing/walkoff intro phases!
    const inIntro =
      this.phase === "intro_sit" ||
      this.phase === "intro_read" ||
      this.phase === "intro_fall" ||
      this.phase === "intro_bonk_pause" ||
      this.phase === "intro_idea" ||
      this.phase === "intro_stand" ||
      this.phase === "intro_walkoff";

    if (inIntro) {
      if (this.treeImg.complete && this.treeImg.naturalWidth > 0) {
        ctx.drawImage(this.treeImg, -60, 0, W, H);
      }

      const isWalkingOff = this.phase === "intro_walkoff";
      const isStanding = this.phase === "intro_stand" && this.standProgress > 0.55;
      const nx = isWalkingOff ? this.introNewtonX : 342;
      const ny = isWalkingOff
        ? GROUND_Y - 82
        : this.phase === "intro_stand"
        ? GROUND_Y - 56 - this.standProgress * 26
        : GROUND_Y - 56;
      const isBonked = this.phase === "intro_bonk_pause" || this.phase === "intro_idea";
      this._drawDynamicGroundShadow(ctx, nx, GROUND_Y, 50);
      const armPose = isWalkingOff ? "running" : isBonked ? "bonked" : "leaning";
      drawPuppet(ctx, {
        x: nx,
        y: ny,
        scale: 1.34,
        facing: 1,
        character: "newton",
        expression: this.newtonExpr,
        sitting: !isWalkingOff && !isStanding,
        running: isWalkingOff,
        armPose,
        showShadow: false,
        time: this.time * (isWalkingOff ? 0.65 : 1),
      });

      // "GOLD RECIPE FOR DUMMIES" held by Newton while reading under the tree!
      if ((this.phase === "intro_sit" || this.phase === "intro_read" || this.phase === "intro_fall") && this.goldBookImg.complete) {
        ctx.drawImage(this.goldBookImg, nx + 2, ny - 14, 72, 98);
      }

      if ((this.phase === "intro_sit" || this.phase === "intro_read" || this.phase === "intro_fall") && this.appleImg.complete) {
        ctx.drawImage(this.appleImg, 316, this.introAppleY - 25, 48, 64);
      }
    }

    // --- Ambush Cutscene: Walking casually with apple hidden behind back -> Whip Apple! ---
    if (this.phase === "ambush_walk" || this.phase === "ambush_throw") {
      this._drawDynamicGroundShadow(ctx, this.ambushNewtonX, GROUND_Y, 44);
      this._drawDynamicGroundShadow(ctx, this.ambushHookeX, GROUND_Y, 42);

      const isWalking = this.phase === "ambush_walk";

      // Apple hidden BEHIND Newton's back while he casually strolls!
      if (isWalking && this.appleImg.complete) {
        ctx.drawImage(this.appleImg, this.ambushNewtonX - 36, GROUND_Y - 94, 34, 46);
      }

      drawPuppet(ctx, {
        x: this.ambushNewtonX,
        y: GROUND_Y - 82,
        scale: 1.25,
        facing: 1,
        character: "newton",
        expression: this.newtonExpr,
        running: isWalking,
        armPose: isWalking ? "leaning" : "idle",
        throwAngle: this.phase === "ambush_throw" ? 0.35 : null,
        showShadow: false,
        time: this.time * 0.55,
      });

      if (!isWalking && this.ambushApple && !this.ambushApple.hit && this.appleImg.complete) {
        ctx.drawImage(this.appleImg, this.ambushApple.x - 18, this.ambushApple.y - 24, 36, 48);
      }

      this._drawAnimatedHooke(ctx, this.ambushHookeX, GROUND_Y, {
        walking: isWalking,
        running: this.phase === "ambush_throw" && this.ambushHookeFacing === 1,
        facing: this.ambushHookeFacing,
      });
    }

    // --- Phase 1: Parallax Chase (including chase_exit & chase fail_escape!) ---
    if (
      this.phase === "chase" ||
      this.phase === "chase_exit" ||
      (this.phase === "fail_escape" && this.escapeFrom === "chase") ||
      (this.phase === "fail" && this.escapeFrom === "chase")
    ) {
      // HUD pill without tumble counter (distance is purely visual!)
      ctx.fillStyle = "rgba(22, 22, 29, 0.86)";
      ctx.beginPath();
      ctx.roundRect(W - 255, 14, 195, 34, 999);
      ctx.fill();
      ctx.fillStyle = "#F4C542";
      ctx.font = "700 12.5px 'Architects Daughter', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const pct = Math.min(100, Math.floor((this.chaseTimer / CHASE_DURATION) * 100));
      ctx.fillText(`CHASE ${pct}%  ·  APPLES: ${this.ammo}`, W - 157, 31);

      for (const o of this.obstacles) {
        if (this.crateImg.complete) {
          ctx.drawImage(this.crateImg, o.x - 48, o.y - 68, 96, 128);
        }
      }

      for (const a of this.collectibles) {
        if (this.appleImg.complete) {
          ctx.drawImage(this.appleImg, a.x - 22, a.y - 28, 44, 58);
        }
      }

      const chaseNX = this.phase === "chase_exit" ? this.chaseNewtonX : 220;
      this._drawDynamicGroundShadow(ctx, chaseNX, this.newtonY, 44);
      this._drawDynamicGroundShadow(ctx, this.hookeX, this.hookeY, 40);

      ctx.save();
      ctx.translate(chaseNX, this.newtonY - 82);
      if (this.tumbleTimer > 0) ctx.rotate(this.tumbleRot);
      drawPuppet(ctx, {
        x: 0,
        y: 0,
        scale: 1.25,
        facing: 1,
        character: "newton",
        expression: this.tumbleTimer > 0 ? "panic" : "angry",
        running: this.newtonY >= GROUND_Y - 2 && this.tumbleTimer <= 0,
        armPose: this.tumbleTimer > 0 ? "bonked" : "running",
        leanAngle: this.tumbleTimer > 0 ? 0 : 0.12,
        showShadow: false,
        time: this.time,
      });
      ctx.restore();

      this._drawAnimatedHooke(ctx, this.hookeX, this.hookeY, {
        running: this.hookeY >= GROUND_Y - 2,
        rot: 0.08,
      });
    }

    // --- Phase 2: Slingshot (including slingshot_enter) + Win Diary-Snatch + Slingshot Fail Escape ---
    if (
      this.phase === "slingshot_enter" ||
      this.phase === "slingshot" ||
      this.phase === "win" ||
      ((this.phase === "fail_escape" || this.phase === "fail") && this.escapeFrom === "slingshot")
    ) {
      if (this.phase === "slingshot") {
        ctx.fillStyle = "rgba(22, 22, 29, 0.86)";
        ctx.beginPath();
        ctx.roundRect(W - 195, 14, 130, 34, 999);
        ctx.fill();
        ctx.fillStyle = this.ammo > 0 ? "#F4C542" : "#FF7675";
        ctx.font = "700 12.5px 'Architects Daughter', cursive";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`AMPLES: ${this.ammo}`.replace("AMPLES", "APPLES"), W - 130, 31);
      }

      const newtonX =
        this.phase === "win"
          ? this.winNewtonX
          : this.phase === "slingshot_enter"
          ? this.enterNewtonX
          : 126;
      const pouchX = this.aiming ? this.pullPos.x : this.slingOrigin.x;
      const pouchY = this.aiming ? this.pullPos.y : this.slingOrigin.y;
      const shoulderX = newtonX + 22;
      const shoulderY = GROUND_Y - 86;
      const aimAngle = Math.atan2(pouchY - shoulderY, pouchX - shoulderX);

      if (this.phase === "slingshot" && this.ammo > 0) {
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(this.forkRight.x, this.forkRight.y);
        ctx.lineTo(pouchX, pouchY);
        ctx.stroke();
        ctx.strokeStyle = "#B37A22";
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      const isPushing = this.phase === "win" && this.winStage === "slide_in";
      const isEntering = this.phase === "slingshot_enter";
      const drawNewtonSlingshot = () => {
        this._drawDynamicGroundShadow(ctx, newtonX, GROUND_Y, 44);
        drawPuppet(ctx, {
          x: newtonX,
          y: GROUND_Y - 82,
          scale: 1.25,
          facing: this.phase === "win" ? this.winNewtonFacing : 1,
          character: "newton",
          expression: this.phase === "win" ? "smug" : this.newtonExpr,
          running: this.phase === "win" || isEntering,
          armPose: isPushing ? "leaning" : this.phase === "win" || isEntering ? "running" : "idle",
          leanAngle: isPushing ? 0.24 : 0,
          throwAngle: this.phase === "slingshot" && this.ammo > 0 ? aimAngle : null,
          showShadow: false,
          time: this.time,
        });
      };
      if (this.phase !== "win") drawNewtonSlingshot();

      if (this.slingshotImg.complete) {
        ctx.drawImage(this.slingshotImg, 130, GROUND_Y - 165, 128, 175);
      }

      if (this.phase === "slingshot" && this.ammo > 0) {
        if (this.appleImg.complete) {
          ctx.drawImage(this.appleImg, pouchX - 20, pouchY - 26, 40, 54);
        }

        ctx.fillStyle = "#6E391F";
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(pouchX - 6, pouchY + 2, 10, 14, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(this.forkLeft.x, this.forkLeft.y);
        ctx.lineTo(pouchX - 6, pouchY + 2);
        ctx.stroke();
        ctx.strokeStyle = "#F0B449";
        ctx.lineWidth = 4;
        ctx.stroke();

        if (this.aiming) {
          const dx = this.slingOrigin.x - this.pullPos.x;
          const dy = this.slingOrigin.y - this.pullPos.y;
          const vx = dx * 7.6;
          const vy = dy * 7.6;
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          for (let t = 0.06; t < 0.85; t += 0.06) {
            const px = this.pullPos.x + vx * t;
            const py = this.pullPos.y + vy * t + 0.5 * 880 * t * t;
            if (py > GROUND_Y) break;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Bigger wooden crates (96x128) aligned flush at 62px vertical spacing
      for (const c of this.crates) {
        if (c.y > H + 120) continue;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        if (this.crateImg.complete) {
          ctx.drawImage(this.crateImg, -48, -68, 96, 128);
        }
        ctx.restore();
      }

      const drawHookeX = this.phase === "fail_escape" || this.phase === "fail" ? this.hookeX : 725;
      const drawHookeY = this.phase === "fail_escape" || this.phase === "fail" ? this.hookeY : GROUND_Y;
      this._drawDynamicGroundShadow(ctx, drawHookeX, drawHookeY, 48);
      this._drawAnimatedHooke(ctx, drawHookeX, drawHookeY, {
        running: this.phase === "fail_escape",
        cowering: !this.hookeKnocked && this.phase === "slingshot",
        rot: this.hookeFallRot,
        showDiary: !this.diaryTaken,
      });

      // Petty cover-up: Newton slides a big crate along the ground directly in front of Hooke's fallen head!
      if (this.pettyCover && this.crateImg.complete) {
        ctx.drawImage(this.crateImg, this.pettyCrateX - 54, GROUND_Y - 84, 108, 138);
      }
      if (this.phase === "win") drawNewtonSlingshot();

      if (this.diaryTaken && this.diaryImg.complete) {
        ctx.drawImage(this.diaryImg, newtonX + 12, GROUND_Y - 115, 72, 98);
      }

      for (const p of this.projectiles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (this.appleImg.complete) {
          ctx.drawImage(this.appleImg, -20, -26, 40, 52);
        }
        ctx.restore();
      }
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = "#16161d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const f of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = "20px 'Luckiest Guy', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
