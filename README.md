# Newton: The Game

**An Unnecessarily Petty History of Science** — an interactive *Cyanide & Happiness*-style comedy minigame anthology built with zero-build HTML5 Canvas, ES Modules, and Web Audio.

Play through Sir Isaac Newton's life across **6 chapters + a Finale**—not as a noble genius, but as a mercury-huffing, grudge-holding menace who stumbles into world-changing discoveries while trying to make gold, ruin Robert Hooke's life, and beat up counterfeiters.

---

## Chapters
1. **The Alchemist's Lab** — Keep the mercury brew in the sweet spot while Newton hallucinates.
2. **The Gold Formula Trip** — Match historical scholars' scripts to formulas and scribble out their names.
3. **The Royal Society Portrait Sabotage** — 3-round line-of-sight sabotage to ruin Hooke's official portrait (pre-cached 60 FPS depth-of-field blur).
4. **The Apple Incident** — Parallax crate chase followed by an *Angry Birds*-style slingshot showdown.
5. **The Mint Vigilante ("The Warden")** — 1696 London beat-'em-up, William Chaloner boss fight, interrogation, cricket silence, and tiptoe return gag.
6. **The Calculus Duel** — Rigged dodgeball *Pong* against Leibniz.
7. **Finale: Standing on the Shoulders** — Speech, mercury huff, Hooke roast, and cast reveal credits.

---

## Features
- **Full Voice Acting (`assets/voice/`):** Pre-generated cast voices (Newton / The Warden, Chaloner, Leibniz, Royal Society Narrator, Left Lord) generated with `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts` using `speech_metadata` `style` annotations. Tracked in [VOICE_SCRIPT.md](VOICE_SCRIPT.md).
- **Voice-Synced Typewriter & Talking Mouth Flaps:** Dialogue text reveals in sync with audio progress, and Newton, Leibniz, and Chaloner feature expression-aware cartoon mouth flaps (`src/engine/puppet.js`, `src/chapters/chapter5.js`).
- **Full Soundtrack & Auto-Ducking (`assets/music/`):** Looping chapter music that ducks to 35% volume under voice lines and cuts dead before punchlines.
- **SFX (`src/engine/audio.js` & `assets/sfx/`):** Synthesized Web Audio cartoon Foley plus real cricket chirps (`assets/sfx/crickets.mp3`).
- **Progression & Controls:** Achievements saved in `localStorage`, **Sound** and **Music** toggles in Settings, **Auto-Dialogue** toggle, and a confirmation prompt before wiping progress.

---

## Running Locally
Because the game uses ES Modules (`type="module"`), serve the folder with any local static server (do not open `index.html` directly via `file://`):

```powershell
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

---

## Documentation
- [GDD.md](GDD.md) — Game Design Document & chapter breakdown
- [VOICE_SCRIPT.md](VOICE_SCRIPT.md) — Complete voice line & recording tracker

---

## Credits & Attribution
**Music by Kevin MacLeod** ([incompetech.com](https://incompetech.com)) — Licensed under **Creative Commons: By Attribution 4.0 License** (`http://creativecommons.org/licenses/by/4.0/`):
- *Quirky Dog* (Title Screen)
- *Investigations* (Chapter 1)
- *Hidden Agenda* (Chapter 2)
- *Marty Gots a Plan* (Chapter 3)
- *Jaunty Gumption* (Chapter 4)
- *Spy Glass* (Chapter 5)
- *Pixel Peeker Polka - faster* (Chapter 6)
- *Fluffing a Duck* (Finale Credits)
