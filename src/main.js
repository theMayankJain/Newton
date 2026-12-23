import { Chapter1MercuryLab } from "./chapters/chapter1.js";
import { Chapter2GoldFormula } from "./chapters/chapter2.js";
import { Chapter3PortraitSabotage } from "./chapters/chapter3.js";
import { Chapter4AppleIncident } from "./chapters/chapter4.js";
import { Chapter5MintVigilante } from "./chapters/chapter5.js";
import { Chapter6CalculusDuel } from "./chapters/chapter6.js";
import { FinaleCredits } from "./chapters/finale.js";
import { drawPuppet } from "./engine/puppet.js";
import { sfx } from "./engine/audio.js";
import { progress, ACHIEVEMENTS, CHAPTER_ORDER } from "./engine/progress.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const LOGICAL_W = 960;
const LOGICAL_H = 540;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const targetW = Math.max(LOGICAL_W, Math.round(rect.width * dpr));
  const targetH = Math.max(LOGICAL_H, Math.round(rect.height * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const dialogueBox = document.getElementById("dialogue-box");
const dialogueSpeaker = document.getElementById("dialogue-speaker");
const dialogueText = document.getElementById("dialogue-text");
const dialogueHint = document.getElementById("dialogue-hint");
const promptBanner = document.getElementById("prompt-banner");
const muteBtn = document.getElementById("mute-btn");
const autoBtn = document.getElementById("auto-btn");
const settingsBtn = document.getElementById("settings-btn");
const settingsPopover = document.getElementById("settings-popover");
const settingsSoundBtn = document.getElementById("settings-sound-btn");
const settingsSoundVal = document.getElementById("settings-sound-val");
const settingsMusicBtn = document.getElementById("settings-music-btn");
const settingsMusicVal = document.getElementById("settings-music-val");
const settingsAutoBtn = document.getElementById("settings-auto-btn");
const settingsAutoVal = document.getElementById("settings-auto-val");
const chButtons = document.querySelectorAll(".ch-btn");

let autoDialogue = localStorage.getItem("newton_auto_dialogue") !== "false";
const dlgState = {
  visible: false,
  fullText: "",
  chars: 0,
  acc: 0,
  holdTimer: 0,
  manual: false,
};

const ui = {
  showDialogue(speaker, text, opts = {}) {
    dialogueSpeaker.textContent = speaker;
    dlgState.visible = true;
    dlgState.fullText = text || "";
    dlgState.manual = Boolean(opts.manual);
    dlgState.voiced = Boolean(opts.voice);
    dlgState.acc = 0;
    dlgState.holdTimer = 0;

    if (autoDialogue) {
      dlgState.chars = 0;
      dialogueText.textContent = "";
      dialogueHint?.classList.toggle("hidden", !dlgState.manual);
    } else {
      dlgState.chars = dlgState.fullText.length;
      dialogueText.textContent = dlgState.fullText;
      dialogueHint?.classList.remove("hidden");
    }
    if (opts.voice) {
      sfx.playVoice(opts.voice);
    } else if (!opts.keepVoice) {
      sfx.stopVoice();
    }
    dialogueBox.classList.remove("hidden");
  },
  hideDialogue() {
    dlgState.visible = false;
    sfx.stopVoice();
    dialogueBox.classList.add("hidden");
  },
  showBanner(text) {
    promptBanner.textContent = text;
    promptBanner.classList.remove("hidden");
  },
  hideBanner() {
    promptBanner.classList.add("hidden");
  },
};

function tryAdvanceDialogue() {
  if (dlgState.visible && dlgState.chars < dlgState.fullText.length) {
    dlgState.chars = dlgState.fullText.length;
    dialogueText.textContent = dlgState.fullText;
    return true;
  }
  return chapter.onPointerAdvance();
}

const CHAPTERS = {
  ch1: Chapter1MercuryLab,
  ch2: Chapter2GoldFormula,
  ch3: Chapter3PortraitSabotage,
  ch4: Chapter4AppleIncident,
  ch5: Chapter5MintVigilante,
  ch6: Chapter6CalculusDuel,
  finale: FinaleCredits,
};

const achToast = document.getElementById("ach-toast");
const achToastIcon = document.getElementById("ach-toast-icon");
const achToastTitle = document.getElementById("ach-toast-title");
const trophiesBtn = document.getElementById("trophies-btn");
const trophiesModal = document.getElementById("trophies-modal");
const trophiesCloseBtn = document.getElementById("trophies-close-btn");
const trophiesGrid = document.getElementById("trophies-grid");
const resetProgressBtn = document.getElementById("reset-progress-btn");
let achToastTimer = null;

const SVG_TROPHY = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22h10c0-1.76-.85-3.25-2.03-3.79-.5-.23-.97-.66-.97-1.21v-2.34" fill="#F4C542"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" fill="#F4C542"/></svg>`;
const SVG_LOCK = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
const SVG_CHECK = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#145a32" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px;"><polyline points="20 6 9 17 4 12"/></svg>`;

progress.onAchievement = (ach) => {
  if (!achToast) return;
  achToastIcon.innerHTML = SVG_TROPHY;
  achToastTitle.textContent = ach.title;
  achToast.classList.remove("hidden");
  sfx.scoreGood();
  clearTimeout(achToastTimer);
  achToastTimer = setTimeout(() => achToast.classList.add("hidden"), 3200);
};

function syncChapterButtons() {
  chButtons.forEach((btn) => {
    const key = btn.dataset.ch;
    const unlocked = progress.isUnlocked(key);
    const done = progress.isCompleted(key);
    if (!btn.dataset.baseLabel) btn.dataset.baseLabel = btn.textContent;
    btn.disabled = !unlocked;
    btn.classList.toggle("locked", !unlocked);
    btn.innerHTML = !unlocked
      ? `${SVG_LOCK}${btn.dataset.baseLabel}`
      : done
      ? `${SVG_CHECK}${btn.dataset.baseLabel}`
      : btn.dataset.baseLabel;
  });
}

function renderTrophies() {
  if (!trophiesGrid) return;
  trophiesGrid.innerHTML = ACHIEVEMENTS.map((a) => {
    const has = progress.hasAchievement(a.id);
    return `<div class="ach-card ${has ? "" : "locked"}">
      <span class="ach-card-icon">${has ? SVG_TROPHY : SVG_LOCK}</span>
      <div>
        <div class="ach-card-title">${has ? a.title : "???"}</div>
        <div class="ach-card-desc">${has ? a.desc : "Keep playing (or failing) to unlock."}</div>
      </div>
    </div>`;
  }).join("");
}
let currentKey = "ch1";
let inMenu = true;
let chapter = new CHAPTERS.ch1(ui, () => {});

const titleAssets = {
  newton: Object.assign(new Image(), { src: "assets/title_newton.svg?v=4" }),
  newtonApple: Object.assign(new Image(), { src: "assets/title_apple.svg" }),
  newtonBonk: Object.assign(new Image(), { src: "assets/title_bonk.svg" }),
  hooke: Object.assign(new Image(), { src: "assets/hooke.svg" }),
  chaloner: Object.assign(new Image(), { src: "assets/title_chaloner.svg" }),
  thug: Object.assign(new Image(), { src: "assets/thug.svg" }),
  diary: Object.assign(new Image(), { src: "assets/diary.svg" }),
  prism: Object.assign(new Image(), { src: "assets/prism.svg" }),
  coinBag: Object.assign(new Image(), { src: "assets/coin_bag.svg" }),
  goldBook: Object.assign(new Image(), { src: "assets/gold_book.svg" }),
  bottle: Object.assign(new Image(), { src: "assets/bottle.svg" }),
};

function renderTitleScreen(t) {
  ctx.fillStyle = "#CFE6F5";
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.save();
  ctx.translate(LOGICAL_W / 2, LOGICAL_H / 2 + 10);
  ctx.fillStyle = "rgba(228, 242, 252, 0.72)";
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-28, -420);
    ctx.lineTo(28, -420);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Leibniz + large tilted Comic Sans calculus symbols (no ground shadow, gentle bob)
  drawPuppet(ctx, {
    x: 205,
    y: 245 + Math.sin(t * 2) * 3,
    scale: 0.92,
    facing: 1,
    character: "leibniz",
    expression: "smug",
    showShadow: false,
    time: t,
  });
  ctx.save();
  ctx.font = "38px 'Architects Daughter', cursive";
  ctx.fillStyle = "#4E496E";
  ctx.translate(126, 185 + Math.sin(t * 2.2) * 4);
  ctx.rotate(-0.22);
  ctx.fillText("∫", 0, 0);
  ctx.restore();
  ctx.save();
  ctx.font = "26px 'Architects Daughter', cursive";
  ctx.fillStyle = "#4E496E";
  ctx.translate(238, 172 + Math.cos(t * 2) * 4);
  ctx.rotate(0.18);
  ctx.fillText("dy/dx", 0, 0);
  ctx.restore();

  // Thug + bottle.svg
  if (titleAssets.thug.complete && titleAssets.thug.naturalWidth > 0) {
    ctx.drawImage(titleAssets.thug, 75, 315 + Math.sin(t * 2.1 + 1) * 3, 135, 185);
    if (titleAssets.bottle.complete && titleAssets.bottle.naturalWidth > 0) {
      ctx.drawImage(titleAssets.bottle, 195, 405 + Math.cos(t * 2.3) * 3, 68, 92);
    }
  }

  // Chaloner + coin pouch
  if (titleAssets.chaloner.complete && titleAssets.chaloner.naturalWidth > 0) {
    ctx.drawImage(titleAssets.chaloner, 710, 145 + Math.sin(t * 1.9 + 2) * 3, 142, 192);
    if (titleAssets.coinBag.complete && titleAssets.coinBag.naturalWidth > 0) {
      ctx.save();
      ctx.translate(678, 295 + Math.cos(t * 2.4) * 4);
      ctx.rotate(-0.15);
      ctx.drawImage(titleAssets.coinBag, -31, -39, 62, 78);
      ctx.restore();
    }
  }
  if (titleAssets.hooke.complete && titleAssets.hooke.naturalWidth > 0) {
    const hy = 315 + Math.sin(t * 2.2 + 3) * 3;
    ctx.drawImage(titleAssets.hooke, 735, hy, 132, 180);
    if (titleAssets.diary.complete && titleAssets.diary.naturalWidth > 0) {
      ctx.drawImage(titleAssets.diary, 768, hy + 37, 66, 78);
    }
  }

  // Big Center BONK! Newton (animated bob + falling apple bonk loop)
  const nW = 280;
  const nH = 384;
  const nX = LOGICAL_W / 2 - nW / 2;
  const nY = 78;
  const cycle = t % 3.4;
  const impactAt = 1.45;
  let bobY = Math.sin(t * 1.8) * 2.5;
  let squashX = 1;
  let squashY = 1;

  if (cycle >= impactAt && cycle < impactAt + 0.45) {
    const k = (cycle - impactAt) / 0.45;
    const bounce = Math.sin(k * Math.PI) * Math.exp(-k * 3.2);
    bobY += bounce * 10;
    squashX = 1 + bounce * 0.045;
    squashY = 1 - bounce * 0.045;
  }

  if (titleAssets.newton.complete && titleAssets.newton.naturalWidth > 0) {
    ctx.save();
    ctx.translate(nX + nW / 2, nY + nH);
    ctx.scale(squashX, squashY);
    ctx.drawImage(titleAssets.newton, -nW / 2, -nH + bobY, nW, nH);
    ctx.restore();
  }

  // Animated falling apple & BONK! pop
  if (titleAssets.newtonApple.complete && titleAssets.newtonApple.naturalWidth > 0) {
    if (cycle >= 1.0 && cycle < impactAt) {
      const p = (cycle - 1.0) / (impactAt - 1.0);
      const dropY = -190 * (1 - p * p);
      ctx.drawImage(titleAssets.newtonApple, nX, nY + bobY + dropY, nW, nH);
    } else if (cycle >= impactAt && cycle < 2.25) {
      const p = (cycle - impactAt) / (2.25 - impactAt);
      const bounceX = p * 56;
      const bounceY = -Math.sin(p * Math.PI) * 58 + p * p * 120;
      const rot = p * 1.8;
      const alpha = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
      const ax = nX + nW * (465 / 864);
      const ay = nY + nH * (270 / 1184);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ax + bounceX, ay + bobY + bounceY);
      ctx.rotate(rot);
      ctx.drawImage(titleAssets.newtonApple, -nW * (465 / 864), -nH * (270 / 1184), nW, nH);
      ctx.restore();
    }
  }

  if (
    titleAssets.newtonBonk.complete &&
    titleAssets.newtonBonk.naturalWidth > 0 &&
    cycle >= impactAt &&
    cycle < 2.3
  ) {
    const p = (cycle - impactAt) / (2.3 - impactAt);
    const pop = p < 0.14 ? 0.6 + (p / 0.14) * 0.52 : p < 0.28 ? 1.12 - ((p - 0.14) / 0.14) * 0.12 : 1;
    const alpha = p > 0.68 ? Math.max(0, 1 - (p - 0.68) / 0.32) : 1;
    const bx = nX + nW * (520 / 864);
    const by = nY + nH * (205 / 1184);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(bx, by + bobY);
    ctx.scale(pop, pop);
    ctx.drawImage(titleAssets.newtonBonk, -nW * (520 / 864), -nH * (205 / 1184), nW, nH);
    ctx.restore();
  }
  if (titleAssets.prism.complete && titleAssets.prism.naturalWidth > 0) {
    ctx.save();
    ctx.translate(330, 396 + Math.sin(t * 2.5) * 4);
    ctx.rotate(-0.22);
    ctx.drawImage(titleAssets.prism, -34, -42, 68, 84);
    ctx.restore();
  }
  if (titleAssets.goldBook.complete && titleAssets.goldBook.naturalWidth > 0) {
    ctx.save();
    ctx.translate(612, 405 + Math.cos(t * 2.1) * 4);
    ctx.rotate(0.14);
    ctx.drawImage(titleAssets.goldBook, -52, -59, 104, 118);
    ctx.restore();
  }
}

const mainMenuEl = document.getElementById("main-menu");
const gameMenuWrap = document.getElementById("game-menu-wrap");
const menuBtn = document.getElementById("menu-btn");
const gameMenuDropdown = document.getElementById("game-menu-dropdown");
const homeBtn = document.getElementById("home-btn");
const playBtn = document.getElementById("play-btn");
const chaptersToggleBtn = document.getElementById("chapters-toggle-btn");
const chapterSelectGrid = document.getElementById("chapter-select-grid");

const CHAPTER_MUSIC = {
  menu: "quirky_dog.mp3",
  ch1: "investigations.mp3",
  ch2: "hidden_agenda.mp3",
  ch3: "marty_gots_a_plan.mp3",
  ch4: "jaunty_gumption.mp3",
  ch5: "spy_glass.mp3",
  ch6: "pixel_peeker_polka.mp3",
  finale: "fluffing_a_duck.mp3",
};

function showMainMenu() {
  inMenu = true;
  ui.hideDialogue();
  ui.hideBanner();
  sfx.stopAmbience();
  sfx.playMusic(CHAPTER_MUSIC.menu, 0.22);
  syncChapterButtons();
  mainMenuEl.classList.remove("hidden");
  gameMenuWrap?.classList.add("hidden");
  gameMenuDropdown?.classList.add("hidden");
}

function advanceFrom(key) {
  progress.completeChapter(key);
  syncChapterButtons();
  const idx = CHAPTER_ORDER.indexOf(key);
  if (idx >= 0 && idx + 1 < CHAPTER_ORDER.length) {
    switchChapter(CHAPTER_ORDER[idx + 1]);
  } else {
    showMainMenu();
  }
}

function switchChapter(key) {
  inMenu = false;
  currentKey = key;
  ui.hideDialogue();
  ui.hideBanner();
  mainMenuEl.classList.add("hidden");
  gameMenuWrap?.classList.remove("hidden");
  gameMenuDropdown?.classList.add("hidden");
  sfx.stopAmbience();
  chapter = new CHAPTERS[key](ui, () => advanceFrom(key));
  if (key === "ch4") {
    sfx.stopMusic();
  } else {
    sfx.playMusic(CHAPTER_MUSIC[key], key === "ch5" ? 0.2 : 0.22);
  }
  chButtons.forEach((b) => b.classList.toggle("active", b.dataset.ch === key));
}

playBtn?.addEventListener("click", () => {
  sfx.unlock();
  switchChapter("ch1");
});

chaptersToggleBtn?.addEventListener("click", () => {
  sfx.unlock();
  chapterSelectGrid?.classList.toggle("hidden");
});

menuBtn?.addEventListener("click", () => {
  sfx.unlock();
  gameMenuDropdown?.classList.toggle("hidden");
});

homeBtn?.addEventListener("click", () => {
  sfx.unlock();
  showMainMenu();
});

chButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!progress.isUnlocked(btn.dataset.ch)) return;
    sfx.unlock();
    switchChapter(btn.dataset.ch);
  });
});

trophiesBtn?.addEventListener("click", () => {
  sfx.unlock();
  renderTrophies();
  trophiesModal?.classList.remove("hidden");
});
trophiesCloseBtn?.addEventListener("click", () => trophiesModal?.classList.add("hidden"));
resetProgressBtn?.addEventListener("click", () => {
  sfx.unlock();
  if (!confirm("Wipe all chapter progress and achievements?")) return;
  progress.reset();
  syncChapterButtons();
  settingsPopover?.classList.add("hidden");
});

// Start on Title Screen / Main Menu
showMainMenu();

function toCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
    y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
  };
}

function handlePointerDown(e) {
  sfx.unlock();
  if (tryAdvanceDialogue()) return;
  const pt = toCanvasCoords(e.clientX, e.clientY);
  if (chapter.onPointerDown) chapter.onPointerDown(pt.x, pt.y, e.pointerId);
  chapter.setPointerY(pt.y);
}

function handlePointerMove(e) {
  const pt = toCanvasCoords(e.clientX, e.clientY);
  if (e.buttons > 0 || e.pointerType === "touch") {
    if (chapter.onPointerMove) chapter.onPointerMove(pt.x, pt.y, e.pointerId);
    chapter.setPointerY(pt.y);
  }
}

function handlePointerUp(e) {
  const pt = toCanvasCoords(e.clientX, e.clientY);
  if (chapter.onPointerUp) chapter.onPointerUp(pt.x, pt.y, e.pointerId);
}

canvas.addEventListener("pointerdown", handlePointerDown);
canvas.addEventListener("pointermove", handlePointerMove);
window.addEventListener("pointerup", handlePointerUp);
window.addEventListener("pointercancel", handlePointerUp);

dialogueBox.addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  sfx.unlock();
  tryAdvanceDialogue();
});

const keys = new Set();
window.addEventListener("keydown", (e) => {
  if (inMenu) return;
  sfx.unlock();
  if ((e.code === "Space" || e.code === "Enter") && !e.repeat) {
    e.preventDefault();
    if (!tryAdvanceDialogue()) {
      if (chapter.onPointerDown) chapter.onPointerDown(LOGICAL_W / 2, LOGICAL_H / 2);
      if (chapter.setKey) chapter.setKey(e.code, true);
    }
  } else if (!e.repeat && chapter.setKey) {
    chapter.setKey(e.code, true);
  }
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space" || e.code === "Enter") {
    if (chapter.onPointerUp) chapter.onPointerUp(LOGICAL_W / 2, LOGICAL_H / 2);
  }
  if (chapter.setKey) chapter.setKey(e.code, false);
  keys.delete(e.code);
});

const ICON_SOUND_ON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const ICON_SOUND_OFF = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const ICON_AUTO_ON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
const ICON_AUTO_OFF = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
const ICON_FS_ENTER = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;
const ICON_FS_EXIT = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`;

const fullscreenBtn = document.getElementById("fullscreen-btn");
const settingsFullscreenBtn = document.getElementById("settings-fullscreen-btn");
const settingsFullscreenVal = document.getElementById("settings-fullscreen-val");
const canFullscreen = Boolean(
  document.fullscreenEnabled || document.documentElement.requestFullscreen
);

function syncFullscreenUI() {
  const isFs = Boolean(document.fullscreenElement);
  if (!canFullscreen) {
    fullscreenBtn?.classList.add("hidden");
    settingsFullscreenBtn?.classList.add("hidden");
    return;
  }
  if (fullscreenBtn) {
    fullscreenBtn.innerHTML = isFs ? ICON_FS_EXIT : ICON_FS_ENTER;
    fullscreenBtn.title = isFs ? "Exit Fullscreen" : "Enter Fullscreen";
  }
  if (settingsFullscreenVal) settingsFullscreenVal.textContent = isFs ? "ON" : "OFF";
}

function toggleFullscreen() {
  if (!canFullscreen) return;
  sfx.unlock();
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

fullscreenBtn?.addEventListener("click", toggleFullscreen);
settingsFullscreenBtn?.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", syncFullscreenUI);
syncFullscreenUI();

function syncSettingsUI() {
  muteBtn.innerHTML = sfx.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
  if (settingsSoundVal) settingsSoundVal.textContent = sfx.muted ? "OFF" : "ON";
  if (settingsMusicVal) settingsMusicVal.textContent = sfx.musicMuted ? "OFF" : "ON";
  if (autoBtn) {
    autoBtn.innerHTML = autoDialogue ? ICON_AUTO_ON : ICON_AUTO_OFF;
    autoBtn.title = autoDialogue ? "Auto-Dialogue: On" : "Auto-Dialogue: Off";
  }
  if (settingsAutoVal) settingsAutoVal.textContent = autoDialogue ? "ON" : "OFF";
}

function toggleSound() {
  sfx.unlock();
  sfx.toggleMute();
  syncSettingsUI();
}

function toggleAutoDialogue() {
  sfx.unlock();
  autoDialogue = !autoDialogue;
  localStorage.setItem("newton_auto_dialogue", String(autoDialogue));
  if (!autoDialogue && dlgState.visible) {
    dlgState.chars = dlgState.fullText.length;
    dialogueText.textContent = dlgState.fullText;
    dialogueHint?.classList.remove("hidden");
  }
  syncSettingsUI();
}

muteBtn.addEventListener("click", toggleSound);
autoBtn?.addEventListener("click", toggleAutoDialogue);
settingsSoundBtn?.addEventListener("click", toggleSound);
settingsMusicBtn?.addEventListener("click", () => {
  sfx.unlock();
  sfx.toggleMusicMute();
  syncSettingsUI();
});
settingsAutoBtn?.addEventListener("click", toggleAutoDialogue);
settingsBtn?.addEventListener("click", () => {
  sfx.unlock();
  settingsPopover?.classList.toggle("hidden");
});
syncSettingsUI();

window.addEventListener(
  "pointerdown",
  () => {
    sfx.unlock();
    if (inMenu) sfx.playMusic(CHAPTER_MUSIC.menu, 0.22);
  },
  { once: true }
);

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  ctx.setTransform(canvas.width / LOGICAL_W, 0, 0, canvas.height / LOGICAL_H, 0, 0);
  if (inMenu) {
    renderTitleScreen(now / 1000);
  } else {
    if (keys.has("ArrowUp") || keys.has("KeyW")) chapter.nudgeNewton(-480 * dt);
    if (keys.has("ArrowDown") || keys.has("KeyS")) chapter.nudgeNewton(480 * dt);

    if (dlgState.visible && autoDialogue) {
      const vp = dlgState.voiced ? sfx.getVoiceProgress() : null;
      if (dlgState.voiced && vp && sfx.isVoicePlaying()) {
        const ratio = Math.max(0, Math.min(1, vp.current / vp.duration));
        const next = Math.min(dlgState.fullText.length, Math.ceil(ratio * dlgState.fullText.length));
        if (next > dlgState.chars) {
          dlgState.chars = next;
          dialogueText.textContent = dlgState.fullText.slice(0, dlgState.chars);
        }
      } else if (dlgState.chars < dlgState.fullText.length) {
        if (dlgState.voiced && !sfx.isVoicePlaying()) {
          dlgState.chars = dlgState.fullText.length;
          dialogueText.textContent = dlgState.fullText;
        } else {
          dlgState.acc += dt * (dlgState.voiced ? 14 : 36);
          const next = Math.min(dlgState.fullText.length, Math.floor(dlgState.acc));
          if (next > dlgState.chars) {
            dlgState.chars = next;
            dialogueText.textContent = dlgState.fullText.slice(0, dlgState.chars);
          }
        }
      } else if (!dlgState.manual) {
        if (!sfx.isVoicePlaying()) {
          dlgState.holdTimer += dt;
          const readTime = dlgState.voiced ? 0.18 : 1.35 + dlgState.fullText.length * 0.03;
          if (dlgState.holdTimer >= readTime) {
            dlgState.holdTimer = -999; // fire once
            chapter.onPointerAdvance();
          }
        }
      }
    }

    chapter.update(dt);
    chapter.render(ctx);
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
