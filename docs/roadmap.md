# Privyetik — Product & Engineering Roadmap (2026–2027)

Updated: 2026-11-27

## Product Direction

Privyetik's goal is to become the smartest, fastest, Russian-native daily practice app for independent beginner-to-intermediate learners — combining **FSRS memory science**, **authentic neural Russian audio**, **stress & case mastery**, **structured A1–B1 progression**, and **real-world immersion** in an offline-first web/PWA and Android TWA shell.

Guest study stays genuinely useful offline; accounts continue to unlock cloud sync, AI features, and reliable cross-device reminders.

## Current Baseline (1.0.8 / Post-September 2026 Wave)

Privyetik already has a strong multi-modal foundation:

- **5 vocabulary study modes:** Flashcards, Multiple Choice, Cyrillic Writing, Visual Recall (3,414 generated mobile WebP assets), and Pronunciation Practice + Voice-to-Answer (`js/speech.js`, `js/voice_answers.js`).
- **Offline-first Grammar Curriculum:** 24 structured grammar topics across 5 groups (A1–B2), deterministic offline lessons and 260+ validated questions (`js/grammar_offline.js`), Ending Picker, Case Detective, and a 5-mode Verb Aspects Training Hub, augmented by AI explanations/quizzes/analysis/inflections.
- **Daily Learning Journey:** Today's Mission, daily XP goal, focused retries on missed words, 3 offline Real-Life Challenges, local session resume, and a 7-day Weekly Recap (`js/learning_journey.js`, `js/journey_ui.js`, `js/challenges.js`).
- **Curated & Expanded Decks:** Standard (120 words), Example (503 curated Preply words with authentic sentences), Expanded (3,376 words), custom decks, import/export, link sharing, and Android Share Target capture.
- **Production Infrastructure:** PWA + Android TWA (Bubblewrap), offline service worker (`sw.js`), Supabase auth/sync, scheduled push reminders with delivery diagnostics (`MONITORING.md`), self-service account deletion, and 140+ automated tests.

### Key Constraints & Opportunities Identified in Codebase Audit

1. **Fixed 14-day Leitner ceiling (`js/srs.js`):** Intervals cap at 14 days (`1/2/4/7/14d`), creating a long-term review avalanche for mature words, and a single missed day resets the entire streak.
2. **Browser TTS only & incomplete stress marks (`js/audio.js`, decks):** Audio relies solely on `speechSynthesis` (which strips `\u0301` stress marks and varies heavily across Android devices); stress marks are missing on 300/503 Example words and 28/120 Standard words.
3. **Unnormalized expanded taxonomy & siloed skills:** `db_expanded.js` spreads 3,376 words across 678 raw category labels with no explicit `level` field; Vocabulary SRS, Grammar, and Challenges (only 3 scenarios) are loosely connected.
4. **Heavy eager bundle & repo asset weight (`sw.js`, `assets/images/words`):** First load pre-caches 2.63 MB of unminified JS across 21 scripts (including 1.47 MB `db_expanded.js`), and `assets/images/words` adds 63.6 MB to the repository with manual cache-busting (`?v=50`, `v64`).
5. **Partial localization:** AI prompts support `en`, `he`, `es`, `fr`, but the UI is hardcoded English (no RTL) and built-in decks have 0 Hebrew/Spanish/French translations.
6. **Monolithic UI files & capped sync history:** `js/app.js` (6,843 lines), `css/styles.css` (5,615 lines), `js/grammar.js` (3,556 lines), and `index.html` (2,882 lines); `reviewEvents` capped at 100/card and `activityLog` at 500.

## Roadmap Overview

| Phase | Timing | Outcome |
| :--- | :--- | :--- |
| **1. Core Engine, Speed & Retention** | Weeks 1–4 | FSRS-5 adaptive scheduling, streak freezes & vacation mode, lazy-loaded decks + build pipeline, Supabase Storage media hosting, audio-first listening, and privacy-safe telemetry. |
| **2. Russian Mastery Moat & Guided Path** | Weeks 5–10 | Pre-generated neural Russian audio, 100% stress coverage + "Tap the Stress" drill, dedicated listening/dictation & shadowing, canonical A1–B1 guided unit path, mistake/leech hub, and Hebrew RTL foundation. |
| **3. Living Russian & AI Immersion** | Months 3–4 | Contextual cloze ("Words in the Wild"), offline noun/verb inflection tables, 20+ graded offline stories with tap-to-save SRS, AI voice conversation roleplay, Hebrew core translations, and visual/mascot craft. |
| **4. Scale, Global Reach & Ecosystem** | Month 5+ | Incremental ES module refactor + `checkJs` types, IndexedDB + append-only event sync, Spanish/French UI, "Import Anything" Russian text reader, Android home-screen widgets, and optional post-retention supporter tier. |

---

## Phase 1 — Core Engine, Speed & Retention (Weeks 1–4)

### 1.1 Upgrade Leitner to FSRS-5 Adaptive Spaced Repetition (P0)
- Implement FSRS-5 memory stability ($S$), difficulty ($D$), and retrievability ($R$) scheduling inside `js/srs.js`, lifting the 14-day ceiling so mature words scale cleanly to 30, 90, 180, and 365+ days.
- Keep backward-compatible derived `box` (`1..5`) projections so existing progress bars, charts, cloud sync, and backup imports remain seamless.
- Add dynamic interval previews on flashcard rating buttons (`Hard / Good / Easy`), **leech detection** (cards repeatedly lapsed), and a **7-day review workload forecast**.
- Migrate existing Leitner Box 1–5 cards losslessly on first load.

### 1.2 Compassionate Retention & Smart Habits (P0)
- **Earned Streak Freezes:** Award 1 freeze per 7-day streak (up to 2 stored); automatically preserve streaks across a single missed day.
- **Vacation / Pause Mode:** Let learners pause due-date pressure and streak decay while traveling.
- **Contextual Push Copy:** Upgrade `supabase/functions/send-push` to send actionable reminders (*due count + tricky words ready*) rather than generic nudges.
- **Dashboard Hierarchy Polish:** Streamline `view-dashboard` around Today's Mission, compact stats + freeze indicator, and clear next actions.

### 1.3 Mobile Cold-Start Performance & Build Pipeline (P0)
- **Lazy-Load Heavy Decks & Modules:** Defer `db_expanded.js` (1.47 MB), `db_example.js` (244 KB), and optional modules until selected, cutting initial JS parse/download by ~55–75%.
- **Lightweight Build Pipeline (Vite / esbuild):** Minify JS/CSS, content-hash assets, and auto-generate the `sw.js` precache manifest to eliminate manual `?v=` cache-busting drift.
- **Media Hosting on Supabase Storage (Free Tier) → Cloudflare R2 Scale Path:**
  - Host `assets/images/words/memory` (60.16 MB) and upcoming core neural audio (~8–15 MB) in a public bucket on the existing Supabase project (`1 GB` free storage / `5 GB` monthly free egress) using long `Cache-Control: public, max-age=31536000, immutable` headers.
  - Enforce a bounded **150-asset LRU cache** in `sw.js` with 5–8 card lookahead prefetching so each learner fetches each asset once.
  - Retain Cloudflare R2 (`10 GB` free storage, zero egress fees) as a drop-in `basePath` swap if monthly active traffic approaches Supabase's 5 GB free egress tier.

### 1.4 Audio-First Listening Toggle, Mistake Queue & Launch Telemetry (P0)
- Add an **Audio-First Listening Toggle** on study sessions (hiding Russian text until revealed) and a **Tricky / Mistakes Queue Filter** so learners get immediate listening and remediation value before standalone modes ship.
- Complete remaining manual items in [release-readiness-audit.md](release-readiness-audit.md) and instrument zero-PII product funnels (`first_session_completed`, `mission_completed`, `mode_completed`, `streak_saved`, `sync_recovery`, `ai_outcome`).

---

## Phase 2 — Russian Mastery Moat & Guided Path (Weeks 5–10)

### 2.1 Pre-Generated Neural Russian Audio Library (P0)
- Generate lightweight Opus/MP3 clips (~4–8 KB/word, verified stress accuracy) for the 120 Standard words, 503 Example words, their example sentences, and all Real-Life Challenges (normal `1.0x` + learner-slow `0.75x`).
- Serve from the Supabase Storage `media` bucket with lazy unit caching; keep device `speechSynthesis` strictly as a clearly labeled fallback for custom/expanded words.

### 2.2 100% Russian Stress Coverage & Phonetics Trainer (P1)
- Backfill all missing `\u0301` stress marks across Standard (28 missing), Example (300 missing), and Expanded decks, enforced by a CI content validator.
- Build a 60-second **"Tap the Stressed Vowel"** micro-drill with visual *akanie*/*ikanie* vowel-reduction hints (highlighting unstressed `о` → `а`).

### 2.3 Dedicated Listening, Dictation & Shadowing Modes (P1)
- Standalone **Audio-to-Choice** and **Audio-to-Cyrillic Dictation** modes with slow replay, transcript reveal, and letter-level diff feedback.
- Local-only **Pronunciation Shadowing Loop** (`MediaRecorder`, never uploaded by default) allowing side-by-side *"Native → You"* playback alongside the existing `SpeechEngine` feedback.

### 2.4 Guided A1–B1 Unit Path, Canonical Taxonomy & Diagnostic Placement (P0)
- Normalize `db_expanded.js`'s 678 category labels into ~25 canonical topics with explicit CEFR `level` fields validated in CI.
- Organize core learning into **24 progressive A1–B1 Units**, each combining curated vocabulary, 1 matched offline Grammar topic from `js/grammar_topics.js`, 1 Real-Life Challenge dialogue, and a mixed Unit Checkpoint.
- Tag `placement_questions.json` by domain (Vocabulary, Cases, Verbs/Aspects, Comprehension) so placement outputs a skill profile and recommends a starting unit without falsely marking unseen cards mastered.
- Add a first-class **Mistake & Leech Hub** summarizing recurring error patterns across vocab, writing, and grammar.

### 2.5 Localization Architecture & Hebrew RTL Foundation (P1)
- Extract UI copy into an `i18n/` string layer (`en`, `he` first; `es`, `fr` next) and migrate layout styles to CSS logical properties (`margin-inline`, `padding-inline`, `dir="rtl"`).
- Wire `nativeLanguage` to drive both the full UI and translations rather than only AI prompts.

---

## Phase 3 — Living Russian & AI Immersion (Months 3–4)

### 3.1 Contextual Cloze ("Words in the Wild") & Offline Inflection Tables (P1)
- Practice mature SRS vocabulary *inside inflected Russian sentences* (e.g., supplying Genitive `воды` for card `вода`), uniting Vocabulary SRS with the 24-topic Grammar system.
- Enrich dictionary entries with gender, animacy, aspectual pairs, and offline Russian declension/conjugation tables so learners can inspect forms instantly without network/AI calls.

### 3.2 20+ Graded Offline Mini-Stories & Interactive Reader (P1)
- Expand `js/challenges.js` from 3 scenarios to **20+ A1–B1 graded dialogues and short stories** (travel, cafés, shopping, doctor, daily life, cultural notes).
- Make every word tappable for gloss + stress + audio + **"➕ Save to SRS Deck"**, closing the loop from reading into daily spaced repetition.

### 3.3 AI Voice Conversation Roleplay (P1)
- Add guided CEFR-calibrated Russian roleplay scenarios powered by the authenticated, rate-limited Supabase Edge Function stack and `js/speech.js` push-to-talk voice input.
- Include optional reply hints, gentle inline case/aspect recasts, and one-tap capture of struggled words into SRS.

### 3.4 Hebrew Core Deck Translations & Visual Craft (P1–P2)
- Ship reviewed Hebrew (`he`) translations across the curated A1–A2 units, Standard deck, and Example deck, alongside full RTL QA across mobile and desktop.
- Replace the static `🐻` emoji mascot with a custom illustrated mascot (*Misha*) with reactive states, smooth View Transitions, optional subtle mobile haptics, and comprehensive desktop keyboard shortcuts.

---

## Phase 4 — Scale, Global Reach & Ecosystem (Month 5+)

### 4.1 Incremental Modular Refactor & Static Type Checking (P1)
- Extract feature slices from `js/app.js`, `js/grammar.js`, and `css/styles.css` into clean ES modules (`core/fsrs`, `features/study`, `features/dictionary`, `features/dashboard`, `features/sync`, `i18n/`) without a risky rewrite.
- Enable TypeScript `checkJs` on domain modules and add automated `axe-core` WCAG 2.2 AA accessibility checks + Lighthouse budgets to CI.

### 4.2 IndexedDB & Append-Only Event Sync (P1)
- Migrate local persistence from `localStorage` to IndexedDB (eliminating the 5 MB quota ceiling) and sync append-only, idempotent review events to Supabase with compact stats projections, strict RLS, export, and account-deletion coverage.

### 4.3 "Import Anything" Immersion & Native Platform Polish (P2)
- **Russian Text / Lyrics / Article Importer:** Paste or share any Russian text → highlight known vs. unknown lemmas against SRS → bulk-add unknown words with auto-stress and contextual sentences.
- **Android Native Polish:** Add a Home Screen streak/due-count widget and App Shortcuts ("Today's Mission", "Quick Add Word"); evaluate iOS packaging (Capacitor) once Android D30 retention is proven.
- **Expanded Localization & Optional Supporter Tier:** Add Spanish & French UI/core translations; keep offline SRS, core decks, offline grammar, and backup/export free forever, with an optional supporter tier only after retained-user value and AI unit economics are measured.

---

## Success Metrics & Decision Gates

- **Activation:** `% of new visitors completing their first Today's Mission` (target > 55%), time to first answer.
- **Retention:** D1 / D7 / D30 cohort return, median active learning days/week, streak-freeze recovery rate.
- **Learning:** Mature-card recall accuracy (FSRS target 88–92%), mistake recovery rate, listening/writing accuracy, unit completion.
- **Performance & Reliability:** Cold mobile load < 1.5s, offline startup 99.9%, zero sync data loss, push delivery health.
- **Guardrails:** Core offline learning never requires AI or paid plans; no PII or learner content in analytics; every Supabase migration enforces RLS, `USING`/`WITH CHECK`, export, and deletion compliance.
