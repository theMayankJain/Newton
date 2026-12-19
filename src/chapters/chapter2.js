import { drawPuppet } from "../engine/puppet.js";
import { sfx } from "../engine/audio.js";
import { progress } from "../engine/progress.js";

const W = 960;
const H = 540;

const INTRO_LINES = [
  {
    speaker: "Newton (High on Mercury)",
    text: "Whoa... these ancient Eastern manuscripts... they hold the secret recipe for GOLD!",
    pitch: 280,
    expr: "trippy",
    voice: "ch2_intro_1.wav",
  },
  {
    speaker: "Newton",
    text: "Help me translate each scholar's script! Surely one of them turns lead into gold...",
    pitch: 245,
    expr: "smug",
    voice: "ch2_intro_2.wav",
  },
];

export class Chapter2GoldFormula {
  constructor(ui, onNextChapter) {
    this.ui = ui;
    this.onNextChapter = onNextChapter;

    // Preload generated illustrated assets
    this.bgImg = new Image();
    this.bgImg.src = "assets/study_bg.jpg";
    this.scrollImg = new Image();
    this.scrollImg.src = "assets/scroll.svg";

    this.reset();
  }

  reset() {
    this.phase = "intro"; // "intro" | "decode" | "pre_scribble" | "scribble" | "pre_stamp" | "win"
    this.time = 0;
    this.introIdx = 0;
    this.shake = 0;
    this.newtonExpr = "trippy";
    this.bannerTimer = 0;
    this.floatingTexts = [];
    this.winDialogueTimer = 0;
    this.winDialogueShown = false;

    // Real historical scholars with authentic Sanskrit (Devanagari) & Arabic scripts
    this.slots = [
      {
        id: 0,
        x: 702,
        y: 168,
        scholar: "Bhāskara II · 1150 AD",
        nativeScript: "आकर्षण · तत्कालिक गति",
        clue: "“Earth's pull & falling bodies”",
        expectedTileId: 1,
        filled: null,
        bounce: 0,
      },
      {
        id: 1,
        x: 702,
        y: 240,
        scholar: "Ibn al-Haytham · 1021 AD",
        nativeScript: "كتاب المناظر · انعكاس",
        clue: "“Light prisms & laws of motion”",
        expectedTileId: 0,
        filled: null,
        bounce: 0,
      },
      {
        id: 2,
        x: 702,
        y: 312,
        scholar: "Madhava of Kerala · 1380 AD",
        nativeScript: "अनन्त श्रेणी · कलन",
        clue: "“Infinite series & rates of change”",
        expectedTileId: 2,
        filled: null,
        bounce: 0,
      },
    ];

    // Scrambled order
    this.tiles = [
      { id: 0, label: "Optics & F = ma", x: 380, y: 472, homeX: 380, homeY: 472, placed: false },
      { id: 2, label: "Calculus (dy/dx)", x: 575, y: 472, homeX: 575, homeY: 472, placed: false },
      { id: 1, label: "Gravity (Gm₁m₂/r²)", x: 775, y: 472, homeX: 775, homeY: 472, placed: false },
    ];

    this.draggingTile = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    // Phase 2: Scribble out real authors (track actual horizontal coverage across 435..805)
    this.scribblePoints = [];
    this.scribbleBuckets = new Set();
    this.isScribbling = false;
    this.scribbleProgress = 0;
    this.stampScale = 0;

    this._showIntroLine();
  }

  _showIntroLine() {
    const line = INTRO_LINES[this.introIdx];
    if (!line) {
      this.ui.hideDialogue();
      this.phase = "decode";
      this._showBanner("DRAG EACH FORMULA ONTO ITS MATCHING ANCIENT SCRIPT!", 3.2);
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

  _addFloat(x, y, text, color = "#514E6E") {
    this.floatingTexts.push({ x, y, text, color, life: 1.6 });
  }

  onPointerAdvance() {
    if (this.phase === "intro") {
      this.introIdx++;
      this._showIntroLine();
      return true;
    }
    if (this.phase === "pre_scribble") {
      this.ui.hideDialogue();
      this.phase = "scribble";
      this._showBanner("SCRIBBLE OUT THEIR NAMES!", 3.8);
      return true;
    }
    if (this.phase === "pre_stamp") {
      this.ui.hideDialogue();
      this.phase = "win";
      this.stampScale = 2.8;
      this.shake = 18;
      this.winDialogueTimer = 1.6;
      this.winDialogueShown = false;
      sfx.stampThud();
      return true;
    }
    if (this.phase === "win" && this.winDialogueShown) {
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
    if (this.phase === "decode") {
      for (const t of this.tiles) {
        if (!t.placed && Math.abs(cx - t.x) < 92 && Math.abs(cy - t.y) < 28) {
          this.draggingTile = t;
          this.dragOffsetX = cx - t.x;
          this.dragOffsetY = cy - t.y;
          sfx.wallBounce();
          return;
        }
      }
    } else if (this.phase === "scribble") {
      this.isScribbling = true;
      this.scribblePoints.push(null); // separate stroke
      this._recordScribble(cx, cy);
    }
  }

  onPointerMove(cx, cy) {
    if (this.phase === "decode" && this.draggingTile) {
      this.draggingTile.x = cx - this.dragOffsetX;
      this.draggingTile.y = cy - this.dragOffsetY;
    } else if (this.phase === "scribble" && this.isScribbling) {
      this._recordScribble(cx, cy);
    }
  }

  onPointerUp() {
    if (this.phase === "decode" && this.draggingTile) {
      const tile = this.draggingTile;
      this.draggingTile = null;

      const targetSlot = this.slots.find(
        (s) => !s.filled && Math.abs(tile.x - s.x) < 120 && Math.abs(tile.y - s.y) < 42
      );

      if (targetSlot) {
        if (targetSlot.expectedTileId === tile.id) {
          this._snapTileToSlot(tile, targetSlot);
        } else {
          targetSlot.bounce = 1;
          this.shake = 6;
          sfx.scoreBad();
          this._addFloat(targetSlot.x, targetSlot.y - 32, "NOPE! READ THE CLUE!", "#B82925");
          sfx.playVoice("ch2_wrong.wav");
          tile.x = tile.homeX;
          tile.y = tile.homeY;
        }
      } else {
        tile.x = tile.homeX;
        tile.y = tile.homeY;
      }
    } else if (this.phase === "scribble") {
      this.isScribbling = false;
    }
  }

  _snapTileToSlot(tile, slot) {
    tile.placed = true;
    tile.x = slot.x;
    tile.y = slot.y;
    slot.filled = tile.label;
    this.shake = 6;
    sfx.powerup();

    // Progressively disappointed that it's science/math instead of GOLD!
    const doneCount = this.slots.filter((s) => s.filled).length;
    if (doneCount === 1) {
      this.newtonExpr = "deadpan";
      this._addFloat(slot.x, slot.y - 32, "...JUST SCIENCE?! WHERE'S THE GOLD?!", "#8B4513");
      sfx.playVoice("ch2_match_1.wav");
    } else if (doneCount === 2) {
      this.newtonExpr = "angry";
      this._addFloat(slot.x, slot.y - 32, "UGH! I CAN'T PAY RENT WITH THIS!", "#B82925");
      sfx.playVoice("ch2_match_2.wav");
    } else {
      this.newtonExpr = "sad";
      this._addFloat(slot.x, slot.y - 32, "NERD MATH?! NO GOLD AT ALL?!", "#B82925");
      sfx.playVoice("ch2_match_3.wav");
    }

    if (doneCount === this.slots.length) {
      this.phase = "pre_scribble";
      this.ui.hideBanner();
      sfx.speakBlip(215);
      this.ui.showDialogue(
        "Newton",
        "Zero gold. Just stupid physics! Wait... 'Bhāskara, Ibn al-Haytham, and Madhava'?! Those names are way too hard to spell. Let me fix that typo.",
        { voice: "ch2_typo.wav" }
      );
    }
  }

  _recordScribble(cx, cy) {
    if (cx > 425 && cx < 815 && cy > 346 && cy < 394) {
      this.scribblePoints.push({ x: cx, y: cy });
      // Divide 435..805 into 16 horizontal buckets; require >= 75% (12 buckets) covered!
      const bucket = Math.max(0, Math.min(15, Math.floor(((cx - 435) / 370) * 16)));
      this.scribbleBuckets.add(bucket);
      this.scribbleProgress = Math.min(1, this.scribbleBuckets.size / 12);
      if (this.scribblePoints.length % 4 === 0) sfx.paperScratch();

      if (this.scribbleProgress >= 1) {
        this.isScribbling = false;
        this.phase = "pre_stamp";
        this.newtonExpr = "smug";
        this.ui.hideBanner();
        sfx.speakBlip(260);
        this.ui.showDialogue(
          "Newton",
          "Well, if there's no gold, I'm at least taking full credit. Time to make it official...",
          { voice: "ch2_official.wav" }
        );
      }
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
    for (const s of this.slots) {
      if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - dt * 4);
    }
    if (this.phase === "win") {
      this.stampScale += (1 - this.stampScale) * Math.min(1, dt * 14);
      if (!this.winDialogueShown) {
        this.winDialogueTimer -= dt;
        if (this.winDialogueTimer <= 0) {
          this.winDialogueShown = true;
          this.ui.showDialogue(
            "Royal Society Archives",
            "And that is how Isaac Newton single-handedly invented everything.",
            { manual: true, voice: "ch2_narrator.wav" }
          );
          progress.unlockAchievement("ch2_win");
        }
      }
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= dt * 34;
      f.life -= dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // --- Illustrated Alchemist Study Background ---
    if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      ctx.drawImage(this.bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#221D28";
      ctx.fillRect(0, 0, W, H);
    }

    // --- Newton Puppet BEHIND the Oak Desk (in the empty archway space) ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, 392);
    ctx.clip();
    drawPuppet(ctx, {
      x: 248,
      y: 368,
      scale: 1.42,
      facing: 1,
      character: "newton",
      expression: this.newtonExpr,
      time: this.time,
    });
    ctx.restore();

    // Redraw foreground desk + flasks over Newton's lower body so he sits naturally behind the table
    if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      const sy = Math.floor((392 / H) * this.bgImg.naturalHeight);
      const sh = this.bgImg.naturalHeight - sy;
      ctx.drawImage(this.bgImg, 0, sy, this.bgImg.naturalWidth, sh, 0, 392, W, H - 392);
    }

    // --- Illustrated Ancient Parchment Scroll (Shifted slightly right, clear of Newton) ---
    if (this.scrollImg.complete && this.scrollImg.naturalWidth > 0) {
      ctx.drawImage(this.scrollImg, 310, 18, 620, 428);
    }

    // Scroll header
    ctx.fillStyle = "#4A3420";
    ctx.font = "700 12.5px 'Architects Daughter', cursive";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ANCIENT COMPENDIUM OF NATURAL SECRETS", 620, 104);

    // --- 3 Scholar Clue Rows ---
    for (const s of this.slots) {
      const wobble = Math.sin(s.bounce * 24) * 6;
      ctx.save();
      ctx.translate(wobble, 0);

      // Left: Scholar + Authentic Native Script + Clue
      ctx.fillStyle = "rgba(222, 198, 150, 0.72)";
      ctx.strokeStyle = "#6E5230";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(416, s.y - 30, 206, 60, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3B2816";
      ctx.font = "700 11.5px 'Architects Daughter', cursive";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(s.scholar, 426, s.y - 16);

      ctx.fillStyle = "#7D2E28";
      ctx.font = "700 12.5px 'Segoe UI', sans-serif";
      ctx.fillText(s.nativeScript, 426, s.y + 1);

      ctx.fillStyle = "#5C452C";
      ctx.font = "italic 10.5px Georgia, serif";
      ctx.fillText(s.clue, 426, s.y + 17);

      // Right: Formula Drop Slot (well inside parchment)
      ctx.save();
      if (s.filled) {
        ctx.fillStyle = "#D4EFDF";
        ctx.strokeStyle = "#1E8449";
      } else {
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.strokeStyle = "#8C7558";
        ctx.setLineDash([6, 4]);
      }
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(634, s.y - 25, 166, 50, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = s.filled ? "#145A32" : "#8C7558";
      ctx.font = s.filled ? "900 13.5px Georgia, serif" : "700 11.5px 'Architects Daughter', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.filled || "Drop Formula", 717, s.y);
      ctx.restore();
    }

    // --- Bottom Author Credit Line ---
    ctx.fillStyle = "#3B2816";
    ctx.font = "700 12.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Authors: Bhāskara II · Ibn al-Haytham · Madhava", 620, 368);

    if (this.phase === "scribble") {
      ctx.strokeStyle = "#B82925";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(425, 350, 390, 34, 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Red ink scribbles
    if (this.scribblePoints.length > 1) {
      ctx.strokeStyle = "#B82925";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      let penDown = false;
      for (let i = 0; i < this.scribblePoints.length; i++) {
        const pt = this.scribblePoints[i];
        if (!pt) {
          penDown = false;
          continue;
        }
        if (!penDown) {
          ctx.moveTo(pt.x, pt.y);
          penDown = true;
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      ctx.stroke();
    }

    // --- Draggable Formula Tiles ---
    if (this.phase === "decode") {
      for (const t of this.tiles) {
        if (t.placed) continue;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.shadowColor = "rgba(0,0,0,0.4)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = "#514E6E";
        ctx.strokeStyle = "#16161d";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-86, -23, 172, 46, 10);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#F9F4E6";
        ctx.font = "800 14px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.label, 0, 1);
        ctx.restore();
      }
    }

    // --- Giant Plagiarized Stamp (Centered on Scroll, NEVER covered!) ---
    if (this.phase === "win") {
      ctx.save();
      ctx.translate(620, 240);
      ctx.rotate(-0.1);
      ctx.scale(this.stampScale, this.stampScale);

      ctx.fillStyle = "rgba(249, 244, 230, 0.96)";
      ctx.strokeStyle = "#B82925";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-215, -46, 430, 92, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#B82925";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 12px 'Architects Daughter', cursive";
      ctx.fillText("★  100% ORIGINAL DISCOVERY  ★", 0, -20);
      ctx.font = "26px 'Luckiest Guy', cursive";
      ctx.fillText("BY SIR ISAAC NEWTON", 0, 12);
      ctx.restore();
    }

    // --- Floating Texts ---
    for (const f of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = "700 16px 'Architects Daughter', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
