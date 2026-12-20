# Game Design Document: *Newton* (Working Title)

## 1. High Concept
- **Genre:** Interactive Animated Comedy / Minigame Anthology (*Cyanide & Happiness* meets *WarioWare*)
- **Target Platforms:** Mobile-first (**Android & iPhone** via touch) + **Desktop/Web** (`Space`/`Enter`/Mouse/Keyboard)
- **Premise:** Play through Sir Isaac Newton's life as an interactive *Cyanide & Happiness* episode—not as a noble genius, but as a mercury-huffing, grudge-holding, deeply unhinged menace who stumbles into world-changing discoveries while trying to make gold, ruin Robert Hooke's life, and beat up counterfeiters.
- **Core Rule:** **Crisp playable punchlines.** Cutscenes flow straight into gameplay and cut straight back into animation without spelling out the jokes. Visual gags are given room to breathe before end prompts appear.

---

## 2. Tech & Art Architecture (Implemented)
- **Engine:** Zero-build **HTML5 Canvas + ES Modules** (`index.html`, `style.css`, `src/main.js`).
- **Title Screen & Shell UI:** Illustrated **Newton: The Game** title screen (`title_newton.svg` surrounded by bobbing Leibniz, Chaloner, Thug + `bottle.svg`, and Hooke with `diary.svg` covering his face, plus `prism.svg`, `coin_bag.svg`, and `gold_book.svg`). Features `▶ Play` (sequential `Ch. 1 → Ch. 2 → Ch. 3 → Ch. 4 → Ch. 5 → Ch. 6`), a `Chapters` selector, a top slim dialogue bar (`Tap / Click / Space to continue`), and a compact top-left `☰` icon menu (SVG Sound & Home buttons).
- **HiDPI Rendering:** Logical `960×540` coordinate space dynamically scaled to native screen `devicePixelRatio` so SVGs and vector strokes stay razor-sharp in fullscreen on Retina/4K displays.
- **Modular Vector Puppets (`src/engine/puppet.js`):** Bespoke bold-inked (`#111111`) vector rigs for Newton & Leibniz with swappable expressions (`deadpan`, `smug`, `angry`, `panic`, `sad`, `cool`, `trippy`) and poses (`idle`, `leaning`, `bonked`, `running`, `sitting`, `chilling`, `tiptoe`, `warden`, `kickPose`, `point`, `throwAngle`, `heldItem`).
- **Typography:** 3-font Google Fonts system (`Luckiest Guy` for titles/stamps/barks/scoreboards, `Comic Neue` Bold for dialogue & speech bubbles, `Architects Daughter` for HUD/scrolls/tutorial prompts).
- **Layered SVG & Illustrated Assets (`assets/`):**
  - Split SVG layers for live code-driven animation (`cauldron_base/flames/bubbles/wisps.svg`, `sky_hills.svg`, `ground_path.svg`, `apple_tree.svg`, `hooke_body.svg`, `thug_body.svg`, `chaloner_body.svg`, `pews_fg.svg`, `lord_newspaper.svg`, `newspaper_open.svg`, `sleeping_lord.svg`, `servant_teacups.svg`, `waiter_pudding.svg`, `waiter_empty.svg`, `photographer.svg`).
  - Matching editorial backgrounds (`study_bg.jpg`, `study_floor_bg.jpg`, `royal_stage_front_bg.jpg`, `london_bg.jpg`, `london_warehouse.jpg`) and crisp vector props (`scroll.svg`, `diary.svg`, `gold_book.svg`, `slingshot.svg`, `apple.svg`, `crate.svg`, `prism.svg`, `coin_bag.svg`, `bottle.svg`, `foam_hand.svg`).
- **Audio (`src/engine/audio.js`):** Built-in Web Audio API cartoon & slapstick Foley synthesizer (`cameraShutter()`, `paperSnap()`, `paperScratch()`, `stampThud()`, `slipWhistle()`, `puddingSplat()`, `bonk()`, `twang()`, `bloop()`, `tiptoePluck()`, `waterPour()`), plus real cricket chirps (`assets/sfx/crickets.mp3`, trimmed to `1.85s`) and looping morning birds ambience (`assets/sfx/birds.mp3` via `playAmbience()` / `stopAmbience()` for Chapter 4's music-less intro before Hooke bolts).
- **Voice Acting (`assets/voice/`):** Full cast voices generated with `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts` using `speech_metadata` `style` annotations (`Fenrir` for Newton / The Warden, `Charon` for Chaloner, Leibniz & Royal Society Narrator, `Puck` for Left Lord & Hooke). Includes voice-synced typewriter (`sfx.getVoiceProgress()`), snappy conversational pacing (`0.18s` post-clip hold), and expression-aware cartoon mouth flaps for Newton (including `trippy` & `angry`), Leibniz, and Chaloner (`src/engine/puppet.js`, `src/chapters/chapter5.js`).
- **Music & Soundtrack (`assets/music/`):** Full looping **Kevin MacLeod** ([incompetech.com](https://incompetech.com), CC-BY 4.0) soundtrack with auto-ducking to `35%` under voice lines and punchline cutoffs (e.g., `spy_glass.mp3` stops dead before the crickets in Ch. 5):
  - *Quirky Dog* (Title Screen)
  - *Investigations* (Ch. 1)
  - *Hidden Agenda* (Ch. 2)
  - *Marty Gots a Plan* (Ch. 3)
  - *Jaunty Gumption* (Ch. 4)
  - *Spy Glass* (Ch. 5)
  - *Pixel Peeker Polka - faster* (Ch. 6)
  - *Fluffing a Duck* (Finale Credits)
- **Settings & UI Polish:** Top-left `☰` in-game dropdown (master mute, auto-dialogue, home) + Title Screen Settings popover (**Sound** toggle, **Music** toggle, **Auto-Dialogue** toggle, **Reset Progress** with `confirm(...)` guard) + gold hollow-handle trophy SVGs (`#F4C542`).

---

## 3. Chapter-by-Chapter Breakdown & Status

### Chapter 1: The Alchemist's Lab — `[PLAYABLE]` (`src/chapters/chapter1.js`)
- **Staging:** Floor-level candlelit study (`study_floor_bg.jpg`) with tall Newton standing behind a smaller animated campfire cauldron and foreshortened notebook pile (`notebooks_clean.svg`).
- **Mechanic (Genshin Fishing Sweet-Spot Bar):**
  - **Hold** (Touch / Mouse / `Space`) to tilt Newton's flask and pour organic, gravity-stretched mercury droplets from a height into the cauldron; **Release** to cool down.
  - Keep the needle inside the shifting green **Sweet Spot** (`14s` total brew, no countdown timer shown on screen).
- **Escalating Delusion Bubbles (Typewriter):**
  1. *"Toad vomit makes good medicine..."*
  2. *"The world will end in 2060!!"*
  3. *"Greeks or Indians must have had the Phiso... pher... Stone..."*
- **Fail & Win States:**
  - **Too Little (`0%`):** Newton sobers up and goes back to bed.
  - **Too Much (`100%` Boil-Over):** Sludge splatters the notebooks (`notebooks_soiled.svg`), **Mock Sanity Counter** slams `100% → 0%`, and Newton ragequits to sleep.
  - **Win:** *"Wait... maybe I should check for the gold formula in those old scrolls..."* → cuts directly into **Chapter 2**.

---

### Chapter 2: The Gold Formula Trip ("Decode & Plagiarize") — `[PLAYABLE]` (`src/chapters/chapter2.js`)
- **Staging:** Candlelit desk (`study_bg.jpg`) with Newton behind the table and an illustrated vector parchment scroll (`scroll.svg`).
- **Mechanic (Historical Script Matching + Scribble Plagiarism):**
  - Match 3 real historical scholars' authentic scripts & clues to Newton's formulas:
    1. **Bhāskara II (1150 AD)** `आकर्षण · तत्कालिक गति` (*"Earth's pull & falling bodies"*) → `Gravity (Gm₁m₂/r²)`
    2. **Ibn al-Haytham (1021 AD)** `كتاب المناظر · انعكاس` (*"Light prisms & laws of motion"*) → `Optics & F = ma`
    3. **Madhava of Kerala (1380 AD)** `अनन्त श्रेणी · कलन` (*"Infinite series & rates of change"*) → `Calculus (dy/dx)`
  - Newton gets **progressively more disappointed** at each match that it's science/math instead of gold.
  - **Punchline Beat:** Newton complains their names are too hard to spell (*"Let me fix that typo."*), player **scribbles out** the authors in red ink (requiring ≥75% horizontal coverage across the name line), Newton delivers his smug line, and then the **"BY SIR ISAAC NEWTON — 100% ORIGINAL DISCOVERY"** stamp slams squarely onto the center of the scroll.

---

### Chapter 3: The Royal Society Portrait Sabotage — `[PLAYABLE]` (`src/chapters/chapter3.js`)
- **Staging & Depth-of-Field:** Straight-on orthographic Royal Society stage (`royal_stage_front_bg.jpg`) with Hooke pacing on stage under a persistent `blur(3.5px)` depth-of-field filter so his face is never seen clearly unless you fail. Audience lords sit behind see-through oak pews (`pews_fg.svg`), Newton orchestrates from behind the pews, and a dark **photographer silhouette** (`photographer.svg`) rises from the bottom only after a gag is in place (or the 6s warning expires).
- **3-Round Line-of-Sight Sabotage (No Target Cues):**
  - **Round 1 (Left):** Tap the Left Lord → Newton walks over with a rolled newspaper, hands it over (*"Why, thank you, sir!"*), walks back, and the Lord raises *The London Gazette* (`newspaper_open.svg`) right before the snap.
  - **Round 2 (Center):** Tap the Tea Servant (`servant_teacups.svg`) roaming on the left → Newton calls out *"I say, my good man! Tea for Lord Pemberton at once!"*, and the servant walks to center right after Newton finishes speaking.
  - **Round 3 (Right):** Tap the Pudding Waiter (`waiter_pudding.svg`) roaming on the right → Newton walks *into* the screen (scaling down in Z-depth), pours a water puddle in the aisle, and walks back whistling (`"♪ ~"`). The waiter slips (`waiter_empty.svg`) and launches the plum pudding onto Hooke's face.
- **Shutter Snap & Portraits:** Pure silhouette pops golden flash rays + `*CLICK*` + `sfx.cameraShutter()` (localized bulb glow, no full-screen flash) and cuts to a compact zoomed-in gold-framed portrait (`270×275`) for each round (or a clear unruined Hooke portrait on failure). Win line: *"Splendid! Now I shan't be burdened with the tedious ordeal of setting any portraits ablaze later."*

---

### Chapter 4: The Apple Incident — `[PLAYABLE]` (`src/chapters/chapter4.js`)
- **Intro Cutscene:** Newton sits under `apple_tree.svg` reading **"GOLD RECIPE FOR DUMMIES"** (`gold_book.svg`) → 3.6s chill pause → apple drops onto his head (*BONK!*) → 0.55s shock beat → *"That gives me an idea."* → smooth sit-to-stand and walk-off.
- **Ambush Cutscene:** Newton strolls from the left with an apple hidden **behind his back** while Hooke walks toward him reading **"PHYSICS BY HOOKE"** (`diary.svg`). Newton whips the apple at Hooke → Hooke spins and bolts.
- **Phase 1 (Parallax Chase):**
  - Seamless SVG parallax (`sky_hills.svg` + `ground_path.svg`), 2.0s clean sprint, then a deterministic schedule of **6 crates** and **5 high-jump apples** (`GROUND_Y - 222`).
  - Dynamic ground shadows shrink as they jump; Hooke jumps crates ahead of Newton.
  - **Visual Stakes (No Tumble Counter):** 1st tumble → Hooke visibly surges ahead; 2nd tumble → Hooke sprints off-screen directly from the chase scene.
- **Phase 2 (*Angry Birds* Slingshot):**
  - Smooth chase-exit → Newton enters from left to the slingshot (`slingshot.svg` with dual stretched elastic bands & loaded apple).
  - **Ammo & Fort Balance:** Start with **1 base apple** (+ up to 5 collected). Each apple breaks **1 crate** and is consumed; Hooke takes **3 hits** behind a 2-tier collapsing crate fort. Running out of ammo shows Hooke escaping off-screen.
- **Petty Finale (One Continuous Gag):** Knocked-out Hooke falls → Newton runs off-screen right, comes back bent over **sliding a crate along the ground directly over Hooke's face** (so his face is *still* never seen), swipes **"PHYSICS BY HOOKE"**, and scoots off-screen.

---

### Chapter 5: The Mint Vigilante ("The Warden") — `[PLAYABLE]` (`src/chapters/chapter5.js`)
- **Aesthetic (17th-Century Gotham):** Rainy 1690s London cobblestone street (`london_bg.jpg`) with a clean transition to the counterfeit Mint Warehouse (`london_warehouse.jpg`). Newton wears his ruffled shirt, a **crude black sack over his head with two pointy ears**, and a black cape.
- **Gameplay & Controls:** Beat-'em-up with **3 HP** for The Warden, keyboard (`WASD`/Arrows, `J` Punch, `K` Kick, `L` Glass Prism) and mobile touch buttons. Street thugs attack from both sides with animated limbs, punches, kicks, and `XO` knockout eyes; **Glass Prisms** stun thugs and 3-hit combos pop unhinged barks (*"BAM! I AM VENGEANCE!"* → *"KICK! MERCURY IS THE SEED OF ALL METALS!"*).
- **Boss Fight — William Chaloner:** Chaloner turns to face Newton, patrols the warehouse, throws rolling bags of fake silver coins (`coin_bag.svg`), and swings close-range punches/kicks.
- **The Reveal & Tiptoe Return Gag:** Newton violently shakes kneeling Chaloner demanding the gold formula, only for Chaloner to confess (*"...I'm a criminal, mate. I just melt down spoons and paint them yellow."*) and slide over a coin pouch. After 3 seconds of dead silence → *"...Oh."* Newton Tom-and-Jerry tiptoes off screen with the bag, tiptoes back in, bends to set it down, quietly nudges it behind bewildered Chaloner with his foot, and tiptoes away.

---

### Chapter 6: The Calculus Duel (Dodgeball *Pong*) — `[PLAYABLE]` (`src/chapters/chapter6.js`)
- **Staging:** Illustrated 17th-century Royal Society hall with oak wainscoting, arched windows, and modern pill scoreboard.
- **Minigame:** Finger-drag / `W`/`S`/Arrow dodgeball *Pong* (first to 5).
- **Minimalist Power-Ups:** Newton (`ẋ` speed, `ẍ` multi-ball) in crimson vs. Leibniz (`∫` tall paddle, `dy/dx` strong sine-wave ball physics) in slate-blue.
- **Rigged Gags:**
  - If Leibniz ever reaches 5: **"SCORE VOIDED BY COMMITTEE!"** resets him to `0`.
  - At match point, **"ROYAL SOCIETY INQUIRY"** drops → Newton puts on sunglasses and chills in a lawn chair behind an **"INDEPENDENT COMMITTEE WALL"** while Leibniz's AI is sabotaged to panic, lose within ~5.5s, and frown as a centered **"OFFICIAL ROYAL SOCIETY CERTIFICATION: ISAAC NEWTON INVENTED CALCULUS"** stamp slams across the court below the top dialogue bar.

---

### Finale: Standing on the Shoulders & Cast Reveal — `[PLAYABLE]` (`src/chapters/finale.js`)
- **Single-Beat Cutscene (`royal_stage_front_bg.jpg`):** Newton stands behind the Royal Society podium while the full cast (**Tea Servant**, **Pudding Waiter**, **Hooke** with `diary.svg` covering his face, **Leibniz**, **Chaloner**, and **Thug**) listens. Silent Genshin-style letter-by-letter typewriter delivers *"If I have seen further, it is by standing on the shoulders of Giants..."*
- **The Mercury Huff & Roast:** Newton's arm reaches behind his back (`throwAngle`) to pull out a bubbling green mercury vial, raises it to his nose (`*SNIFFFF*` + green vapors + `trippy` eyes), and then points straight at Hooke (`armPose: "point"`) while holding the vial: *"...and NOT hunchback shorties like you, HOOKE!!"*
- **Cast Reveal Credits:** Cuts to *Fluffing a Duck* with gold-framed `Luckiest Guy` cast cards (`Newton` & `Leibniz` frozen portraits, `Chaloner`, `Thug`, **`Kevin MacLeod`** tribute card using `assets/kevin.svg`), ending on **Robert Hooke's** card where sunglasses-wearing Newton photobombs the frame wearing a **giant red foam middle-finger hand** (`foam_hand.svg`) squarely obstructing Hooke's face → `THE END`.

---

## 4. Achievements (`src/engine/progress.js`)

Saved automatically in `localStorage` (`newton_progress_v1`).

| ID | Title | Unlock Trigger |
| :--- | :--- | :--- |
| `ch1_sober` | Sober & Unemployed | Let delusion hit `0%` and go back to bed in Ch. 1. |
| `ch1_boil` | 2060 Can Wait | Boil over the cauldron and ruin your notes in Ch. 1. |
| `ch1_win` | Certified Alchemist | Successfully huff mercury and complete Ch. 1. |
| `ch2_win` | 100% Original | Scribble out history's real authors and stamp the scroll in Ch. 2. |
| `ch3_fail` | Unfortunate Focus | Let the photographer capture Hooke's face clearly in Ch. 3. |
| `ch3_win` | Master of Sabotage | Ruin all three Royal Society portraits in Ch. 3. |
| `ch4_fail` | Outrun by a Shortie | Let Robert Hooke escape with his diary in Ch. 4. |
| `ch4_win` | Peer Review | Knock out Hooke and swipe his Physics diary in Ch. 4. |
| `ch5_fail` | Beaten by Spoons | Get overwhelmed by 1696 London counterfeiters in Ch. 5. |
| `ch5_win` | Vengeance, Politely | Tiptoe-return Chaloner's fake coin bag in Ch. 5. |
| `ch6_win` | Totally Unbiased | Win the Calculus duel via Independent Committee in Ch. 6. |
| `finale_win` | Standing on Giants | Deliver the speech and photobomb the Finale credits. |
