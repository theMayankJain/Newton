import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;
const STAGE_Y = 392;
const AISLE_Y = 456;

const ROUND_CONFIGS = [
  {
    round: 1,
    camX: 210,
    hookeTargetX: 230,
    prompt: "TAP THE LEFT LORD TO BLOCK THE LENS!",
    portraitTitle: "PORTRAIT I: 'THE LONDON GAZETTE'",
  },
  {
    round: 2,
    camX: 480,
    hookeTargetX: 480,
    prompt: "TAP THE SERVANT WHEN HE REACHES CENTER!",
    portraitTitle: "PORTRAIT II: 'HIGH TEA'",
  },
  {
    round: 3,
    camX: 750,
    hookeTargetX: 730,
    prompt: "TAP THE PUDDING WAITER ON THE RIGHT!",
    portraitTitle: "PORTRAIT III: 'PLUM PUDDING'",
  },
];

export class Chapter3PortraitSabotage {
  constructor(ui, onComplete) {
    this.ui = ui;
    this.onComplete = onComplete;

    this.bgImg = new Image();
    this.bgImg.src = "assets/royal_stage_front_bg.jpg";
    this.pewsImg = new Image();
    this.pewsImg.src = "assets/pews_fg.svg";
    this.hookeImg = new Image();
    this.hookeImg.src = "assets/hooke.svg";
    this.lordPaperImg = new Image();
    this.lordPaperImg.src = "assets/lord_newspaper.svg";
    this.newspaperImg = new Image();
    this.newspaperImg.src = "assets/newspaper_open.svg";
    this.sleepLordImg = new Image();
    this.sleepLordImg.src = "assets/sleeping_lord.svg";
    this.servantImg = new Image();
    this.servantImg.src = "assets/servant_teacups.svg";
    this.waiterImg = new Image();
    this.waiterImg.src = "assets/waiter_pudding.svg";
    this.waiterEmptyImg = new Image();
    this.waiterEmptyImg.src = "assets/waiter_empty.svg";
    this.photogImg = new Image();
    this.photogImg.src = "assets/photographer.svg";

    this.reset();
  }

  reset() {
    this.phase = "intro"; // intro | setup | play | flash | portrait | retake | win
    this.time = 0;
    this.roundIdx = 0;

    // Hooke pacing on stage
    this.hooke = {
      x: 480,
      y: STAGE_Y,
      vx: 110,
      facing: 1,
      puddingSplat: false,
    };

    // Photographer silhouette at utmost front
    this.cam = {
      x: 210,
      targetX: 210,
      popY: 230, // stays hidden until hijinks is in place (or fuse expires)
      rising: false,
      fuseTimer: 6.0,
      maxFuse: 6.0,
    };

    // Round 1: Left Lord's newspaper choreography
    this.newspaperOpen = false;
    this.newspaperTimer = 0;
    this.paperSeq = "idle"; // idle | walk_to | hand_over | walk_back | raised
    this.paperSeqTimer = 0;
    this.lordThanksTimer = 0;

    // Round 2: Servant w/ teacup tower
    this.servant = {
      x: 160,
      vx: 175,
      halted: false,
      wobble: 0,
    };

    // Round 3: Sleeping Lord's cane + Waiter w/ plum pudding
    this.caneKickTimer = 0;
    this.waiter = {
      x: 240,
      vx: 195,
      tripped: false,
      tripRot: 0,
    };
    this.pudding = {
      flying: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
    };

    // Newton orchestrating in 3/4 view at left wing
    this.newton = {
      x: 56,
      y: 432,
      scale: 1.0,
      facing: 1,
      walking: false,
      pointTimer: 0,
      whisperText: "",
    };

    // Snap & Portrait cutaway
    this.snapTimer = 0;
    this.snapSuccess = false;
    this.portraitTimer = 0;
    this.retakeTimer = 0;
    this.roundSuccess = false;

    this.ui.setBars?.({
      leftLabel: "SHOT",
      leftValue: 1 / 3,
      leftText: "1 / 3",
      rightLabel: "SABOTAGE",
      rightValue: 0,
      rightText: "0 / 3",
    });
    this.ui.showDialogue(
      "Isaac Newton",
      "Hooke's having his official Royal Society portrait taken during his lecture. Would be a real tragedy if nobody could see his face.",
      { voice: "ch3_intro.wav" }
    );
  }

  onPointerAdvance() {
    if (this.phase === "intro") {
      this.ui.hideDialogue();
      this._startRound(0);
      return true;
    }
    if (this.phase === "win") {
      this.ui.hideDialogue();
      this.onComplete?.();
      return true;
    }
    if (this.phase === "fail") {
      this.ui.hideDialogue();
      this.reset();
      return true;
    }
    return false;
  }

  _startRound(idx) {
    this.roundIdx = idx;
    const cfg = ROUND_CONFIGS[idx];
    this.phase = "play";
    this.cam.targetX = cfg.camX;
    this.cam.fuseTimer = 6.0;
    this.cam.maxFuse = 6.0;
    this.roundSuccess = false;

    // Reset round-specific props
    this.cam.popY = 230;
    this.cam.rising = false;
    this.newspaperOpen = false;
    this.newspaperTimer = 0;
    this.paperSeq = "idle";
    this.paperSeqTimer = 0;
    this.lordThanksTimer = 0;
    if (idx === 1) {
      // Round 2: Newton stands just to the left of the second lord, facing the pacing servant
      this.newton.x = 605;
      this.newton.facing = -1;
    } else if (idx === 2) {
      // Round 3: Newton stands at the rightmost position, to the right of the two lords
      this.newton.x = 905;
      this.newton.facing = -1;
    } else {
      this.newton.x = 56;
      this.newton.facing = 1;
    }
    this.newton.y = 432;
    this.newton.scale = 1.0;
    this.newton.walking = false;
    this.newton.whisperText = "";
    this.servant.halted = false;
    this.servant.x = 180;
    this.servant.vx = 145;
    this.servantSeq = "roam_left"; // roam_left | calling | walk_to_lord
    this.servantCallTimer = 0;
    this.caneKickTimer = 0;
    this.waterSeq = "idle"; // idle | walk_to | pour | walk_back | puddle_ready
    this.waterTimer = 0;
    this.puddle = { active: false, x: 560, y: AISLE_Y + 4 };
    this.waiter.tripped = false;
    this.waiter.tripRot = 0;
    this.waiter.x = 640;
    this.waiter.vx = 165;
    this.pudding.flying = false;
    this.hooke.puddingSplat = false;

    this.ui.setBars?.({
      leftLabel: "SHOT",
      leftValue: (idx + 1) / 3,
      leftText: `${idx + 1} / 3`,
      rightLabel: "SABOTAGE",
      rightValue: idx / 3,
      rightText: `${idx} / 3`,
    });
    this.ui.setPrompt?.(cfg.prompt);
  }

  onPointerDown(x, y) {
    if (this.phase !== "play") return;
    const round = ROUND_CONFIGS[this.roundIdx].round;

    // Newton visibly whispers/points when player triggers a gag
    this.newton.pointTimer = 0.7;
    this.newton.whisperText = "psst!";
    sfx.playVoice("ch3_psst.wav");

    if (round === 1) {
      // Tap Left Lord (or anywhere on left / Space) -> Newton walks over & hands him rolled paper!
      if ((x < 460 || (x === W / 2 && y === H / 2)) && this.paperSeq === "idle") {
        this.paperSeq = "walk_to";
        this.paperSeqTimer = 0;
        this.cam.fuseTimer = Math.max(this.cam.fuseTimer, 2.2);
        sfx.scoreGood();
      }
    } else if (round === 2) {
      // Click directly on the Servant roaming on the left -> Newton calls out -> Servant walks after dialogue finishes!
      const hitServant =
        (Math.abs(x - this.servant.x) < 75 && y > AISLE_Y - 230 && y < AISLE_Y + 25) ||
        (x === W / 2 && y === H / 2);
      if (this.servantSeq === "roam_left" && hitServant) {
        this.newton.whisperText = "I say, my good man! Tea for Lord Pemberton at once!";
        this.newton.pointTimer = 3.0;
        this.servantSeq = "calling";
        this.servantCallTimer = 2.8;
        this.servant.halted = true; // pauses & looks over while Newton speaks
        this.cam.fuseTimer = Math.max(this.cam.fuseTimer, 3.2);
        sfx.scoreGood();
        sfx.playVoice("ch3_tea.wav");
      }
    } else if (round === 3) {
      // Tap the Pudding Waiter on the right -> Newton walks out, pours a glass of water, walks back whistling!
      const hitWaiter =
        (Math.abs(x - this.waiter.x) < 85 && y > AISLE_Y - 210 && y < AISLE_Y + 25) ||
        (x === W / 2 && y === H / 2);
      if (this.waterSeq === "idle" && hitWaiter) {
        this.waterSeq = "walk_to";
        sfx.scoreGood();
      } else {
        sfx.wallBounce();
      }
    }
  }

  setPointerY() {}
  nudgeNewton() {}

  update(dt) {
    this.time += dt;
    if (this.newton.pointTimer > 0) this.newton.pointTimer = Math.max(0, this.newton.pointTimer - dt);
    if (this.caneKickTimer > 0) this.caneKickTimer = Math.max(0, this.caneKickTimer - dt);
    if (this.lordThanksTimer > 0) this.lordThanksTimer = Math.max(0, this.lordThanksTimer - dt);

    // Smooth camera slide & pop-up from bottom (only rises once hijinks is in place or fuse expires!)
    this.cam.x += (this.cam.targetX - this.cam.x) * Math.min(1, dt * 6);
    if (this.phase === "play") {
      if (this.cam.rising) {
        this.cam.popY = Math.max(0, this.cam.popY - 240 * dt);
        if (this.cam.popY <= 0) {
          this._triggerFlash();
        }
      }
    } else if (this.phase === "snap") {
      this.cam.popY = 0;
      this.snapTimer -= dt;
      if (this.snapTimer <= 0) {
        this._finishSnap();
      }
    } else if (this.phase === "portrait" || this.phase === "retake") {
      this.cam.popY += (0 - this.cam.popY) * Math.min(1, dt * 10);
    }

    if (this.phase === "play") {
      const cfg = ROUND_CONFIGS[this.roundIdx];
      const round = cfg.round;

      // Round 1 Newton -> Left Lord newspaper choreography
      if (this.paperSeq === "walk_to") {
        this.newton.walking = true;
        this.newton.facing = 1;
        this.newton.x += 115 * dt;
        if (this.newton.x >= 126) {
          this.newton.x = 126;
          this.newton.walking = false;
          this.paperSeq = "hand_over";
          this.paperSeqTimer = 1.75;
          sfx.playVoice("ch3_lord_give.wav");
        }
      } else if (this.paperSeq === "hand_over") {
        this.paperSeqTimer -= dt;
        if (this.paperSeqTimer <= 0 && !sfx.isVoicePlaying()) {
          this.newton.whisperText = "";
          this.lordThanksTimer = 1.7;
          sfx.playVoice("ch3_lord_thanks.wav");
          this.paperSeq = "walk_back";
        }
      } else if (this.paperSeq === "walk_back") {
        this.newton.walking = true;
        this.newton.facing = -1;
        this.newton.x -= 115 * dt;
        if (this.newton.x <= 56) {
          this.newton.x = 56;
          this.newton.facing = 1;
          this.newton.walking = false;
          this.paperSeq = "raised";
          this.newspaperOpen = true;
          this.newspaperTimer = 5.0;
          this.cam.rising = true;
          sfx.paperSnap();
        }
      }

      // Hooke gently paces around the photographer's target zone
      this.hooke.x += (cfg.hookeTargetX - this.hooke.x) * Math.min(1, dt * 2.2) + Math.sin(this.time * 2.1) * 32 * dt;
      this.hooke.facing = Math.cos(this.time * 2.1) >= 0 ? 1 : -1;

      // Newspaper timer
      if (this.newspaperOpen) {
        this.newspaperTimer -= dt;
        if (this.newspaperTimer <= 0) this.newspaperOpen = false;
      }

      // Servant pacing (Round 2: roams left -> pauses for Newton's callout -> walks past center!)
      if (round === 2) {
        if (this.servantSeq === "roam_left") {
          this.servant.x += this.servant.vx * dt;
          if (this.servant.x > 340) this.servant.vx = -145;
          if (this.servant.x < 130) this.servant.vx = 145;
        } else if (this.servantSeq === "calling") {
          this.servantCallTimer -= dt;
          if (this.servantCallTimer <= 0) {
            this.servantSeq = "walk_to_lord";
            this.servant.halted = false;
            this.servant.vx = 145;
          }
        } else if (this.servantSeq === "walk_to_lord") {
          this.servant.x += this.servant.vx * dt;
          if (this.servant.x >= 475) {
            this.servant.x = 480;
            this.servant.halted = true;
            this.cam.rising = true;
          }
        }
      } else if (!this.servant.halted) {
        // Keep Tea Servant roaming on the left in Round 3 for uniformity
        this.servant.x += this.servant.vx * dt;
        if (this.servant.x > 340) this.servant.vx = -145;
        if (this.servant.x < 130) this.servant.vx = 145;
      }
      this.servant.wobble = Math.sin(this.time * 9) * (this.servant.halted ? 0.02 : 0.06);

      // Round 3 Newton -> walks INTO the screen (smaller scale, higher y) to pour puddle in Waiter's path, then walks back out!
      if (round === 3) {
        if (this.waterSeq === "walk_to") {
          this.newton.walking = true;
          this.newton.facing = -1;
          this.newton.x -= 155 * dt;
          this.newton.y = Math.max(404, this.newton.y - 16 * dt);
          this.newton.scale = Math.max(0.86, this.newton.scale - 0.08 * dt);
          if (this.newton.x <= 585) {
            this.newton.x = 585;
            this.newton.y = 404;
            this.newton.scale = 0.86;
            this.newton.walking = false;
            this.waterSeq = "pour";
            this.waterTimer = 0.75;
            this.puddle.active = true;
            sfx.waterPour();
          }
        } else if (this.waterSeq === "pour") {
          this.waterTimer -= dt;
          if (this.waterTimer <= 0) {
            this.waterSeq = "walk_back";
          }
        } else if (this.waterSeq === "walk_back") {
          this.newton.walking = true;
          this.newton.facing = 1;
          this.newton.x += 155 * dt;
          this.newton.y = Math.min(432, this.newton.y + 16 * dt);
          this.newton.scale = Math.min(1.0, this.newton.scale + 0.08 * dt);
          if (this.newton.x >= 905) {
            this.newton.x = 905;
            this.newton.y = 432;
            this.newton.scale = 1.0;
            this.newton.facing = -1;
            this.newton.walking = false;
            this.waterSeq = "puddle_ready";
            this.newton.whisperText = "♪ ~";
            this.newton.pointTimer = 2.6;
          }
        }
      }

      // Waiter roaming on the right (slips on Newton's water puddle!)
      if (!this.waiter.tripped) {
        this.waiter.x += this.waiter.vx * dt;
        if (this.waiter.x > 840) this.waiter.vx = -165;
        if (this.waiter.x < 560) this.waiter.vx = 165;

        if (this.waterSeq === "puddle_ready" && this.puddle.active && Math.abs(this.waiter.x - this.puddle.x) < 28) {
          this.waiter.tripped = true;
          this.waiter.vx = -220;
          this.pudding.flying = true;
          this.pudding.x = this.waiter.x - 30;
          this.pudding.y = AISLE_Y - 120;
          this.pudding.vx = (this.hooke.x - this.pudding.x) * 1.45;
          this.pudding.vy = -280;
          sfx.slipWhistle();
        }
      } else {
        this.waiter.x += this.waiter.vx * dt;
        this.waiter.tripRot = Math.max(-1.4, this.waiter.tripRot - dt * 4.5);
      }

      // Flying plum pudding arc
      if (this.pudding.flying) {
        this.pudding.x += this.pudding.vx * dt;
        this.pudding.y += this.pudding.vy * dt;
        this.pudding.vy += 620 * dt;
        if (this.pudding.y >= STAGE_Y - 125 && Math.abs(this.pudding.x - this.hooke.x) < 60) {
          this.pudding.flying = false;
          this.hooke.puddingSplat = true;
          this.cam.rising = true;
          sfx.puddingSplat();
        }
      }

      // Photographer countdown fuse (pauses while hijinks animation is playing out!)
      const hijinksBusy =
        (round === 1 && this.paperSeq !== "idle") ||
        (round === 2 && this.servantSeq !== "roam_left") ||
        (round === 3 && (this.waterSeq !== "idle" || this.waiter.tripped || this.pudding.flying));

      if (!this.cam.rising && !hijinksBusy) {
        this.cam.fuseTimer -= dt;
        if (this.cam.fuseTimer <= 0) {
          this.cam.fuseTimer = 0;
          this.cam.rising = true;
        }
      }
    } else if (this.phase === "portrait") {
      this.portraitTimer -= dt;
      if (this.portraitTimer <= 0) {
        if (this.roundIdx + 1 < ROUND_CONFIGS.length) {
          this._startRound(this.roundIdx + 1);
        } else {
          this.phase = "win";
          this.ui.setPrompt?.("");
          this.ui.showDialogue(
            "Isaac Newton",
            "Splendid! Now I shan't be burdened with the tedious ordeal of setting any portraits ablaze later.",
            { manual: true, voice: "ch3_win.wav" }
          );
          progress.unlockAchievement("ch3_win");
        }
      }
    } else if (this.phase === "retake") {
      this.retakeTimer -= dt;
      if (this.retakeTimer <= 0) {
        this._startRound(this.roundIdx);
      }
    }
  }

  _triggerFlash() {
    sfx.cameraShutter();
    const round = ROUND_CONFIGS[this.roundIdx].round;

    let success = false;
    if (round === 1) success = this.newspaperOpen;
    if (round === 2) success = this.servant.halted && Math.abs(this.servant.x - 480) < 95;
    if (round === 3) success = this.hooke.puddingSplat || this.pudding.flying;

    if (success && round === 3) this.hooke.puddingSplat = true;
    this.snapSuccess = success;
    this.phase = "snap";
    this.snapTimer = 0.48;
    this.ui.setPrompt?.("");
  }

  _finishSnap() {
    if (this.snapSuccess) {
      this.roundSuccess = true;
      this.phase = "portrait";
      this.portraitTimer = 2.6;
      this.ui.setBars?.({
        leftLabel: "SHOT",
        leftValue: (this.roundIdx + 1) / 3,
        leftText: `${this.roundIdx + 1} / 3`,
        rightLabel: "SABOTAGE",
        rightValue: (this.roundIdx + 1) / 3,
        rightText: `${this.roundIdx + 1} / 3`,
      });
    } else {
      this.phase = "fail";
      this.ui.showDialogue(
        "Sabotage Failed",
        "Disaster! They actually got a clear photo of Hooke.",
        { manual: true, voice: "ch3_fail.wav" }
      );
      progress.unlockAchievement("ch3_fail");
    }
  }

  render(ctx) {
    ctx.fillStyle = "#1B1612";
    ctx.fillRect(0, 0, W, H);

    // 1. Stage Backdrop + Hooke (pre-cached offscreen DoF blur so Hooke's face is never clear except on fail, at 60 FPS!)
    if (this.phase !== "fail") {
      if (!this._blurredBg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const bc = c.getContext("2d");
        bc.filter = "blur(3.5px)";
        bc.drawImage(this.bgImg, 0, 0, W, H);
        this._blurredBg = c;
      }
      if (!this._blurredHooke && this.hookeImg.complete && this.hookeImg.naturalWidth > 0) {
        const hc = document.createElement("canvas");
        hc.width = 140;
        hc.height = 180;
        const hctx = hc.getContext("2d");
        hctx.filter = "blur(3.5px)";
        hctx.drawImage(this.hookeImg, 16, 14, 108, 152);
        this._blurredHooke = hc;
      }
    }
    if (this.phase !== "fail" && this._blurredBg) {
      ctx.drawImage(this._blurredBg, 0, 0, W, H);
    } else if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      ctx.drawImage(this.bgImg, 0, 0, W, H);
    }

    // Hooke pacing on flat stage
    ctx.save();
    ctx.translate(this.hooke.x, this.hooke.y);
    ctx.scale(this.hooke.facing, 1);
    if (this.phase !== "fail" && this._blurredHooke) {
      ctx.drawImage(this._blurredHooke, -70, -166, 140, 180);
    } else if (this.hookeImg.complete && this.hookeImg.naturalWidth > 0) {
      ctx.drawImage(this.hookeImg, -54, -152, 108, 152);
    }
    // Plum pudding splat on Hooke's face!
    if (this.hooke.puddingSplat) {
      ctx.fillStyle = "#5C3218";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -82, 28, 22, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFDF5";
      ctx.beginPath();
      ctx.ellipse(-6, -88, 12, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Stage Apron / Aisle: Servant & Waiter
    const round = ROUND_CONFIGS[this.roundIdx].round;

    if (round >= 2) {
      ctx.save();
      ctx.translate(this.servant.x, AISLE_Y + 6);
      ctx.rotate(this.servant.wobble);
      if (this.servant.vx < 0 && !this.servant.halted) ctx.scale(-1, 1);
      if (this.servantImg.complete && this.servantImg.naturalWidth > 0) {
        ctx.drawImage(this.servantImg, -70, -230, 140, 230);
      }
      ctx.restore();
    }

    if (round === 3) {
      ctx.save();
      ctx.translate(this.waiter.x, AISLE_Y + 8);
      ctx.rotate(this.waiter.tripRot);
      if (this.waiter.vx > 0) ctx.scale(-1, 1);
      const wImg = this.waiter.tripped ? this.waiterEmptyImg : this.waiterImg;
      if (wImg.complete && wImg.naturalWidth > 0) {
        ctx.drawImage(wImg, -75, -195, 150, 195);
      }
      ctx.restore();

      if (this.pudding.flying) {
        ctx.save();
        ctx.translate(this.pudding.x, this.pudding.y);
        ctx.fillStyle = "#5C3218";
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Newton Orchestrating (BEHIND the lords and pews!)
    ctx.save();
    drawPuppet(ctx, {
      x: this.newton.x,
      y: this.newton.y,
      scale: this.newton.scale,
      facing: this.newton.facing,
      character: "newton",
      expression: this.newton.pointTimer > 0 || this.paperSeq !== "idle" ? "smug" : "deadpan",
      running: this.newton.walking,
      armPose:
        this.paperSeq === "walk_to" || this.paperSeq === "hand_over" || this.waterSeq === "pour"
          ? "grab"
          : this.newton.pointTimer > 0
          ? "point"
          : "idle",
      leanAngle: 0.08,
      showShadow: true,
      time: this.time,
    });
    if (round === 3 && (this.waterSeq === "walk_to" || this.waterSeq === "pour")) {
      const gx = this.newton.x - 24;
      const gy = this.newton.y - 26;
      ctx.save();
      ctx.translate(gx, gy);
      if (this.waterSeq === "pour") ctx.rotate(-1.1);
      ctx.fillStyle = "rgba(116, 235, 213, 0.8)";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 2.5;
      ctx.fillRect(-6, -10, 12, 18);
      ctx.strokeRect(-6, -10, 12, 18);
      ctx.restore();
      if (this.waterSeq === "pour") {
        ctx.save();
        ctx.strokeStyle = "#74EBD5";
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(gx - 6, gy + 4);
        ctx.lineTo(this.puddle.x, this.puddle.y);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this.paperSeq === "walk_to" || this.paperSeq === "hand_over") {
      ctx.save();
      ctx.translate(this.newton.x + 26, this.newton.y - 26);
      ctx.rotate(-0.4);
      ctx.fillStyle = "#F5EEDB";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3;
      ctx.fillRect(-5, -18, 10, 36);
      ctx.strokeRect(-5, -18, 10, 36);
      ctx.restore();
    }
    if (this.newton.pointTimer > 0 && this.newton.whisperText) {
      ctx.save();
      ctx.font = "700 14px 'Comic Neue', cursive";
      const tw = ctx.measureText(this.newton.whisperText).width + 20;
      const bx = Math.max(tw / 2 + 12, Math.min(W - tw / 2 - 12, this.newton.x));
      const by = this.newton.y - 86;
      ctx.fillStyle = "#FFFDF5";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 14, tw, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.newton.whisperText, bx, by);
      ctx.restore();
    }
    ctx.restore();

    // 4. Audience Lords (seated behind pew railings)
    // Left Pew Lord (always visible in left pew; arms down when idle, raised holding paper when triggered)
    ctx.save();
    ctx.translate(210, 514);
    if (this.lordPaperImg.complete && this.lordPaperImg.naturalWidth > 0) {
      ctx.drawImage(this.lordPaperImg, -82, -175, 165, 175);
    }
    // Dynamic Lord Arms (down when idle, raised when holding newspaper_open.svg)
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (this.newspaperOpen) {
      ctx.moveTo(-28, -58);
      ctx.quadraticCurveTo(-56, -74, -68, -110);
      ctx.moveTo(28, -58);
      ctx.quadraticCurveTo(56, -74, 68, -110);
    } else {
      ctx.moveTo(-28, -58);
      ctx.quadraticCurveTo(-40, -34, -26, -18);
      ctx.moveTo(28, -58);
      ctx.quadraticCurveTo(40, -34, 26, -18);
    }
    ctx.stroke();

    if (this.newspaperOpen && this.newspaperImg.complete && this.newspaperImg.naturalWidth > 0) {
      ctx.drawImage(this.newspaperImg, -125, -265, 250, 175);
    }
    // "Thank you!" bubble when Newton hands him the paper
    if (this.lordThanksTimer > 0) {
      ctx.font = "700 14px 'Comic Neue', cursive";
      ctx.fillStyle = "#F9F4E6";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 4;
      ctx.textAlign = "center";
      ctx.strokeText("Why, thank you, sir!", 0, -142);
      ctx.fillText("Why, thank you, sir!", 0, -142);
    }
    ctx.restore();

    // Extra Lord sitting to the right of the Sleeping Lord in the right pew
    ctx.save();
    ctx.translate(822, 514);
    ctx.scale(-0.92, 0.92);
    if (this.lordPaperImg.complete && this.lordPaperImg.naturalWidth > 0) {
      ctx.drawImage(this.lordPaperImg, -82, -175, 165, 175);
    }
    ctx.restore();

    // Right Pew Lord (Sleeping w/ Cane)
    ctx.save();
    ctx.translate(730, 514);
    if (this.caneKickTimer > 0) ctx.rotate(-0.08);
    if (this.sleepLordImg.complete && this.sleepLordImg.naturalWidth > 0) {
      ctx.drawImage(this.sleepLordImg, -82, -165, 165, 165);
    }
    ctx.restore();

    // Water puddle in Round 3
    if (round === 3 && this.puddle.active) {
      ctx.save();
      ctx.fillStyle = "rgba(116, 235, 213, 0.72)";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(this.puddle.x, this.puddle.y, 38, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Pew Railings Foreground (shifted up -18px toward stage)
    if (this.pewsImg.complete && this.pewsImg.naturalWidth > 0) {
      ctx.drawImage(this.pewsImg, 0, -18, W, H);
    }

    // 6. Utmost Front: Photographer Silhouette + Viewfinder Bracket (hide 6s warning & box once hijinks is triggered!)
    const hijinksActive =
      this.cam.rising ||
      (round === 1 && this.paperSeq !== "idle") ||
      (round === 2 && this.servantSeq !== "roam_left") ||
      (round === 3 && (this.waterSeq !== "idle" || this.waiter.tripped || this.pudding.flying));

    if (this.phase === "play" && !hijinksActive) {
      const fx = this.cam.x;
      ctx.save();
      ctx.strokeStyle = "rgba(244, 197, 66, 0.8)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(fx - 70, STAGE_Y - 175, 140, 175);
      ctx.restore();

      // Fuse countdown pill above photographer
      const secs = Math.ceil(this.cam.fuseTimer);
      ctx.save();
      ctx.fillStyle = "#16161d";
      ctx.strokeStyle = "#F4C542";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(fx - 54, 315, 108, 30, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F4C542";
      ctx.font = "700 14px 'Comic Neue', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`FLASH IN ${secs}s`, fx, 330);
      ctx.restore();
    }

    if (this.photogImg.complete && this.photogImg.naturalWidth > 0) {
      ctx.drawImage(this.photogImg, this.cam.x - 118, H - 220 + this.cam.popY, 236, 236);
    }

    // Animated golden flash rays, subtle bulb glow & *CLICK* ONLY during the snap!
    if (this.phase === "snap") {
      const t = 1 - Math.max(0, this.snapTimer / 0.48);
      const pop = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5) * 1.15;
      const bulbX = this.cam.x - 21;
      const bulbY = H - 220 + 34;

      ctx.save();
      const grad = ctx.createRadialGradient(bulbX, bulbY, 4, bulbX, bulbY, 95);
      grad.addColorStop(0, `rgba(255, 245, 180, ${0.85 * (1 - t)})`);
      grad.addColorStop(1, "rgba(255, 245, 180, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bulbX, bulbY, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#F4C542";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      [
        [-22, -10, -38, -20],
        [-10, -18, -16, -34],
        [8, -18, 16, -34],
        [-26, 4, -42, 8],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(bulbX + x1, bulbY + y1);
        ctx.lineTo(bulbX + x2 * pop, bulbY + y2 * pop);
        ctx.stroke();
      });

      ctx.translate(this.cam.x + 38, H - 220 + 44);
      ctx.rotate(-0.17);
      ctx.scale(pop, pop);
      ctx.font = "20px 'Luckiest Guy', cursive";
      ctx.fillStyle = "#F4C542";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3;
      ctx.strokeText("*CLICK*", 0, 0);
      ctx.fillText("*CLICK*", 0, 0);
      ctx.restore();
    }

    // 7. Framed Ruined Portrait Cutaway (or Smug Hooke Portrait on Fail!)
    if (this.phase === "portrait" || this.phase === "fail") {
      ctx.save();
      ctx.fillStyle = "rgba(18, 16, 14, 0.72)";
      ctx.fillRect(0, 0, W, H);

      // Gold Portrait Frame (compact vertical frame centered cleanly below top dialogue)
      const fw = 270;
      const fh = 275;
      const fx = W / 2 - fw / 2;
      const fy = 152;
      ctx.fillStyle = "#D4AF37";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 6;
      ctx.fillRect(fx - 14, fy - 14, fw + 28, fh + 28);
      ctx.strokeRect(fx - 14, fy - 14, fw + 28, fh + 28);

      ctx.fillStyle = "#2E241C";
      ctx.fillRect(fx, fy, fw, fh);

      // Clip & zoom Hooke + blocking gag to fill the frame!
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx, fy, fw, fh);
      ctx.clip();
      if (this.hookeImg.complete) {
        ctx.drawImage(this.hookeImg, W / 2 - 105, fy + 24, 210, 295);
      }
      if (this.phase === "portrait") {
        if (round === 1 && this.newspaperImg.complete) {
          ctx.drawImage(this.newspaperImg, W / 2 - 122, fy + 28, 244, 168);
        } else if (round === 2 && this.servantImg.complete) {
          ctx.drawImage(this.servantImg, W / 2 - 96, fy + 10, 192, 300);
        } else if (round === 3) {
          ctx.fillStyle = "#5C3218";
          ctx.strokeStyle = "#111111";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(W / 2, fy + 134, 54, 42, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFFDF5";
          ctx.beginPath();
          ctx.ellipse(W / 2 - 12, fy + 122, 22, 12, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Portrait Plaque
      ctx.fillStyle = "#F4C542";
      ctx.fillRect(W / 2 - 155, fy + fh + 22, 310, 32);
      ctx.strokeRect(W / 2 - 155, fy + fh + 22, 310, 32);
      ctx.fillStyle = "#111111";
      ctx.font = "700 13px 'Architects Daughter', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const plaque =
        this.phase === "fail"
          ? "PORTRAIT: 'ROBERT HOOKE (UNRUINED)'"
          : ROUND_CONFIGS[this.roundIdx].portraitTitle;
      ctx.fillText(plaque, W / 2, fy + fh + 38);
      ctx.restore();
    }

    // 8. Prompt Banner Pill (only on retake; let players figure out who to click!)
    if (this.phase === "retake") {
      const msg =
        this.phase === "retake"
          ? "MISSED! PHOTOGRAPHER: 'OUT OF FOCUS — RETAKE!'"
          : ROUND_CONFIGS[this.roundIdx].prompt;
      ctx.save();
      ctx.font = "700 13.5px 'Architects Daughter', cursive";
      const tw = ctx.measureText(msg).width + 36;
      ctx.fillStyle = "rgba(22, 22, 29, 0.9)";
      ctx.strokeStyle = this.phase === "retake" ? "#FF5A5F" : "#F4C542";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(W / 2 - tw / 2, 72, tw, 32, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F9F4E6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(msg, W / 2, 88);
      ctx.restore();
    }
  }
}
