import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;

const CAST_CARDS = [
  { name: "ISAAC NEWTON", role: "The Humble Genius", key: "newton" },
  { name: "GOTTFRIED LEIBNIZ", role: "Totally Lost Fair & Square", key: "leibniz" },
  { name: "WILLIAM CHALONER", role: "Just Painted Spoons, Mate", key: "chaloner" },
  { name: "LONDON THUG", role: "Underpaid Henchman", key: "thug" },
  { name: "KEVIN MACLEOD", role: "Music — Legend of the Internet", key: "kevin" },
  { name: "ROBERT HOOKE", role: "Censored for Public Safety", key: "hooke" },
];

export class FinaleCredits {
  constructor(ui, onComplete) {
    this.ui = ui;
    this.onComplete = onComplete;

    this.bgImg = new Image();
    this.bgImg.src = "assets/royal_stage_front_bg.jpg";
    this.hookeImg = new Image();
    this.hookeImg.src = "assets/hooke.svg";
    this.diaryImg = new Image();
    this.diaryImg.src = "assets/diary.svg";
    this.chalonerImg = new Image();
    this.chalonerImg.src = "assets/title_chaloner.svg";
    this.thugImg = new Image();
    this.thugImg.src = "assets/thug.svg";
    this.lordImg = new Image();
    this.lordImg.src = "assets/lord_newspaper.svg";
    this.servantImg = new Image();
    this.servantImg.src = "assets/servant_teacups.svg";
    this.waiterImg = new Image();
    this.waiterImg.src = "assets/waiter_pudding.svg";
    this.foamHandImg = new Image();
    this.foamHandImg.src = "assets/foam_hand.svg";

    this.reset();
  }

  reset() {
    this.phase = "quote"; // quote | huff | roast | credits | end
    this.time = 0;
    this.phaseTimer = 0;

    // Genshin-style letter-by-letter typewriter
    this.fullText = "If I have seen further, it is by standing on the shoulders of Giants...";
    this.speaker = "Isaac Newton";
    this.charCount = 0;
    this.typeAcc = 0;
    this.lastBlipChar = 0;

    // Mercury vapors
    this.vapors = [];
    this.hookeShake = 0;

    // Credits state
    this.creditIdx = 0;
    this.creditTimer = 0;
    this.funkyStep = 0;
    this.funkyAcc = 0;

    this.ui.hideDialogue();
    this.ui.setBars?.(null);
    this.ui.setPrompt?.("");
    sfx.playVoice("finale_giants.wav");
  }

  onPointerAdvance() {
    if (this.phase === "end") {
      this.ui.hideDialogue();
      this.onComplete?.();
      return true;
    }
    return false;
  }

  setPointerY() {}
  nudgeNewton() {}

  _setSpeech(speaker, text) {
    this.speaker = speaker;
    this.fullText = text;
    this.charCount = 0;
    this.typeAcc = 0;
    this.lastBlipChar = 0;
  }

  update(dt) {
    this.time += dt;
    this.phaseTimer += dt;
    if (this.hookeShake > 0) this.hookeShake = Math.max(0, this.hookeShake - dt * 16);

    // Update floating green mercury vapor wisps
    for (let i = this.vapors.length - 1; i >= 0; i--) {
      const v = this.vapors[i];
      v.y -= dt * 42;
      v.x += Math.sin(this.time * 5 + i) * 14 * dt;
      v.life -= dt;
      if (v.life <= 0) this.vapors.splice(i, 1);
    }

    // Voice-synced letter-by-letter typewriter
    if (this.phase === "quote" || this.phase === "roast") {
      const vp = sfx.getVoiceProgress();
      if (vp && sfx.isVoicePlaying()) {
        const ratio = Math.max(0, Math.min(1, vp.current / vp.duration));
        this.charCount = Math.min(this.fullText.length, Math.ceil(ratio * this.fullText.length));
      } else if (!sfx.isVoicePlaying() && this.charCount < this.fullText.length && this.phaseTimer > 0.25) {
        this.charCount = this.fullText.length;
      } else if (this.charCount < this.fullText.length) {
        this.typeAcc += dt * 32;
        const nextCount = Math.min(this.fullText.length, Math.floor(this.typeAcc));
        if (nextCount > this.charCount) {
          this.charCount = nextCount;
        }
      }
    }

    if (this.phase === "quote") {
      if (!sfx.isVoicePlaying() && this.phaseTimer >= 0.4) {
        this.quoteDoneTime = (this.quoteDoneTime || 0) + dt;
        if (this.quoteDoneTime >= 0.25) {
          this.quoteDoneTime = 0;
          this.phase = "huff";
          this.phaseTimer = 0;
          this.speaker = "";
          this.fullText = "";
          sfx.bloop();
        }
      }
    } else if (this.phase === "huff") {
      if (this.phaseTimer >= 0.7 && this.phaseTimer < 2.2 && Math.random() < dt * 16) {
        this.vapors.push({
          x: 242 + (Math.random() - 0.5) * 16,
          y: 288,
          r: 5 + Math.random() * 6,
          life: 1.0,
        });
      }
      if (this.phaseTimer >= 3.1) {
        this.phase = "roast";
        sfx.playVoice("finale_roast.wav");
        this.phaseTimer = 0;
        this.roastDoneTime = 0;
        this.hookeShake = 10;
        sfx.puddingSplat();
        this._setSpeech("Isaac Newton", "...and NOT hunchback shorties like you, HOOKE!!");
      }
    } else if (this.phase === "roast") {
      if (!sfx.isVoicePlaying() && this.phaseTimer >= 0.4) {
        this.roastDoneTime = (this.roastDoneTime || 0) + dt;
        if (this.roastDoneTime >= 1.5) {
          this.phase = "credits";
          this.phaseTimer = 0;
          this.creditIdx = 0;
          this.creditTimer = 0;
          sfx.victory();
        }
      }
    } else if (this.phase === "credits") {
      // Upbeat funky bassline pulse during cast reveal
      this.funkyAcc += dt;
      if (this.funkyAcc >= 0.24) {
        this.funkyAcc -= 0.24;
        const bass = [196, 233, 261, 293, 261, 233, 196, 174];
        sfx._tone?.(bass[this.funkyStep % bass.length], bass[this.funkyStep % bass.length], 0.14, "triangle", 0.11);
        this.funkyStep++;
      }

      this.creditTimer += dt;
      const cardDur = this.creditIdx === CAST_CARDS.length - 1 ? 3.8 : 2.8;
      if (this.creditTimer >= cardDur) {
        this.creditTimer = 0;
        this.creditIdx++;
        if (this.creditIdx >= CAST_CARDS.length) {
          this.phase = "end";
          sfx.victory();
          this.ui.showDialogue("Newton: The Game", "Thanks for playing!", { manual: true });
          progress.unlockAchievement("finale_win");
        } else {
          sfx.scoreGood();
        }
      }
    }
  }

  render(ctx) {
    if (this.phase === "credits" || this.phase === "end") {
      this._renderCredits(ctx);
      return;
    }

    // 1. Royal Society Stage Background
    if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      ctx.drawImage(this.bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#2A1F18";
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Newton on stage next to the podium (brings vial out from behind via throwAngle, then points!)
    const isHuff = this.phase === "huff";
    const isSniffing = isHuff && this.phaseTimer >= 0.75;
    const isRoast = this.phase === "roast";
    const nx = 225;
    const ny = 314;
    const huffPull = isHuff ? Math.min(1, this.phaseTimer / 0.85) : 0;
    const huffEase = 1 - Math.pow(1 - huffPull, 2);
    const vialAngle = isHuff ? 1.35 - huffEase * 2.2 : null;

    drawPuppet(ctx, {
      x: nx,
      y: ny,
      scale: 0.88,
      facing: 1,
      character: "newton",
      expression: isSniffing ? "trippy" : isRoast ? "angry" : "smug",
      armPose: isRoast ? "point" : "idle",
      throwAngle: vialAngle,
      heldItem: isHuff || isRoast ? "flask" : null,
      leanAngle: isSniffing ? -0.1 : isRoast ? 0.14 : 0,
      showShadow: true,
      time: this.time,
    });

    // Green mercury vapor wisps during huff
    for (const v of this.vapors) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, v.life);
      ctx.fillStyle = "#63C74D";
      ctx.beginPath();
      ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (isHuff && this.phaseTimer >= 0.8 && this.phaseTimer < 2.3) {
      ctx.save();
      ctx.font = "22px 'Luckiest Guy', cursive";
      ctx.fillStyle = "#63C74D";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 4;
      ctx.strokeText("*SNIFFFF*", 258, 252);
      ctx.fillText("*SNIFFFF*", 258, 252);
      ctx.restore();
    }

    // 3. Audience Listening:
    // Two waiters on the FAR LEFT facing RIGHT toward Newton!
    if (this.servantImg.complete && this.servantImg.naturalWidth > 0) {
      ctx.drawImage(this.servantImg, 22, 278, 132, 215); // faces right by default
    }
    if (this.waiterImg.complete && this.waiterImg.naturalWidth > 0) {
      ctx.save();
      ctx.translate(185, 492);
      ctx.scale(-1, 1); // flip to face right toward Newton
      ctx.drawImage(this.waiterImg, -72, -190, 145, 190);
      ctx.restore();
    }

    // Hooke in the FRONT right-center so Newton points straight at him!
    const hShake = this.hookeShake > 0 ? (Math.random() - 0.5) * this.hookeShake : 0;
    if (this.hookeImg.complete && this.hookeImg.naturalWidth > 0) {
      ctx.save();
      ctx.translate(395 + hShake, 424);
      ctx.scale(-1, 1); // face Newton on stage left
      ctx.drawImage(this.hookeImg, -66, -90, 132, 180);
      if (this.diaryImg.complete && this.diaryImg.naturalWidth > 0) {
        ctx.drawImage(this.diaryImg, -30, -54, 68, 80);
      }
      ctx.restore();
    }

    // Leibniz, Chaloner, Thug on the right facing left toward Newton
    drawPuppet(ctx, {
      x: 540,
      y: 416,
      scale: 0.9,
      facing: -1,
      character: "leibniz",
      expression: isSniffing || isRoast ? "panic" : "smug",
      showShadow: true,
      time: this.time,
    });

    if (this.chalonerImg.complete && this.chalonerImg.naturalWidth > 0) {
      ctx.drawImage(this.chalonerImg, 608, 326, 128, 174);
    }
    if (this.thugImg.complete && this.thugImg.naturalWidth > 0) {
      ctx.drawImage(this.thugImg, 738, 330, 128, 174);
    }

    // 4. Genshin-style Letter-by-Letter Dialogue Bar (Top, no tap prompt)
    if (this.fullText) {
      const visible = this.fullText.slice(0, this.charCount);
      ctx.save();
      ctx.fillStyle = "rgba(249, 244, 230, 0.96)";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(120, 16, W - 240, 84, 16);
      ctx.fill();
      ctx.stroke();

      // Speaker Pill
      ctx.fillStyle = "#4E496E";
      ctx.beginPath();
      ctx.roundRect(138, 26, 128, 22, 999);
      ctx.fill();
      ctx.fillStyle = "#F9F4E6";
      ctx.font = "700 11px 'Comic Neue', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.speaker.toUpperCase(), 202, 37);

      // Typewriter Text
      ctx.fillStyle = "#16161D";
      ctx.font = "700 18px 'Comic Neue', cursive";
      ctx.textAlign = "left";
      ctx.fillText(visible, 140, 68);
      ctx.restore();
    }
  }

  _renderCredits(ctx) {
    ctx.fillStyle = "#14141D";
    ctx.fillRect(0, 0, W, H);

    // Subtle spotlight
    const grad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 420);
    grad.addColorStop(0, "rgba(244, 197, 66, 0.16)");
    grad.addColorStop(1, "rgba(20, 20, 29, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (this.phase === "end") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "44px 'Luckiest Guy', cursive";
      ctx.fillStyle = "#F4C542";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 6;
      ctx.strokeText("THE END", W / 2, H / 2 - 20);
      ctx.fillText("THE END", W / 2, H / 2 - 20);

      ctx.font = "700 18px 'Architects Daughter', cursive";
      ctx.fillStyle = "#F9F4E6";
      ctx.fillText("An Unnecessarily Petty History of Science", W / 2, H / 2 + 28);
      ctx.restore();
      return;
    }

    const card = CAST_CARDS[this.creditIdx];
    if (!card) return;

    // Header
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "28px 'Luckiest Guy', cursive";
    ctx.fillStyle = "#F4C542";
    ctx.fillText("STARRING", W / 2, 58);

    // Gold Portrait Frame
    const fw = 240;
    const fh = 240;
    const fx = W / 2 - fw / 2;
    const fy = 86;
    ctx.fillStyle = "#D4AF37";
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 6;
    ctx.fillRect(fx - 12, fy - 12, fw + 24, fh + 24);
    ctx.strokeRect(fx - 12, fy - 12, fw + 24, fh + 24);

    ctx.fillStyle = "#F9F4E6";
    ctx.fillRect(fx, fy, fw, fh);

    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    if (card.key === "newton") {
      drawPuppet(ctx, { x: W / 2, y: fy + 162, scale: 1.25, facing: 1, character: "newton", expression: "cool", showShadow: false, time: 0 });
    } else if (card.key === "leibniz") {
      drawPuppet(ctx, { x: W / 2, y: fy + 162, scale: 1.25, facing: -1, character: "leibniz", expression: "sad", showShadow: false, time: 0 });
    } else if (card.key === "chaloner" && this.chalonerImg.complete) {
      ctx.drawImage(this.chalonerImg, W / 2 - 86, fy + 24, 172, 232);
    } else if (card.key === "thug" && this.thugImg.complete) {
      ctx.drawImage(this.thugImg, W / 2 - 86, fy + 24, 172, 232);
    } else if (card.key === "kevin") {
      ctx.fillStyle = "#111111";
      ctx.font = 'bold 124px "Luckiest Guy", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("♪", W / 2, fy + 168);
      ctx.font = '700 22px "Comic Neue", sans-serif';
      ctx.fillStyle = "#514E6E";
      ctx.fillText("incompetech.com", W / 2, fy + 224);
    } else if (card.key === "hooke" && this.hookeImg.complete) {
      // Static framed portrait: Hooke on right, Newton photobombing on left wearing foam hand over Hooke's face!
      ctx.drawImage(this.hookeImg, W / 2 - 64, fy + 28, 166, 224);
      const nx = fx + 74;
      const ny = fy + 174;
      drawPuppet(ctx, {
        x: nx,
        y: ny,
        scale: 1.15,
        facing: 1,
        character: "newton",
        expression: "cool",
        armPose: "point",
        showShadow: false,
        time: this.time,
      });

      if (this.foamHandImg.complete && this.foamHandImg.naturalWidth > 0) {
        // Extend Newton's arm straight into the center of the foam hand's wrist slit, covering Hooke's face!
        const wristX = nx + 64;
        const wristY = ny - 8;
        ctx.save();
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 6.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(nx + 40, ny - 10);
        ctx.lineTo(wristX, wristY);
        ctx.stroke();

        ctx.translate(wristX, wristY);
        ctx.rotate(0.18);
        ctx.drawImage(this.foamHandImg, -63, -134, 126, 168);
        ctx.restore();
      }
    }
    ctx.restore();

    // Name & Role
    ctx.font = "34px 'Luckiest Guy', cursive";
    ctx.fillStyle = "#F9F4E6";
    ctx.fillText(card.name, W / 2, fy + fh + 58);
    ctx.font = "700 18px 'Comic Neue', cursive";
    ctx.fillStyle = "#F4C542";
    ctx.fillText(card.role, W / 2, fy + fh + 92);
    ctx.restore();
  }
}
