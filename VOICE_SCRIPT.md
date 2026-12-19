# Voice Script & Recording Tracker — *Newton: The Game*

All voice clips are generated with **`gemini-3.8-flash-tts`** on the Interactions API (`v1beta`), using **`speech_metadata` `style`** annotations so directions are never read aloud.

**Voice Cast (Gemini Prebuilt Voices):**
- **Sir Isaac Newton / The Warden:** `Fenrir` *(17th-century British Received Pronunciation)*
- **William Chaloner:** `Charon` *(Working-class British cockney, dry & deadpan)*
- **Gottfried Wilhelm Leibniz:** `Charon` *(German-accented European scholar, polite & smug)*

---

## Chapter 1: The Alchemist's Lab (`chapter1.js`)

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ch1_intro_1.wav` | Newton | "Step 1 of becoming filthy rich: brew this mercury in the sweet spot until the gold appears!" | Straightface / earnest | **DONE & WIRED** |
| `ch1_intro_2.wav` | Newton | "Hold to pour, release to cool. Don't boil over onto my notebooks—or go sober!" | Straightface / earnest | **DONE & WIRED** |
| `ch1_toad.wav` | Newton | "Toad vomit makes good medicine..." | High on mercury (mild, earnest) | **DONE & WIRED** |
| `ch1_2060.wav` | Newton | "The world will end in twenty sixty!" | High on mercury (excited) | **DONE & WIRED** |
| `ch1_stone.wav` | Newton | "Greeks or Indians must have had the... Phiso... pher... Stone..." | High on mercury (slurred, dreamy) | **DONE & WIRED** |
| `ch1_gold_scrolls.wav` | Newton | "Wait... maybe I should check for the gold formula in those old scrolls..." | High on mercury (peak loopy) | **DONE & WIRED** |
| `ch1_fail_boil.wav` | Newton | "OHH NO! MY FORMULA FOR GOLD IS RUINED!" | Panicked / theatrical | **DONE & WIRED** |

---

## Chapter 2: The Gold Formula Trip (`chapter2.js`)

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ch2_intro_1.wav` | Newton | "Whoa... these ancient Eastern manuscripts... they hold the secret recipe for GOLD!" | High / spacey | **DONE & WIRED** |
| `ch2_intro_2.wav` | Newton | "Help me translate each scholar's script! Surely one of them turns lead into gold..." | Straightface / earnest | **DONE & WIRED** |
| `ch2_typo.wav` | Newton | "Zero gold. Just stupid physics! Wait... 'Bhāskara, Ibn al-Haytham, and Madhava'?! Those names are way too hard to spell. Let me fix that typo." | Annoyed → smug straightface | **DONE & WIRED** |
| `ch2_win.wav` | Newton | *(Post-scribble smug line)* | Smug straightface | TODO |

---

## Chapter 3: The Royal Society Portrait Sabotage (`chapter3.js`)

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ch3_psst.wav` | Newton | "psst!" | Sneaky whisper | **DONE & WIRED** |
| `ch3_tea.wav` | Newton | "I say, my good man! Tea for Lord Pemberton at once!" | Posh, theatrical straightface | **DONE & WIRED** |
| `ch3_win.wav` | Newton | "Splendid! Now I shan't be burdened with the tedious ordeal of setting any portraits ablaze later." | Smug straightface | **DONE & WIRED** |

---

## Chapter 4: The Apple Incident (`chapter4.js`)

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ch4_intro.wav` | Newton | "Ugh... Robert Hooke! Stealing all the spotlight... I hate that guy." | Petty, earnest complaint | **DONE & WIRED** |
| `ch4_idea.wav` | Newton | "That gives me an idea." | Deadpan straightface (classic subversion) | **DONE & WIRED** |
| `ch4_win.wav` | Newton | "Gravity... and a brand new book. Splendid." | Smug straightface | **DONE & WIRED** |

---

## Chapter 5: The Mint Vigilante (`chapter5.js`)

*Best generated as a **multi-speaker conversation** reel (`The Warden = Fenrir`, `Chaloner = Charon`).*

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ch5_reveal_1–5.wav` | Warden & Chaloner | *(Reveal interrogation & spoon confession)* | Unhinged gravel vs. deadpan cockney | **DONE & WIRED** |
| `ch5_oh.wav` | The Warden | "...Oh." | Total deadpan silence payoff | **DONE & WIRED** |
| `ch5_win.wav` | The Warden | "The Warden's work here is done." | Self-serious Batman-ish straightface | **DONE & WIRED** |

---

## Chapter 6: The Calculus Duel (`chapter6.js`)

*Best generated as a **multi-speaker conversation** reel (`Newton = Fenrir`, `Leibniz = Charon`).*

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ch6_intro_1.wav` | Leibniz | "Guten Tag! I, Gottfried Wilhelm Leibniz, have invented Calculus!" | Polite, smug German accent | **DONE & WIRED** |
| `ch6_intro_2.wav` | Newton | "...Excuse me?!" | Earnest disbelief → rising anger | **DONE & WIRED** |
| `ch6_intro_3.wav` | Leibniz | "Look at my gorgeous dy/dx notation. So clean. So elegant." | Smug German accent | **DONE & WIRED** |
| `ch6_intro_4.wav` | Newton | "THAT'S IT. DODGEBALL COURT. NOW." | Unhinged theatrical rage | **DONE & WIRED** |

---

## Finale (`finale.js`)

| Clip | Speaker | Line | Comedy Style | Status |
| :--- | :--- | :--- | :--- | :--- |
| `finale_giants.wav` | Newton | "If I have seen further, it is by standing on the shoulders of Giants..." | Noble, earnest straightface | **DONE & WIRED** |
| `finale_roast.wav` | Newton | "...and NOT hunchback shorties like you, HOOKE!!" | Peak unhinged mercury rage | **DONE & WIRED** |

---

## Batch Plan (1 API Call Each)
1. **Reel A:** Ch. 1–4 remaining single-speaker Newton lines (`ch1_fail_boil`, `ch2_typo` full, `ch3_psst`, `ch4_intro`, `ch4_win`, `finale_roast`).
2. **Reel B (Multi-Speaker):** Chapter 5 — The Warden & Chaloner interrogation + `"...Oh."` + `"The Warden's work here is done."`
3. **Reel C (Multi-Speaker):** Chapter 6 — Newton & Leibniz intro with proper `speech_metadata` accents (`style`).
