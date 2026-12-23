import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;
const WIN_BREW_SECONDS = 14.0;

const INTRO_LINES = [
  {
    speaker: "Newton",
    text: "Step 1 of becoming filthy rich: brew this mercury in the sweet spot until the gold appears!",
    pitch: 245,
    expr: "smug",
    voice: "ch1_intro_1.wav?v=2",
  },
  {
    speaker: "Newton",
    text: "Hold to pour, release to cool. Don't boil over onto my notebooks—or go sober!",
    pitch: 265,
    expr: "deadpan",
    voice: "ch1_intro_2.wav",
  },
];

export class Chapter1MercuryLab {
  constructor(ui, onNextChapter) {
    this.ui = ui;
    this.onNextChapter = onNextChapter;

    this.bgImg = new Image();
    this.bgImg.src = "assets/study_floor_bg.jpg";

    this.cauldronBase = new Image();
    this.cauldronBase.src = "assets/cauldron_base.svg";
    this.cauldronFlames = new Image();
    this.cauldronFlames.src = "assets/cauldron_flames.svg";
    this.cauldronBubbles = new Image();
    this.cauldronBubbles.src = "assets/cauldron_bubbles.svg";
    this.cauldronWisps = new Image();
    this.cauldronWisps.src = "assets/cauldron_wisps.svg";

    this.notebooksCleanImg = new Image();
    this.notebooksCleanImg.src = "assets/notebooks_clean.svg";
    this.notebooksSoiledImg = new Image();
    this.notebooksSoiledImg.src = "assets/notebooks_soiled.svg";

    this.reset();
  }

  reset() {
    this.phase = "intro"; // "intro" | "play" | "win" | "fail"
    this.time = 0;
    this.introIdx = 0;
    this.shake = 0;
    this.newtonExpr = "smug";
    this.bannerTimer = 0;
    this.floatingTexts = [];

    // Mock Sanity Counter (stays 100% until boil-over -> INSTANT 0% ragequit!)
    this.sanity = 100;

    // Genshin-style sweet-spot tension bar
    this.tension = 50; // 0..100
    this.zoneCenter = 54;
    this.zoneWidth = 36;
    this.brewTime = 0; // 0 -> WIN_BREW_SECONDS
    this.inZone = false;
    this.graceTimer = 0;
    this.hasInteracted = false;

    this.pouring = false;
    this.pourTilt = 0;

    // Bigger, properly proportioned Newton, Cauldron, and Notebooks on the stone floor
    this.newtonPos = { x: 358, y: 326, scale: 1.95 };
    this.cauldron = { x: 525, y: 422, bounce: 0 };
    this.notebooks = [{ x: 742, y: 424, soiled: false }];

    this.pourDrops = [];
    this.particles = [];
    this.shownMilestones = new Set();
    this.activeBubble = null;
    this.endDelayTimer = 0;
    this.endDialogueShown = false;
    this.pendingEndDialogue = null;

    this._showIntroLine();
  }

  _showIntroLine() {
    const line = INTRO_LINES[this.introIdx];
    if (!line) {
      this.ui.hideDialogue();
      this.phase = "play";
      this.graceTimer = 1.1;
      this._showBanner("HOLD TO POUR · KEEP NEEDLE IN THE GREEN ZONE!", 3.6);
      return;
    }
    this.newtonExpr = line.expr;
    sfx.speakBlip(line.pitch);
    this.ui.showDialogue(line.speaker, line.text, { voice: line.voice });
  }

  _showBanner(text, duration = 2.6) {
    this.ui.showBanner(text);
    this.bannerTimer = duration;
  }

  _sayBubble(text, duration = 3.6) {
    this.activeBubble = { text, timer: duration, age: 0 };
  }

  _addFloat(x, y, text, color = "#F9F4E6") {
    this.floatingTexts.push({ x, y, text, color, life: 1.4 });
  }

  _spawnSplash(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const spd = 120 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 3.5 + Math.random() * 5,
        color,
        life: 0.55 + Math.random() * 0.35,
      });
    }
  }

  onPointerAdvance() {
    if (this.phase === "intro") {
      this.introIdx++;
      this._showIntroLine();
      return true;
    }
    if ((this.phase === "fail" || this.phase === "win") && !this.endDialogueShown) {
      // Prevent accidental instant-skip while the gag is breathing
      return true;
    }
    if (this.phase === "fail") {
      this.reset();
      return true;
    }
    if (this.phase === "win") {
      if (this.onNextChapter) {
        this.onNextChapter("ch2");
      } else {
        this.reset();
      }
      return true;
    }
    return false;
  }

  onPointerDown() {
    if (this.phase === "play") {
      this.pouring = true;
      this.hasInteracted = true;
    }
  }

  onPointerMove() {}

  onPointerUp() {
    this.pouring = false;
  }

  setPointerY() {}
  nudgeNewton() {}

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.cauldron.bounce > 0) this.cauldron.bounce = Math.max(0, this.cauldron.bounce - dt * 5);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.ui.hideBanner();
    }

    if (this.activeBubble) {
      this.activeBubble.age += dt;
      this.activeBubble.timer -= dt;
      if (this.activeBubble.timer <= 0) this.activeBubble = null;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= dt * 34;
      f.life -= dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    const targetTilt = this.pouring && this.phase === "play" ? 1 : 0;
    this.pourTilt += (targetTilt - this.pourTilt) * Math.min(1, dt * 14);

    // Let win/fail visual gag breathe before showing the compact bottom prompt
    if ((this.phase === "win" || this.phase === "fail") && !this.endDialogueShown && this.pendingEndDialogue) {
      this.endDelayTimer -= dt;
      if (this.endDelayTimer <= 0) {
        this.endDialogueShown = true;
        this.ui.showDialogue(this.pendingEndDialogue.speaker, this.pendingEndDialogue.text, {
          manual: true,
          voice: this.pendingEndDialogue.voice,
        });
      }
    }

    // Spawn organic falling mercury droplets from the high flask spout when pouring
    const leanAngle = this.pourTilt * 0.14;
    const throwAngle = -0.82 + this.pourTilt * 0.56;
    if (this.phase === "play" && this.pourTilt > 0.35) {
      const spout = this._getFlaskSpoutWorld(leanAngle, throwAngle);
      const targetX = this.cauldron.x - 6;
      const targetY = this.cauldron.y - 54;
      // Compute initial vx so gravity arc lands cleanly in the cauldron rim
      const fallTime = 0.34;
      const vx = (targetX - spout.x) / fallTime + (Math.random() - 0.5) * 14;
      const vy = (targetY - spout.y - 0.5 * 950 * fallTime * fallTime) / fallTime;
      this.pourDrops.push({
        x: spout.x + (Math.random() - 0.5) * 3,
        y: spout.y,
        vx,
        vy,
        r: 4.5 + Math.random() * 3.5,
      });
    }

    // Update falling pour droplets
    for (let i = this.pourDrops.length - 1; i >= 0; i--) {
      const d = this.pourDrops[i];
      d.vy += 950 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y >= this.cauldron.y - 54) {
        if (Math.random() < 0.35) {
          this._spawnSplash(d.x, this.cauldron.y - 54, "#8CE667", 2);
        }
        this.pourDrops.splice(i, 1);
      }
    }

    if (this.phase !== "play") return;

    // Gently shift the Genshin sweet-spot zone back and forth
    this.zoneCenter = 54 + Math.sin(this.time * 0.95) * 18;

    // Wait for player's first input before draining/failing
    if (!this.hasInteracted) {
      return;
    }

    // Move tension needle (gentler speeds for Level 1)
    if (this.pouring) {
      this.tension += dt * 34;
      if (Math.random() < dt * 4) sfx.bloop();
    } else {
      this.tension -= dt * 24;
    }

    // Also allow sober-up fail to breathe for 1.2s
    if (this.tension <= 0) {
      this.tension = 0;
      this.pouring = false;
      this.phase = "fail";
      this.newtonExpr = "deadpan";
      sfx.scoreBad();
      this.endDelayTimer = 1.2;
      this.endDialogueShown = false;
      this.pendingEndDialogue = {
        speaker: "Newton",
        text: "I sobered up... alchemy is stupid. I'm going back to bed.",
        voice: "ch1_sober.wav",
      };
      progress.unlockAchievement("ch1_sober");
      return;
    }

    // Check too much -> Boil Over -> Mock Sanity INSTANTLY drops 100 -> 0!
    if (this.tension >= 100) {
      this.tension = 100;
      this._triggerRagequitBoilOver();
      return;
    }

    // Check if inside Sweet Spot
    const halfW = this.zoneWidth / 2;
    this.inZone = Math.abs(this.tension - this.zoneCenter) <= halfW;
    if (this.inZone) {
      this.brewTime = Math.min(WIN_BREW_SECONDS, this.brewTime + dt);
      const pct = (this.brewTime / WIN_BREW_SECONDS) * 100;

      if (pct >= 15 && !this.shownMilestones.has(15)) {
        this.shownMilestones.add(15);
        this.newtonExpr = "smug";
        this._sayBubble("Toad vomit makes good medicine...", 3.4);
        sfx.playVoice("ch1_toad.wav");
      } else if (pct >= 45 && !this.shownMilestones.has(45)) {
        this.shownMilestones.add(45);
        this.newtonExpr = "trippy";
        this._sayBubble("The world will end in 2060!!", 3.4);
        sfx.playVoice("ch1_2060.wav");
      } else if (pct >= 74 && !this.shownMilestones.has(74)) {
        this.shownMilestones.add(74);
        this.newtonExpr = "trippy";
        this._sayBubble("Greeks or Indians must have had the Phiso... pher... Stone...", 6.6);
        sfx.playVoice("ch1_stone.wav");
      }

      if (this.brewTime >= WIN_BREW_SECONDS) {
        this.pouring = false;
        this.phase = "win";
        this.newtonExpr = "trippy";
        this.shake = 10;
        sfx.victory();
        this._spawnSplash(this.cauldron.x, this.cauldron.y - 60, "#F4C542", 26);
        this.endDelayTimer = 0.6;
        this.endDialogueShown = false;
        this.pendingEndDialogue = {
          speaker: "Newton (Peak Delusion)",
          text: "Wait... maybe I should check for the gold formula in those old scrolls...",
          voice: "ch1_gold_scrolls.wav",
        };
        progress.unlockAchievement("ch1_win");
      }
    }
  }

  _triggerRagequitBoilOver() {
    this.pouring = false;
    this.phase = "fail";
    this.sanity = 0; // Mock Sanity counter INSTANTLY slams to 0!
    this.cauldron.bounce = 1;
    this.shake = 18;
    this.newtonExpr = "panic";
    sfx.puddingSplat();

    // Swap notebooks to the soiled sludge SVG!
    const nb = this.notebooks[0];
    nb.soiled = true;

    this._spawnSplash(this.cauldron.x, this.cauldron.y - 54, "#63C74D", 32);
    this._addFloat(nb.x, nb.y - 60, "SANITY: 0%!!", "#FF5252");
    this._sayBubble("OHH NO! MY FORMULA FOR GOLD IS RUINED!", 3.9);
    sfx.playVoice("ch1_fail_boil.wav");

    this.endDelayTimer = 4.0;
    this.endDialogueShown = false;
    this.pendingEndDialogue = {
      speaker: "Newton",
      text: "[Newton ragequit and went to sleep]",
    };
    progress.unlockAchievement("ch1_boil");
  }

  _getFlaskSpoutWorld(leanAngle, throwAngle) {
    const svgScale = 0.2 * this.newtonPos.scale;
    const fx = 158 - Math.sin(0.45) * -95;
    const fy = -18 + Math.cos(0.45) * -95;
    const rx = 532 + fx * Math.cos(throwAngle) - fy * Math.sin(throwAngle);
    const ry = 695 + fx * Math.sin(throwAngle) + fy * Math.cos(throwAngle);
    const lx = (rx - 440) * svgScale;
    const ly = (ry - 710) * svgScale;
    return {
      x: this.newtonPos.x + lx * Math.cos(leanAngle) - ly * Math.sin(leanAngle),
      y: this.newtonPos.y + lx * Math.sin(leanAngle) + ly * Math.cos(leanAngle),
    };
  }

  _drawNotebook(ctx, nb) {
    ctx.save();
    ctx.translate(nb.x, nb.y);

    // Subtle stone floor contact shadow
    ctx.fillStyle = "rgba(12, 10, 16, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 42, 130, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = nb.soiled ? this.notebooksSoiledImg : this.notebooksCleanImg;
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -155, -245, 310, 425);
    }

    ctx.restore();
  }

  _drawAnimatedCauldron(ctx) {
    const c = this.cauldron;
    const bounceScale = 1 + Math.sin(c.bounce * Math.PI) * 0.08;
    const heatFactor = this.tension / 100;
    const heatJitter = this.tension > 78 ? Math.sin(this.time * 45) * 2.5 : 0;

    // Appropriately sized cauldron relative to tall Newton
    const cw = 176;
    const ch = 240;
    const ox = -cw / 2;
    const oy = -172;

    ctx.save();
    ctx.translate(c.x + heatJitter, c.y);
    ctx.scale(bounceScale, 2 - bounceScale);

    // Warm campfire floor glow
    const glow = ctx.createRadialGradient(0, 28, 8, 0, 28, 110);
    glow.addColorStop(0, "rgba(232, 110, 52, 0.35)");
    glow.addColorStop(1, "rgba(232, 110, 52, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 28, 110, 0, Math.PI * 2);
    ctx.fill();

    if (this.cauldronFlames.complete && this.cauldronFlames.naturalWidth > 0) {
      const flickerSpeed = 14 + heatFactor * 18;
      const sy = 0.92 + Math.sin(this.time * flickerSpeed) * (0.1 + heatFactor * 0.12);
      const sx = 1 + Math.cos(this.time * (flickerSpeed * 0.8)) * 0.05;
      ctx.save();
      ctx.translate(0, 34);
      ctx.scale(sx, sy);
      ctx.drawImage(this.cauldronFlames, ox, oy - 34, cw, ch);
      ctx.restore();
    }

    if (this.cauldronBase.complete && this.cauldronBase.naturalWidth > 0) {
      ctx.drawImage(this.cauldronBase, ox, oy, cw, ch);
    }

    if (this.cauldronBubbles.complete && this.cauldronBubbles.naturalWidth > 0) {
      const cycle = (this.time * (0.65 + heatFactor * 1.1)) % 1;
      const liftY = -cycle * 20;
      const alpha = cycle < 0.8 ? 1 : (1 - cycle) * 5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(Math.sin(this.time * 4) * 2.5, liftY);
      ctx.drawImage(this.cauldronBubbles, ox, oy, cw, ch);
      ctx.restore();
    }

    if (this.cauldronWisps.complete && this.cauldronWisps.naturalWidth > 0) {
      const wispCycle = (this.time * (0.55 + (this.pouring ? 0.5 : 0))) % 1;
      const driftX = -wispCycle * 20 + Math.sin(this.time * 3.5) * 5;
      const driftY = -wispCycle * 24;
      const alpha = Math.sin(wispCycle * Math.PI) * (this.pouring ? 0.95 : 0.55);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(driftX, driftY);
      ctx.drawImage(this.cauldronWisps, ox, oy, cw, ch);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawPouringLiquid(ctx) {
    // Organic falling & stretching mercury droplets (no stiff laser line!)
    for (const d of this.pourDrops) {
      ctx.save();
      ctx.translate(d.x, d.y);
      const angle = Math.atan2(d.vy, d.vx);
      ctx.rotate(angle);
      ctx.fillStyle = "#8CE667";
      ctx.strokeStyle = "#16161d";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, d.r * 1.65, d.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawHUD(ctx) {
    // 1. Mock Sanity Pill
    ctx.fillStyle = "rgba(22, 22, 29, 0.88)";
    ctx.beginPath();
    ctx.roundRect(575, 14, 150, 36, 999);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(587, 34, 126, 8, 999);
    ctx.fill();

    ctx.fillStyle = this.sanity > 0 ? "#5BC0FF" : "#FF5252";
    ctx.beginPath();
    ctx.roundRect(587, 34, Math.max(0, (126 * this.sanity) / 100), 8, 999);
    ctx.fill();

    ctx.fillStyle = "#F9F4E6";
    ctx.font = "700 10px 'Architects Daughter', cursive";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`SANITY: ${this.sanity}%`, 589, 24);

    // 2. Delusion Brew Progress Pill (no "5s" timer text!)
    ctx.fillStyle = "rgba(22, 22, 29, 0.88)";
    ctx.beginPath();
    ctx.roundRect(737, 14, 160, 36, 999);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(749, 34, 136, 8, 999);
    ctx.fill();

    ctx.fillStyle = "#F4C542";
    ctx.beginPath();
    ctx.roundRect(749, 34, Math.max(4, (136 * this.brewTime) / WIN_BREW_SECONDS), 8, 999);
    ctx.fill();

    ctx.fillStyle = "#F9F4E6";
    ctx.fillText("DELUSION BREW", 751, 24);

    // 3. Genshin-Style Sweet-Spot Bar at bottom center
    if (this.phase === "play") {
      const bw = 420;
      const bh = 28;
      const bx = W / 2 - bw / 2;
      const by = H - 42;

      ctx.fillStyle = "rgba(22, 22, 29, 0.9)";
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#8C8B88";
      ctx.font = "700 9.5px 'Architects Daughter', cursive";
      ctx.textAlign = "left";
      ctx.fillText("SOBER", bx + 12, by + bh / 2 + 0.5);
      ctx.textAlign = "right";
      ctx.fillStyle = "#FF7675";
      ctx.fillText("BOIL OVER!", bx + bw - 12, by + bh / 2 + 0.5);

      const zx = bx + ((this.zoneCenter - this.zoneWidth / 2) / 100) * bw;
      const zw = (this.zoneWidth / 100) * bw;
      ctx.fillStyle = this.inZone ? "rgba(99, 199, 77, 0.55)" : "rgba(99, 199, 77, 0.3)";
      ctx.strokeStyle = "#8CE667";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(zx, by + 3, zw, bh - 6, 8);
      ctx.fill();
      ctx.stroke();

      const nx = bx + (this.tension / 100) * bw;
      ctx.fillStyle = this.inZone ? "#F4C542" : "#F9F4E6";
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(nx - 6, by - 6, 12, bh + 12, 6);
      ctx.fill();
      ctx.stroke();

      // Dynamic inline coaching hint right above the needle
      const halfW = this.zoneWidth / 2;
      let hintText = "";
      let hintBg = "#16161d";
      let hintFg = "#F4C542";
      if (!this.hasInteracted) {
        hintText = "HOLD TO POUR ▶";
        hintBg = "#F4C542";
        hintFg = "#111111";
      } else if (this.tension < this.zoneCenter - halfW) {
        hintText = "HOLD ▶";
        hintBg = "#F4C542";
        hintFg = "#111111";
      } else if (this.tension > this.zoneCenter + halfW) {
        hintText = "◀ RELEASE";
        hintBg = "#FF7675";
        hintFg = "#111111";
      } else {
        hintText = "KEEP IT HERE!";
        hintBg = "#63C74D";
        hintFg = "#111111";
      }
      ctx.save();
      ctx.font = "800 11px 'Comic Neue', cursive";
      const htw = ctx.measureText(hintText).width + 18;
      const hx = Math.max(bx + htw / 2, Math.min(bx + bw - htw / 2, nx));
      const hy = by - 22 + (!this.hasInteracted ? Math.sin(this.time * 6) * 2.5 : 0);
      ctx.fillStyle = hintBg;
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hx - htw / 2, hy - 11, htw, 22, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hintFg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hintText, hx, hy + 0.5);
      ctx.restore();
    }
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // --- Floor-Level Alchemist Study Background ---
    if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      ctx.drawImage(this.bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#221D28";
      ctx.fillRect(0, 0, W, H);
    }

    if (this.brewTime > 2.5 && this.phase === "play") {
      const intensity = (this.brewTime / WIN_BREW_SECONDS) * 0.14;
      ctx.fillStyle = `rgba(82, 183, 136, ${intensity + Math.sin(this.time * 4) * 0.03})`;
      ctx.fillRect(0, 0, W, H);
    }

    // --- Tall Newton Standing on Stone Floor BEHIND the Cauldron ---
    const leanAngle = this.pourTilt * 0.14;
    const throwAngle = -0.82 + this.pourTilt * 0.56;
    drawPuppet(ctx, {
      x: this.newtonPos.x,
      y: this.newtonPos.y,
      scale: this.newtonPos.scale,
      facing: 1,
      character: "newton",
      expression: this.newtonExpr,
      leanAngle,
      throwAngle: this.phase === "play" ? throwAngle : null,
      heldItem: this.phase === "play" ? "flask" : null,
      time: this.time,
    });

    // --- Notebooks & Smaller Cauldron in Front of Newton ---
    this._drawNotebook(ctx, this.notebooks[0]);
    this._drawAnimatedCauldron(ctx);

    // --- Organic Pouring & Splashing Mercury Droplets ---
    if (this.phase === "play") {
      this._drawPouringLiquid(ctx);
    }

    // --- Splash Particles ---
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = "#16161d";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // --- Animated Pop-In + Typewriter Delusion Speech Bubble ---
    if (this.activeBubble) {
      const popScale = Math.min(1, this.activeBubble.age * 7);
      const chars = Math.floor(this.activeBubble.age * 36);
      const shownText = this.activeBubble.text.slice(0, chars);

      ctx.save();
      ctx.translate(this.newtonPos.x - 10, 124);
      ctx.scale(popScale, popScale);
      ctx.font = "700 14px 'Comic Neue', cursive";

      const words = shownText.split(" ");
      const lines = [];
      let curr = "";
      for (const w of words) {
        const test = curr ? curr + " " + w : w;
        if (ctx.measureText(test).width > 260 && curr) {
          lines.push(curr);
          curr = w;
        } else {
          curr = test;
        }
      }
      if (curr) lines.push(curr);

      const fullWords = this.activeBubble.text.split(" ");
      let maxW = 160;
      let tmp = "";
      for (const w of fullWords) {
        const test = tmp ? tmp + " " + w : w;
        if (ctx.measureText(test).width > 260 && tmp) {
          maxW = Math.max(maxW, ctx.measureText(tmp).width);
          tmp = w;
        } else {
          tmp = test;
        }
      }
      maxW = Math.max(maxW, ctx.measureText(tmp).width);

      const tw = maxW + 34;
      const th = Math.max(42, lines.length * 18 + 20);

      ctx.fillStyle = "#FFFDF7";
      ctx.strokeStyle = "#16161d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, -th / 2, tw, th, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#16161d";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const startY = -((lines.length - 1) * 18) / 2;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 0, startY + idx * 18);
      });
      ctx.restore();
    }

    // --- HUD & Genshin Tension Bar ---
    this._drawHUD(ctx);

    // --- Floating Texts ---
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
