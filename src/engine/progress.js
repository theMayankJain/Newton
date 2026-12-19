export const CHAPTER_ORDER = ["ch1", "ch2", "ch3", "ch4", "ch5", "ch6", "finale"];

export const ACHIEVEMENTS = [
  { id: "ch1_sober", title: "Sober & Unemployed", desc: "Let delusion hit 0% and go back to bed." },
  { id: "ch1_boil", title: "2060 Can Wait", desc: "Boil over the cauldron and ruin your notes." },
  { id: "ch1_win", title: "Certified Alchemist", desc: "Successfully huff mercury in Chapter 1." },
  { id: "ch2_win", title: "100% Original", desc: "Scribble out history's real authors." },
  { id: "ch3_fail", title: "Unfortunate Focus", desc: "Let the photographer capture Hooke's face." },
  { id: "ch3_win", title: "Master of Sabotage", desc: "Ruin all three Royal Society portraits." },
  { id: "ch4_fail", title: "Outrun by a Shortie", desc: "Let Robert Hooke escape with his diary." },
  { id: "ch4_win", title: "Peer Review", desc: "Knock out Hooke and swipe his Physics diary." },
  { id: "ch5_fail", title: "Beaten by Spoons", desc: "Get overwhelmed by 1696 London counterfeiters." },
  { id: "ch5_win", title: "Vengeance, Politely", desc: "Tiptoe-return Chaloner's fake coin bag." },
  { id: "ch6_win", title: "Totally Unbiased", desc: "Win Calculus via Independent Committee." },
  { id: "finale_win", title: "Standing on Giants", desc: "Deliver the speech and photobomb the credits." },
];

const STORAGE_KEY = "newton_progress_v1";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : ["ch1"],
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      };
    }
  } catch {}
  return { unlocked: ["ch1"], completed: [], achievements: [] };
}

class ProgressManager {
  constructor() {
    this.state = loadState();
    this.onAchievement = null;
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {}
  }

  isUnlocked(key) {
    return this.state.unlocked.includes(key);
  }

  isCompleted(key) {
    return this.state.completed.includes(key);
  }

  completeChapter(key) {
    if (!this.state.completed.includes(key)) {
      this.state.completed.push(key);
    }
    const idx = CHAPTER_ORDER.indexOf(key);
    if (idx >= 0 && idx + 1 < CHAPTER_ORDER.length) {
      const next = CHAPTER_ORDER[idx + 1];
      if (!this.state.unlocked.includes(next)) {
        this.state.unlocked.push(next);
      }
    }
    this._save();
  }

  unlockAchievement(id) {
    if (this.state.achievements.includes(id)) return null;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return null;
    this.state.achievements.push(id);
    this._save();
    this.onAchievement?.(ach);
    return ach;
  }

  hasAchievement(id) {
    return this.state.achievements.includes(id);
  }

  reset() {
    this.state = { unlocked: ["ch1"], completed: [], achievements: [] };
    this._save();
  }
}

export const progress = new ProgressManager();
