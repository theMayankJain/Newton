import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;
const WIN_SCORE = 5;

const INTRO_LINES = [
  { speaker: "Leibniz", text: "Guten Tag! I, Gottfried Wilhelm Leibniz, have invented Calculus!", pitch: 330, voice: "ch6_intro_1.wav" },
  { speaker: "Newton", text: "...Excuse me?!", pitch: 240, newtonExpr: "angry", shake: 8, voice: "ch6_intro_2.wav" },
  { speaker: "Leibniz", text: "Look at my gorgeous dy/dx notation. So clean. So elegant.", pitch: 340, leibnizExpr: "smug", voice: "ch6_intro_3.wav" },
  { speaker: "Newton", text: "THAT'S IT. DODGEBALL COURT. NOW.", pitch: 210, newtonExpr: "angry", shake: 12, voice: "ch6_intro_4.wav" },
];

export class Chapter6CalculusDuel {
  constructor(ui, onNextChapter) {
    this.ui = ui;
    this.onNextChapter = onNextChapter;
    this.reset();
  }

  reset() {
    this.phase = "intro"; // "intro" | "play" | "rigged_cutscene" | "rigged_play" | "win"
    this.time = 0;
    this.introIdx = 0;
    this.shake = 0;

    this.newtonScore = 0;
    this.leibnizScore = 0;

    // Paddles (puppets act as paddles!)
    this.newton = {
      x: 82,
      y: H / 2,
      targetY: H / 2,
      halfH: 62,
      expr: "deadpan",
      chilling: false,
      squash: 1,
    };

    this.leibniz = {
      x: W - 82,
      y: H / 2,
      halfH: 62,
      expr: "smug",
      sweating: false,
      squash: 1,
      integralTimer: 0,
    };

    this.balls = [];
    this.powerups = [];
    this.powerupTimer = 3.2;
    this.riggedSpawned = false;
    this.riggedActive = false;
    this.sineWaveTimer = 0;
    this.bannerTimer = 0;
    this.floatingTexts = [];
    this.riggedCutsceneTimer = 0;
    this.riggedElapsed = 0;
    this.stampScale = 0;
    this.stampShown = false;
    this.stampTimer = 0;

    this._showIntroLine();
  }

  _showIntroLine() {
    const line = INTRO_LINES[this.introIdx];
    if (!line) {
      this.ui.hideDialogue();
      this.phase = "play";
      this.newton.expr = "angry";
      this.leibniz.expr = "smug";
      this._spawnBall(1);
      this._showBanner("DRAG OR USE W/S — FIRST TO 5 WINS!", 3.0);
      return;
    }
    if (line.newtonExpr) this.newton.expr = line.newtonExpr;
    if (line.leibnizExpr) this.leibniz.expr = line.leibnizExpr;
    if (line.shake) this.shake = line.shake;
    sfx.speakBlip(line.pitch);
    this.ui.showDialogue(line.speaker, line.text, { voice: line.voice });
  }

  _showBanner(text, duration = 2.2) {
    this.ui.showBanner(text);
    this.bannerTimer = duration;
  }

  _addFloat(x, y, text, color = "#111") {
    this.floatingTexts.push({ x, y, text, color, life: 1.3 });
  }

  _spawnBall(dir = 1, speed = 380, y = H / 2) {
    const angle = (Math.random() - 0.5) * 0.55;
    this.balls.push({
      x: W / 2,
      y,
      vx: Math.cos(angle) * speed * dir,
      vy: Math.sin(angle) * speed,
      r: 16,
      spin: 0,
      trail: [],
      fast: false,
    });
  }

  _spawnPowerup() {
    // At 3+ points (second-to-last or last point), guarantee the Biased Investigation!
    if (this.newtonScore >= WIN_SCORE - 2 && !this.riggedSpawned) {
      this.riggedSpawned = true;
      this.powerups.push({
        x: W / 2,
        y: H / 2 + (Math.random() - 0.5) * 140,
        r: 34,
        kind: "inquiry",
        label: "ROYAL SOCIETY INQUIRY",
        owner: "newton",
        pulse: 0,
      });
      this._showBanner("POWER-UP: 'INDEPENDENT' INQUIRY!", 2.4);
      return;
    }

    const pool = [
      { kind: "fluxion", label: "ẋ", sub: "SPEED", owner: "newton" },
      { kind: "multiball", label: "ẍ", sub: "MULTI", owner: "newton" },
      { kind: "integral", label: "∫", sub: "TALL", owner: "leibniz" },
      { kind: "dydx", label: "dy/dx", sub: "WAVE", owner: "leibniz" },
    ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    this.powerups.push({
      x: W / 2 + (Math.random() - 0.5) * 140,
      y: 110 + Math.random() * (H - 220),
      r: 26,
      ...pick,
      pulse: 0,
    });
  }

  onPointerAdvance() {
    if (this.phase === "intro") {
      this.introIdx++;
      this._showIntroLine();
      return true;
    }
    if (this.phase === "rigged_cutscene") {
      this.riggedCutsceneTimer = 0;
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

  setPointerY(canvasY) {
    if (this.phase === "play" || this.phase === "rigged_play") {
      this.newton.targetY = Math.max(165, Math.min(H - 85, canvasY));
    }
  }

  nudgeNewton(dy) {
    if (this.phase === "play" || this.phase === "rigged_play") {
      this.newton.targetY = Math.max(165, Math.min(H - 85, this.newton.targetY + dy));
    }
  }

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.ui.hideBanner();
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= dt * 36;
      f.life -= dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (this.phase === "intro") return;
    if (this.phase === "win") {
      if (!this.stampShown) {
        this.stampTimer -= dt;
        if (this.stampTimer <= 0) {
          this.stampShown = true;
          this.stampScale = 2.6;
          this.shake = 16;
          sfx.stampThud();
          sfx.victory(0.24);
        }
      } else {
        this.stampScale += (1 - this.stampScale) * Math.min(1, dt * 14);
      }
      return;
    }

    if (this.phase === "rigged_cutscene") {
      this.riggedCutsceneTimer -= dt;
      if (this.riggedCutsceneTimer <= 0) {
        this.ui.hideDialogue();
        this.phase = "rigged_play";
        this.riggedElapsed = 0;
        this._showBanner("100% FAIR & INDEPENDENT!", 2.5);
        // Launch fast rigged dodgeballs aimed away from sabotaged Leibniz
        this._spawnBall(1, 460, H * 0.28);
        this._spawnBall(1, 490, H * 0.72);
      }
      return;
    }

    if (this.phase === "rigged_play") {
      this.riggedElapsed += dt;
      // Guarantee Leibniz loses within ~5.5 seconds of the wall going up
      if (this.riggedElapsed >= 5.5) {
        this.newtonScore = WIN_SCORE;
        this._triggerWin();
        return;
      }
    }

    // Smooth Newton paddle movement (unless chilling in lawn chair!)
    if (!this.riggedActive) {
      this.newton.y += (this.newton.targetY - this.newton.y) * Math.min(1, dt * 18);
    } else {
      // Newton leans back near center chilling
      this.newton.y += (H * 0.56 - this.newton.y) * Math.min(1, dt * 4);
    }
    this.newton.squash += (1 - this.newton.squash) * Math.min(1, dt * 12);
    this.leibniz.squash += (1 - this.leibniz.squash) * Math.min(1, dt * 12);

    if (this.leibniz.integralTimer > 0) {
      this.leibniz.integralTimer -= dt;
      this.leibniz.halfH = this.leibniz.integralTimer > 0 ? 96 : 62;
    }
    if (this.sineWaveTimer > 0) this.sineWaveTimer -= dt;

    // Leibniz AI (plays fairly, but slow enough that angled shots score easily)
    const targetBall = this.balls[0];
    if (targetBall) {
      if (this.riggedActive) {
        const aiSpeed = 38;
        const diff = targetBall.y - this.leibniz.y;
        this.leibniz.y -= Math.sign(diff) * aiSpeed * dt;
      } else if (targetBall.vx > 0) {
        // Only tracks when ball is heading his way, with human-like reaction speed
        const aiSpeed = 178;
        const diff = targetBall.y - this.leibniz.y;
        if (Math.abs(diff) > 22) {
          this.leibniz.y += Math.sign(diff) * Math.min(Math.abs(diff), aiSpeed * dt);
        }
      }
      this.leibniz.y = Math.max(165, Math.min(H - 85, this.leibniz.y));
    }

    // Power-up spawning
    if (!this.riggedActive) {
      this.powerupTimer -= dt;
      if (this.powerupTimer <= 0 && this.powerups.length < 2) {
        this._spawnPowerup();
        this.powerupTimer = 4.5;
      }
    }

    // Update balls
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (!b) continue;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 8) b.trail.shift();

      if (this.sineWaveTimer > 0) {
        b.y += Math.sin(this.time * 14) * 380 * dt;
        b.vy += Math.sin(this.time * 10) * 1400 * dt;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += dt * 10;

      // Top / bottom wall bounce
      if (b.y - b.r < 134) {
        b.y = 134 + b.r;
        b.vy = Math.abs(b.vy);
        sfx.wallBounce();
      } else if (b.y + b.r > H - 20) {
        b.y = H - 20 - b.r;
        b.vy = -Math.abs(b.vy);
        sfx.wallBounce();
      }

      // Check power-up pickups
      for (let pIdx = this.powerups.length - 1; pIdx >= 0; pIdx--) {
        const p = this.powerups[pIdx];
        p.pulse += dt * 5;
        const dx = b.x - p.x;
        const dy = b.y - p.y;
        if (dx * dx + dy * dy < (b.r + p.r) * (b.r + p.r)) {
          this._applyPowerup(p, b);
          if (this.phase === "rigged_cutscene") return;
          this.powerups.splice(pIdx, 1);
        }
      }

      // If Biased Royal Society Committee Wall is up, block Newton's side!
      if (this.riggedActive && b.vx < 0 && b.x - b.r < 168) {
        b.x = 168 + b.r;
        b.vx = Math.abs(b.vx) * 1.06;
        b.vy = (Math.random() - 0.5) * 280;
        sfx.thwack();
        this.shake = 5;
        this._addFloat(180, b.y, "COMMITTEE APPROVED!", "#d4af37");
      }

      // Newton paddle collision
      if (!this.riggedActive && b.vx < 0 && b.x - b.r < this.newton.x + 24 && b.x + b.r > this.newton.x - 20) {
        if (Math.abs(b.y - this.newton.y) < this.newton.halfH + b.r) {
          b.x = this.newton.x + 24 + b.r;
          const rel = (b.y - this.newton.y) / this.newton.halfH;
          const speed = Math.min(720, Math.hypot(b.vx, b.vy) * 1.06);
          const angle = rel * 0.85;
          b.vx = Math.cos(angle) * speed;
          b.vy = Math.sin(angle) * speed;
          this.newton.squash = 1.28;
          this.shake = 6;
          sfx.thwack();
        }
      }

      // Leibniz paddle collision
      if (b.vx > 0 && b.x + b.r > this.leibniz.x - 24 && b.x - b.r < this.leibniz.x + 20) {
        if (Math.abs(b.y - this.leibniz.y) < this.leibniz.halfH + b.r) {
          b.x = this.leibniz.x - 24 - b.r;
          const rel = (b.y - this.leibniz.y) / this.leibniz.halfH;
          const speed = Math.min(700, Math.hypot(b.vx, b.vy) * 1.04);
          const angle = rel * 0.85;
          b.vx = -Math.cos(angle) * speed;
          b.vy = Math.sin(angle) * speed;
          this.leibniz.squash = 1.28;
          this.shake = 5;
          sfx.thwack();
        }
      }

      // Scoring
      if (b.x > W + 20) {
        this.newtonScore++;
        sfx.scoreGood();
        this.shake = 9;
        this._addFloat(W - 140, b.y, "POW! +1 NEWTON", "#27ae60");
        this.balls.splice(i, 1);
        this._checkWinOrRespawn(-1);
      } else if (b.x < -20) {
        this.leibnizScore++;
        sfx.scoreBad();
        this.shake = 9;
        this._addFloat(140, b.y, "OOF! +1 LEIBNIZ", "#c0392b");
        this.balls.splice(i, 1);
        this._checkWinOrRespawn(1);
      }
    }

    // Ensure at least 1 ball in play during active phases
    if ((this.phase === "play" || this.phase === "rigged_play") && this.balls.length === 0) {
      this._spawnBall(this.riggedActive ? 1 : -1, this.riggedActive ? 490 : 380);
    }
  }

  _triggerWin() {
    this.phase = "win";
    this.balls = [];
    this.powerups = [];
    this.leibniz.expr = "sad";
    this.leibniz.sweating = false;
    this.stampShown = false;
    this.stampScale = 0;
    this.stampTimer = 9.4;
    this.ui.showDialogue(
      "Royal Society Verdict",
      "After a TOTALLY unbiased inquiry led by Isaac Newton, we conclude Isaac Newton invented Calculus.",
      { manual: true, voice: "ch6_verdict.wav" }
    );
    progress.unlockAchievement("ch6_win");
  }

  _checkWinOrRespawn(nextDir) {
    if (this.newtonScore >= WIN_SCORE) {
      this._triggerWin();
      return;
    }

    // Trigger rigged investigation if we hit match point and haven't triggered it yet
    if (this.newtonScore === WIN_SCORE - 1 && !this.riggedActive) {
      this._triggerBiasedInvestigation();
      return;
    }

    // Intentional rigged gag: Leibniz can NEVER actually win
    if (this.leibnizScore >= WIN_SCORE) {
      this.leibnizScore = 0;
      this.shake = 12;
      sfx.gavelRigged();
      this._addFloat(W / 2, H / 2 - 40, "SCORE VOIDED BY COMMITTEE!", "#c0392b");
      this._showBanner("ROYAL SOCIETY: LEIBNIZ POINTS DISALLOWED!", 2.4);
    }

    if (this.balls.length === 0) {
      this._spawnBall(nextDir, this.riggedActive ? 490 : 380);
    }
  }

  _applyPowerup(p, ball) {
    sfx.powerup();
    if (p.kind === "inquiry") {
      this._triggerBiasedInvestigation();
      return;
    }
    if (p.kind === "fluxion") {
      ball.vx *= 1.38;
      ball.vy *= 1.2;
      ball.fast = true;
      this._addFloat(p.x, p.y, "ẋ FLUXION SPEED!", "#e67e22");
    } else if (p.kind === "multiball") {
      this._spawnBall(Math.sign(ball.vx) || 1, 450, p.y);
      this._addFloat(p.x, p.y, "ẍ DOUBLE FLUXION!", "#e74c3c");
    } else if (p.kind === "integral") {
      this.leibniz.integralTimer = 6;
      this._addFloat(p.x, p.y, "∫ INTEGRAL STRETCH!", "#2980b9");
    } else if (p.kind === "dydx") {
      this.sineWaveTimer = 5;
      this._addFloat(p.x, p.y, "dy/dx SINE CURVE!", "#8e44ad");
    }
  }

  _triggerBiasedInvestigation() {
    this.riggedActive = true;
    this.powerups = [];
    this.balls = [];
    this.newton.chilling = true;
    this.newton.expr = "cool";
    this.leibniz.expr = "panic";
    this.leibniz.sweating = true;
    this.shake = 14;
    sfx.gavelRigged();
    this.phase = "rigged_cutscene";
    this.riggedCutsceneTimer = 9.6;
    this.ui.showDialogue(
      "Royal Society Inquiry",
      "Newton has launched an 'Independent Investigation' into himself! Newton is chilling. Leibniz is sweating.",
      { voice: "ch6_inquiry.wav" }
    );
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // --- Illustrated 17th-Century Royal Society Hall ---
    // Warm parchment floor matching svgviewer-output.svg (#F9F4E6)
    ctx.fillStyle = "#F9F4E6";
    ctx.fillRect(0, 0, W, H);

    // Back oak wainscoting wall
    ctx.fillStyle = "#EFE7D4";
    ctx.fillRect(0, 0, W, 118);
    ctx.fillStyle = "#C7B293";
    ctx.fillRect(0, 108, W, 14);
    ctx.strokeStyle = "#16161d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 122);
    ctx.lineTo(W, 122);
    ctx.stroke();

    // Tall arched Georgian windows with subtle sunlit beams
    for (const wx of [180, 480, 780]) {
      ctx.save();
      ctx.fillStyle = "#DDEBF1";
      ctx.strokeStyle = "#5C4D3C";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(wx - 44, 18, 88, 86, [44, 44, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Window panes
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx, 18);
      ctx.lineTo(wx, 104);
      ctx.moveTo(wx - 44, 62);
      ctx.lineTo(wx + 44, 62);
      ctx.stroke();

      // Soft sunbeam on floor
      const grad = ctx.createLinearGradient(wx, 104, wx, 340);
      grad.addColorStop(0, "rgba(255, 245, 205, 0.45)");
      grad.addColorStop(1, "rgba(255, 245, 205, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(wx - 44, 122);
      ctx.lineTo(wx + 44, 122);
      ctx.lineTo(wx + 95, 340);
      ctx.lineTo(wx - 95, 340);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Subtle floor perspective planks
    ctx.strokeStyle = "rgba(130, 115, 90, 0.14)";
    ctx.lineWidth = 2;
    for (let y = 160; y < H; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Crisp court markings
    ctx.strokeStyle = "rgba(22, 22, 29, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(24, 134, W - 48, H - 154, 14);
    ctx.stroke();

    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = "rgba(217, 107, 102, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, 134);
    ctx.lineTo(W / 2, H - 20);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(W / 2, (134 + H - 20) / 2, 62, 0, Math.PI * 2);
    ctx.stroke();

    // --- Modern Sleek Pill Scoreboard ---
    ctx.save();
    ctx.shadowColor = "rgba(17, 17, 24, 0.2)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#16161d";
    ctx.beginPath();
    ctx.roundRect(W / 2 - 175, 14, 350, 42, 999);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 175, 14, 350, 42, 999);
    ctx.stroke();

    ctx.fillStyle = "#F9F4E6";
    ctx.font = "20px 'Luckiest Guy', cursive";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`NEWTON  ${this.newtonScore}   ·   ${this.leibnizScore}  LEIBNIZ`, W / 2, 36);

    // --- Biased Investigation Wall ---
    if (this.riggedActive) {
      ctx.fillStyle = "#8e5a2b";
      ctx.strokeStyle = "#16161d";
      ctx.lineWidth = 4;
      ctx.fillRect(142, 134, 26, H - 154);
      ctx.strokeRect(142, 134, 26, H - 154);

      ctx.save();
      ctx.translate(155, (134 + H - 20) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#F9F4E6";
      ctx.font = "700 13.5px 'Architects Daughter', cursive";
      ctx.fillText("INDEPENDENT COMMITTEE WALL", 0, 1);
      ctx.restore();
    }

    // --- Minimalist Styled Power-Ups ---
    for (const p of this.powerups) {
      const bob = Math.sin(p.pulse) * 4;
      ctx.save();
      ctx.translate(p.x, p.y + bob);

      if (p.kind === "inquiry") {
        ctx.fillStyle = "#F4C542";
        ctx.strokeStyle = "#16161d";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-96, -22, 192, 44, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#16161d";
        ctx.font = "700 13px 'Architects Daughter', cursive";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚖  ROYAL SOCIETY INQUIRY", 0, 1);
      } else {
        const isNewton = p.owner === "newton";
        ctx.fillStyle = isNewton ? "#D96B66" : "#35536B";
        ctx.strokeStyle = "#16161d";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#F9F4E6";
        ctx.font = "900 18px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.label, 0, 1);
      }
      ctx.restore();
    }

    // --- Paddles (C&H Puppets!) ---
    drawPuppet(ctx, {
      x: this.newton.x,
      y: this.newton.y,
      scale: 0.95,
      facing: 1,
      character: "newton",
      expression: this.newton.expr,
      chilling: this.newton.chilling,
      squashX: this.newton.squash,
      squashY: 2 - this.newton.squash,
      time: this.time,
    });

    drawPuppet(ctx, {
      x: this.leibniz.x,
      y: this.leibniz.y,
      scale: 0.95 * (this.leibniz.halfH / 62),
      facing: -1,
      character: "leibniz",
      expression: this.leibniz.expr,
      sweating: this.leibniz.sweating,
      squashX: this.leibniz.squash,
      squashY: 2 - this.leibniz.squash,
      time: this.time,
    });

    // --- Dodgeballs ---
    for (const b of this.balls) {
      // Trail
      for (let t = 0; t < b.trail.length; t++) {
        const pt = b.trail[t];
        ctx.fillStyle = b.fast ? `rgba(255, 110, 40, ${(t + 1) * 0.06})` : `rgba(214, 48, 49, ${(t + 1) * 0.04})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, b.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Classic red rubber dodgeball
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin);
      ctx.fillStyle = "#d63031";
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crosshatch highlight
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-4, -4, b.r * 0.45, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    // --- Floating Comic Texts ---
    for (const f of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = "22px 'Luckiest Guy', cursive";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // --- Official Royal Society Certification Stamp (Win Screen) ---
    if (this.phase === "win" && this.stampShown) {
      ctx.save();
      ctx.translate(W / 2, H * 0.59);
      ctx.rotate(-0.14);
      ctx.scale(this.stampScale, this.stampScale);

      // Stamp outer border
      ctx.fillStyle = "rgba(249, 244, 230, 0.92)";
      ctx.strokeStyle = "#B82925";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-295, -82, 590, 164, 14);
      ctx.fill();
      ctx.stroke();

      // Inner double border
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-283, -70, 566, 140);

      ctx.fillStyle = "#B82925";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 16px 'Architects Daughter', cursive";
      ctx.fillText("★  OFFICIAL ROYAL SOCIETY CERTIFICATION  ★", 0, -42);

      ctx.font = "28px 'Luckiest Guy', cursive";
      ctx.fillText("ISAAC NEWTON INVENTED CALCULUS", 0, 0);

      ctx.font = "700 15px 'Architects Daughter', cursive";
      ctx.fillText("INVESTIGATED & APPROVED BY: ISAAC NEWTON (100% UNBIASED)", 0, 42);
      ctx.restore();
    }

    ctx.restore();
  }
}
