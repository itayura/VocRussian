/* Privyetik Roadmap UI Controller: Guided Path, Cloze, Stress Drill, Stories, Roleplay, Shadowing, Text Importer, Forecast & Mascot SVG. */
(function () {
  "use strict";

  const COMPLETED_STORIES_KEY = "voc_russian_completed_stories_v1";

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function getCompletedStories() {
    try {
      return JSON.parse(localStorage.getItem(COMPLETED_STORIES_KEY)) || {};
    } catch {
      return {};
    }
  }

  function markStoryCompleted(storyId, score, total) {
    const map = getCompletedStories();
    const firstTime = !map[storyId];
    map[storyId] = { completedAt: Date.now(), score, total };
    localStorage.setItem(COMPLETED_STORIES_KEY, JSON.stringify(map));
    if (firstTime && window.SRS) {
      window.SRS.addActivityXP(20, "story", { storyId });
    }
    if (window.PrivyetikTelemetry) {
      const s = window.RussianStories?.getById(storyId);
      window.PrivyetikTelemetry.trackStoryComplete(s?.unitId || "", s?.level || "A1", score);
    }
    renderGuidedPath();
  }

  // --- CUSTOM SVG MASCOT (MISHA THE BEAR) ---
  function renderBearSvg(stateType = "idle") {
    const moodColor = stateType === "correct" ? "#10b981" : stateType === "incorrect" ? "#f59e0b" : "#4db6ac";
    const eyes = stateType === "sleep"
      ? `<path d="M22 28 Q25 31 28 28" stroke="#1f2937" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M36 28 Q39 31 42 28" stroke="#1f2937" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : stateType === "correct"
        ? `<path d="M22 28 Q25 24 28 28" stroke="#1f2937" stroke-width="2.3" fill="none" stroke-linecap="round"/><path d="M36 28 Q39 24 42 28" stroke="#1f2937" stroke-width="2.3" fill="none" stroke-linecap="round"/>`
        : `<circle cx="25" cy="27" r="2.4" fill="#1f2937"/><circle cx="39" cy="27" r="2.4" fill="#1f2937"/><circle cx="25.8" cy="26.2" r="0.8" fill="#fff"/><circle cx="39.8" cy="26.2" r="0.8" fill="#fff"/>`;
    const mouth = stateType === "correct"
      ? `<path d="M27 37 Q32 42 37 37" stroke="#1f2937" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : stateType === "incorrect"
        ? `<path d="M28 39 Q32 36 36 39" stroke="#1f2937" stroke-width="2" fill="none" stroke-linecap="round"/>`
        : `<path d="M28 37 Q32 40 36 37" stroke="#1f2937" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    return `
      <svg class="misha-svg misha-state-${stateType}" width="54" height="54" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="17" cy="17" r="8" fill="#8d5b4c"/>
        <circle cx="17" cy="17" r="4.5" fill="#d7a98c"/>
        <circle cx="47" cy="17" r="8" fill="#8d5b4c"/>
        <circle cx="47" cy="17" r="4.5" fill="#d7a98c"/>
        <circle cx="32" cy="33" r="20" fill="#a46c59"/>
        <ellipse cx="32" cy="36" rx="10" ry="8" fill="#e6c3aa"/>
        <ellipse cx="32" cy="33" rx="3.8" ry="2.6" fill="#2d1e18"/>
        ${eyes}
        ${mouth}
        <path d="M19 48 Q32 54 45 48" stroke="${moodColor}" stroke-width="4" fill="none" stroke-linecap="round"/>
      </svg>`;
  }

  function syncMascotSvg(stateType = "idle") {
    const avatar = document.getElementById("dashboard-mascot-avatar");
    if (!avatar || !window.SRS) return;
    const character = window.SRS.getSetting("mascotCharacter", "bear");
    if (character === "bear") {
      avatar.innerHTML = renderBearSvg(stateType);
    }
  }

  // --- DASHBOARD: STREAK FREEZE, MISTAKES BANNER & GUIDED PATH ---
  function renderDashboardExtras() {
    if (!window.SRS) return;
    const protection = window.SRS.getStreakProtectionStatus ? window.SRS.getStreakProtectionStatus() : { freezes: 0, vacationMode: false };
    const freezeBadge = document.getElementById("dashboard-freeze-badge");
    if (freezeBadge) {
      freezeBadge.textContent = protection.vacationMode
        ? "❄️ Vacation Mode active"
        : `🧊 ${protection.freezes} Freeze${protection.freezes === 1 ? "" : "s"}`;
    }

    const leechBanner = document.getElementById("dashboard-leeches-banner");
    const leechText = document.getElementById("dashboard-leeches-text");
    if (leechBanner && leechText && typeof window.SRS.getTrickyCards === "function") {
      const tricky = window.SRS.getTrickyCards();
      const leeches = window.SRS.getLeeches ? window.SRS.getLeeches() : [];
      if (tricky.length > 0) {
        leechBanner.hidden = false;
        leechText.textContent = `${tricky.length} tricky word${tricky.length === 1 ? "" : "s"}${leeches.length ? ` (${leeches.length} leech${leeches.length === 1 ? "" : "es"})` : ""} ready for a quick 2-minute drill.`;
      } else {
        leechBanner.hidden = true;
      }
    }

    renderGuidedPath();
  }

  function renderGuidedPath() {
    const grid = document.getElementById("guided-path-grid");
    const spotlightEl = document.getElementById("guided-path-spotlight");
    if (!grid || !window.GuidedCurriculum || !window.SRS) return;

    const cardProgress = window.SRS.getCardProgressMap();
    const grammarProgress = window.GrammarManager ? window.GrammarManager.getGrammarProgressMap() : {};
    const storiesDone = getCompletedStories();
    const recommended = window.GuidedCurriculum.getRecommendedUnit(cardProgress, grammarProgress, storiesDone);

    if (spotlightEl && recommended) {
      spotlightEl.textContent = `Recommended next: Unit ${recommended.number} · ${recommended.title} (${recommended.level})`;
    }

    grid.replaceChildren();
    window.GuidedCurriculum.UNITS.forEach(unit => {
      const prog = window.GuidedCurriculum.getUnitProgress(unit, cardProgress, grammarProgress, storiesDone);
      const isCurrent = recommended && recommended.id === unit.id;
      const card = el("div", undefined, `card guided-unit-card${isCurrent ? " guided-unit-current" : ""}`);

      const top = el("div", undefined, "guided-unit-top");
      top.append(
        el("span", unit.icon, "guided-unit-icon"),
        el("span", `${unit.level} · Unit ${unit.number}`, "vocab-label-badge"),
        el("span", `${prog.percent}%`, "guided-unit-pct")
      );

      const title = el("h3", unit.title, "guided-unit-title");
      const desc = el("p", unit.description, "journey-muted guided-unit-desc");

      const barTrack = el("div", undefined, "progress-track-bar guided-unit-bar");
      const barFill = el("div", undefined, "progress-fill-bar");
      barFill.style.width = `${prog.percent}%`;
      barTrack.append(barFill);

      const actions = el("div", undefined, "guided-unit-actions");
      const wordsBtn = el("button", `Words (${prog.wordsMastered}/${prog.wordsTotal})`, "btn btn-primary btn-sm");
      wordsBtn.type = "button";
      wordsBtn.addEventListener("click", () => {
        window.SRS.setActiveDb("standard");
        if (window.startStudySession) {
          window.startStudySession("flashcard", { ids: unit.wordIds, purpose: { type: "unit", unitId: unit.id } });
        }
      });

      const grammarBtn = el("button", "Grammar", "btn btn-secondary btn-sm");
      grammarBtn.type = "button";
      grammarBtn.addEventListener("click", () => {
        if (window.switchView) window.switchView("grammar");
        const topicId = unit.grammarTopicIds[0];
        if (topicId && window.GrammarManager?.selectTopic) {
          setTimeout(() => window.GrammarManager.selectTopic(topicId), 50);
        }
      });

      const storyBtn = el("button", prog.storyDone ? "✓ Story" : "Story", "btn btn-secondary btn-sm");
      storyBtn.type = "button";
      storyBtn.addEventListener("click", () => openStoriesLab(unit.storyId));

      actions.append(wordsBtn, grammarBtn, storyBtn);
      card.append(top, title, desc, barTrack, actions);
      grid.append(card);
    });
  }

  // --- STATS VIEW: 7-DAY REVIEW FORECAST & MISTAKES HUB ---
  function renderStatsEnhancements() {
    if (!window.SRS) return;
    const forecastGrid = document.getElementById("stats-forecast-grid");
    if (forecastGrid && typeof window.SRS.getReviewForecast === "function") {
      const forecast = window.SRS.getReviewForecast(7);
      const maxCount = Math.max(...forecast.map(d => d.count), 5);
      forecastGrid.replaceChildren();
      forecast.forEach(day => {
        const col = el("div", undefined, "forecast-col");
        const countEl = el("span", String(day.count), "forecast-count");
        const track = el("div", undefined, "forecast-bar-track");
        const fill = el("div", undefined, "forecast-bar-fill");
        fill.style.height = `${Math.max(6, Math.round((day.count / maxCount) * 100))}%`;
        track.append(fill);
        const label = el("span", day.label, "forecast-day");
        col.append(countEl, track, label);
        forecastGrid.append(col);
      });
    }

    const mistakesList = document.getElementById("stats-mistakes-list");
    if (mistakesList && typeof window.SRS.getTrickyCards === "function") {
      const tricky = window.SRS.getTrickyCards().slice(0, 12);
      mistakesList.replaceChildren();
      if (!tricky.length) {
        mistakesList.append(el("p", "No tricky words or leeches right now — great retention!", "journey-muted"));
        return;
      }
      tricky.forEach(w => {
        const prog = window.SRS.getCardProgress(w.id);
        const chip = el("button", undefined, "mistake-chip");
        chip.type = "button";
        chip.innerHTML = `<strong lang="ru">${window.escapeHTML(w.accented || w.word)}</strong><span>${window.escapeHTML(w.translation)}</span>${prog.leech ? `<em class="leech-tag">Leech</em>` : ""}`;
        chip.addEventListener("click", () => {
          if (window.AudioEngine) window.AudioEngine.speak(w.word, 1.0, w.id);
        });
        mistakesList.append(chip);
      });
    }
  }

  // --- INTERACTIVE ROADMAP LAB DIALOG (CLOZE, STRESS, STORIES, ROLEPLAY) ---
  function getLabDialog() {
    const dialog = document.getElementById("roadmap-lab-dialog");
    return dialog;
  }

  function openLabDialog(eyebrow, title, renderBodyFn) {
    const dialog = getLabDialog();
    if (!dialog) return;
    document.getElementById("roadmap-lab-eyebrow").textContent = eyebrow;
    document.getElementById("roadmap-lab-title").textContent = title;
    const body = document.getElementById("roadmap-lab-body");
    body.replaceChildren();
    renderBodyFn(body, dialog);
    if (!dialog.open) dialog.showModal();
  }

  // 1. CONTEXT CLOZE ("WORDS IN THE WILD")
  function openClozeLab() {
    if (!window.ContextCloze || !window.SRS) return;
    const words = window.SRS.getAllWords().filter(w => !window.SRS.getCardProgress(w.id).hidden);
    const items = window.ContextCloze.buildSession(words, 8);
    if (!items.length) {
      window.alert("This deck does not have enough example sentences for Context Cloze yet.");
      return;
    }
    let idx = 0;
    let score = 0;

    openLabDialog("WORDS IN THE WILD", "Contextual Cloze", (body, dialog) => {
      const renderItem = () => {
        body.replaceChildren();
        if (idx >= items.length) {
          const xp = score * 5;
          if (xp > 0) window.SRS.addActivityXP(xp, "cloze", { count: items.length, score });
          if (window.PrivyetikTelemetry) window.PrivyetikTelemetry.trackDrillComplete("cloze", score, items.length);
          body.append(
            el("div", "🧩", "lab-hero-emoji"),
            el("h3", `You got ${score} of ${items.length} right!`),
            el("p", `+${xp} XP earned practicing Russian words inside real sentences.`, "journey-muted")
          );
          const done = el("button", "Back to Study", "btn btn-primary");
          done.type = "button";
          done.addEventListener("click", () => dialog.close());
          body.append(done);
          return;
        }
        const item = items[idx];
        body.append(el("p", `Sentence ${idx + 1} of ${items.length} · Base word: ${item.baseWord} (${item.translation})`, "journey-muted"));
        const sentenceEl = el("div", item.maskedSentence, "lab-sentence-box");
        sentenceEl.lang = "ru";
        body.append(sentenceEl);
        if (item.sentenceEn) body.append(el("p", item.sentenceEn, "journey-muted"));

        const feedback = el("p", "", "lab-feedback");
        const choicesGrid = el("div", undefined, "challenge-choices");
        const nextBtn = el("button", "Next sentence →", "btn btn-primary");
        nextBtn.type = "button";
        nextBtn.hidden = true;
        nextBtn.addEventListener("click", () => { idx++; renderItem(); });

        item.choices.forEach(choice => {
          const btn = el("button", choice, "btn btn-secondary");
          btn.type = "button";
          btn.lang = "ru";
          btn.addEventListener("click", () => {
            choicesGrid.querySelectorAll("button").forEach(b => { b.disabled = true; });
            const ok = choice === item.answer;
            if (ok) {
              score++;
              btn.classList.add("challenge-correct");
              feedback.textContent = `✓ Correct! ${item.fullSentence}`;
              feedback.className = "lab-feedback challenge-correct";
              if (window.AudioEngine) {
                window.AudioEngine.playSuccess();
                window.AudioEngine.speak(item.fullSentence);
              }
            } else {
              btn.classList.add("challenge-incorrect");
              feedback.textContent = `Answer: «${item.answer}» — ${item.fullSentence}`;
              feedback.className = "lab-feedback challenge-incorrect";
              if (window.AudioEngine) window.AudioEngine.playError();
            }
            nextBtn.hidden = false;
          });
          choicesGrid.append(btn);
        });
        body.append(choicesGrid, feedback, nextBtn);
      };
      renderItem();
    });
  }

  // 2. STRESS & PHONETICS MICRO-DRILL
  function openStressLab() {
    if (!window.StressDrill || !window.SRS) return;
    const pool = [...(window.defaultVocabulary || []), ...window.SRS.getAllWords()];
    const round = window.StressDrill.buildRound(pool, 8);
    if (!round.length) {
      window.alert("No stressed multi-syllable words found in this deck.");
      return;
    }
    let idx = 0;
    let score = 0;

    openLabDialog("RUSSIAN PHONETICS", "Tap the Stressed Vowel", (body, dialog) => {
      const renderWord = () => {
        body.replaceChildren();
        if (idx >= round.length) {
          const xp = score * 4;
          if (xp > 0) window.SRS.addActivityXP(xp, "stress_drill", { count: round.length, score });
          if (window.PrivyetikTelemetry) window.PrivyetikTelemetry.trackDrillComplete("stress", score, round.length);
          body.append(
            el("div", "🎯", "lab-hero-emoji"),
            el("h3", `Stress Accuracy: ${score} / ${round.length}`),
            el("p", `+${xp} XP earned mastering Russian stress & vowel reduction.`, "journey-muted")
          );
          const done = el("button", "Done", "btn btn-primary");
          done.type = "button";
          done.addEventListener("click", () => dialog.close());
          body.append(done);
          return;
        }
        const item = round[idx];
        body.append(el("p", `Word ${idx + 1} of ${round.length} · Meaning: ${item.translation}`, "journey-muted"));
        const listenBtn = el("button", "🔊 Listen", "btn btn-secondary");
        listenBtn.type = "button";
        listenBtn.addEventListener("click", () => window.AudioEngine?.speak(item.word, 0.85, item.id));
        body.append(listenBtn);

        const tilesRow = el("div", undefined, "stress-tiles-row");
        const feedback = el("p", "Tap the vowel that carries the main stress.", "lab-feedback");
        const nextBtn = el("button", "Next word →", "btn btn-primary");
        nextBtn.type = "button";
        nextBtn.hidden = true;
        nextBtn.addEventListener("click", () => { idx++; renderWord(); });

        item.letters.forEach(letter => {
          const tile = el("button", letter.char, `stress-tile${letter.isVowel ? " is-vowel" : " is-consonant"}`);
          tile.type = "button";
          tile.disabled = !letter.isVowel;
          tile.addEventListener("click", () => {
            tilesRow.querySelectorAll("button").forEach(b => { b.disabled = true; });
            const res = window.StressDrill.checkTap(item, letter.index);
            if (res.correct) {
              score++;
              tile.classList.add("challenge-correct");
              feedback.className = "lab-feedback challenge-correct";
              if (window.AudioEngine) window.AudioEngine.playSuccess();
            } else {
              tile.classList.add("challenge-incorrect");
              const rightBtn = tilesRow.children[res.stressedIndex];
              if (rightBtn) rightBtn.classList.add("challenge-correct");
              feedback.className = "lab-feedback challenge-incorrect";
              if (window.AudioEngine) window.AudioEngine.playError();
            }
            feedback.textContent = res.explanation;
            window.AudioEngine?.speak(item.word, 0.85, item.id);
            nextBtn.hidden = false;
          });
          tilesRow.append(tile);
        });

        body.append(tilesRow, feedback, nextBtn);
      };
      renderWord();
    });
  }

  // 3. GRADED STORIES READER (WITH TAP-TO-SAVE GLOSSARY)
  function openStoriesLab(initialStoryId = null) {
    if (!window.RussianStories) return;
    const completed = getCompletedStories();

    openLabDialog("IMMERSIVE READING", "Graded Russian Stories", (body) => {
      const renderList = () => {
        body.replaceChildren();
        const grid = el("div", undefined, "story-picker-grid");
        window.RussianStories.getAll().forEach(story => {
          const btn = el("button", undefined, "card story-picker-card");
          btn.type = "button";
          const isDone = Boolean(completed[story.id]);
          btn.innerHTML = `<div class="story-picker-head"><span>${story.icon}</span><span class="vocab-label-badge">${story.level}</span>${isDone ? `<span class="story-done-badge">✓ Read</span>` : ""}</div><strong>${window.escapeHTML(story.title)}</strong><span class="journey-muted">${window.escapeHTML(story.subtitle)}</span>`;
          btn.addEventListener("click", () => renderReader(story));
          grid.append(btn);
        });
        body.append(grid);
      };

      const renderReader = (story) => {
        body.replaceChildren();
        const topRow = el("div", undefined, "story-reader-toolbar");
        const backBtn = el("button", "← All Stories", "btn btn-secondary btn-sm");
        backBtn.type = "button";
        backBtn.addEventListener("click", renderList);

        let showTranslations = true;
        const toggleTransBtn = el("button", "Hide English", "btn btn-secondary btn-sm");
        toggleTransBtn.type = "button";
        topRow.append(backBtn, el("span", `${story.level} · ${story.title}`, "vocab-label-badge"), toggleTransBtn);
        body.append(topRow);

        const glossPopup = el("div", "Tap any highlighted Russian word or glossary chip below to hear it and save it to your Custom Deck.", "story-gloss-banner");
        body.append(glossPopup);

        const linesWrap = el("div", undefined, "story-lines-wrap");
        const glossMap = new Map(story.glossary.map(g => [g.word.toLowerCase(), g]));

        story.lines.forEach(line => {
          const card = el("div", undefined, "story-line-card");
          const head = el("div", undefined, "story-line-head");
          head.append(el("strong", line.speaker));
          const speakLineBtn = el("button", "🔊", "btn btn-secondary btn-sm");
          speakLineBtn.type = "button";
          speakLineBtn.setAttribute("aria-label", "Play line audio");
          speakLineBtn.addEventListener("click", () => window.AudioEngine?.speak(line.ru));
          head.append(speakLineBtn);

          const ruP = el("p", undefined, "story-line-ru");
          ruP.lang = "ru";
          line.ru.split(/(\s+)/).forEach(part => {
            const clean = part.toLowerCase().replace(/[^а-яё-]/g, "");
            if (!clean) {
              ruP.append(document.createTextNode(part));
              return;
            }
            const span = el("button", part, "story-token-btn");
            span.type = "button";
            const match = glossMap.get(clean) || story.glossary.find(g => clean.startsWith(g.word.slice(0, Math.max(3, g.word.length - 1))));
            if (match) span.classList.add("has-gloss");
            span.addEventListener("click", () => {
              window.AudioEngine?.speak(clean);
              glossPopup.replaceChildren();
              if (match) {
                glossPopup.append(
                  el("strong", `${match.base} — ${match.en} (${match.pos}) `),
                  (() => {
                    const saveBtn = el("button", "➕ Save to Deck", "btn btn-primary btn-sm");
                    saveBtn.type = "button";
                    saveBtn.addEventListener("click", () => {
                      if (!window.SRS) return;
                      const prevDb = window.SRS.getActiveDb();
                      window.SRS.addCustomWord({ word: match.base.replace(/\u0301/g, ""), accented: match.base, translation: match.en, pos: match.pos, level: story.level, category: "Stories", exampleRu: line.ru, exampleEn: line.en });
                      window.SRS.setActiveDb(prevDb);
                      saveBtn.textContent = "✓ Saved";
                      saveBtn.disabled = true;
                    });
                    return saveBtn;
                  })()
                );
              } else {
                glossPopup.textContent = `Pronounced: «${clean}»`;
              }
            });
            ruP.append(span);
          });

          const enP = el("p", `${line.en} (${line.translit})`, "journey-muted story-line-en");
          card.append(head, ruP, enP);
          linesWrap.append(card);
        });

        toggleTransBtn.addEventListener("click", () => {
          showTranslations = !showTranslations;
          toggleTransBtn.textContent = showTranslations ? "Hide English" : "Show English";
          linesWrap.querySelectorAll(".story-line-en").forEach(n => { n.hidden = !showTranslations; });
        });

        // Comprehension Quiz
        const quizWrap = el("div", undefined, "story-quiz-wrap");
        quizWrap.append(el("h4", "Quick Comprehension Check"));
        let answered = 0;
        let correctCount = 0;
        const quizStatus = el("p", "", "lab-feedback");

        story.questions.forEach((q, qIdx) => {
          const qCard = el("div", undefined, "story-quiz-q");
          qCard.append(el("p", `${qIdx + 1}. ${q.prompt}`));
          const row = el("div", undefined, "challenge-choices");
          q.choices.forEach(c => {
            const b = el("button", c, "btn btn-secondary btn-sm");
            b.type = "button";
            b.addEventListener("click", () => {
              row.querySelectorAll("button").forEach(x => { x.disabled = true; });
              answered++;
              if (c === q.answer) {
                correctCount++;
                b.classList.add("challenge-correct");
                window.AudioEngine?.playSuccess();
              } else {
                b.classList.add("challenge-incorrect");
                window.AudioEngine?.playError();
              }
              qCard.append(el("p", q.explanation, "journey-muted"));
              if (answered === story.questions.length) {
                markStoryCompleted(story.id, correctCount, story.questions.length);
                quizStatus.textContent = `✓ Story complete (${correctCount}/${story.questions.length})!`;
                quizStatus.className = "lab-feedback challenge-correct";
              }
            });
            row.append(b);
          });
          qCard.append(row);
          quizWrap.append(qCard);
        });

        body.append(linesWrap, quizWrap, quizStatus);
      };

      if (initialStoryId) {
        const s = window.RussianStories.getById(initialStoryId);
        if (s) renderReader(s);
        else renderList();
      } else {
        renderList();
      }
    });
  }

  // 4. GUIDED VOICE ROLEPLAY
  function openRoleplayLab() {
    if (!window.RoleplayEngine) return;
    openLabDialog("CONVERSATION PRACTICE", "Guided Russian Roleplay", (body) => {
      let currentScenario = window.RoleplayEngine.getScenarios()[0];
      let history = [];
      let turnIndex = 0;

      const renderScenarioShell = () => {
        body.replaceChildren();
        const picker = el("div", undefined, "roleplay-scenario-strip");
        window.RoleplayEngine.getScenarios().forEach(sc => {
          const chip = el("button", `${sc.icon} ${sc.title} (${sc.level})`, `btn btn-sm ${sc.id === currentScenario.id ? "btn-primary" : "btn-secondary"}`);
          chip.type = "button";
          chip.addEventListener("click", () => {
            currentScenario = sc;
            history = [];
            turnIndex = 0;
            renderScenarioShell();
          });
          picker.append(chip);
        });

        const chatLog = el("div", undefined, "roleplay-chat-log");
        const tipBox = el("p", `Partner: ${currentScenario.partnerRole} (${currentScenario.level})`, "journey-muted");
        const suggestionsRow = el("div", undefined, "roleplay-suggestions");

        const form = el("form", undefined, "roleplay-input-form");
        const input = el("input");
        input.type = "text";
        input.className = "filter-input";
        input.placeholder = "Reply in Russian (or tap a suggestion)...";
        input.lang = "ru";
        const micBtn = el("button", "🎙️", "btn btn-secondary");
        micBtn.type = "button";
        micBtn.title = "Speak Russian";
        const sendBtn = el("button", "Send", "btn btn-primary");
        sendBtn.type = "submit";
        form.append(input, micBtn, sendBtn);

        const appendTurn = (role, ru, en, translit = "") => {
          const bubble = el("div", undefined, `roleplay-bubble roleplay-${role}`);
          const ruRow = el("div", undefined, "roleplay-bubble-ru");
          const txt = el("span", ru);
          txt.lang = "ru";
          ruRow.append(txt);
          if (role === "partner") {
            const speakBtn = el("button", "🔊", "btn btn-secondary btn-sm");
            speakBtn.type = "button";
            speakBtn.addEventListener("click", () => window.AudioEngine?.speak(ru));
            ruRow.append(speakBtn);
          }
          bubble.append(ruRow);
          if (translit) bubble.append(el("small", `[${translit}]`, "journey-muted"));
          if (en) bubble.append(el("p", en, "journey-muted"));
          chatLog.append(bubble);
          chatLog.scrollTop = chatLog.scrollHeight;
        };

        const setSuggestions = (list) => {
          suggestionsRow.replaceChildren();
          (list || []).forEach(text => {
            const b = el("button", text, "btn btn-secondary btn-sm");
            b.type = "button";
            b.lang = "ru";
            b.addEventListener("click", () => submitUserText(text));
            suggestionsRow.append(b);
          });
        };

        const submitUserText = async (rawText) => {
          const msg = String(rawText || "").trim();
          if (!msg) return;
          input.value = "";
          appendTurn("user", msg, "");
          history.push({ role: "user", text: msg });
          sendBtn.disabled = true;

          const nativeLanguage = window.SRS ? window.SRS.getSetting("nativeLanguage", "en") : "en";
          const client = window.SupabaseSync?.user ? window.SupabaseSync.client : null;
          const res = await window.RoleplayEngine.sendTurn({
            scenarioId: currentScenario.id,
            userMessage: msg,
            history,
            turnIndex,
            nativeLanguage,
            supabaseClient: client,
            network: window.PrivyetikNetwork
          });
          turnIndex++;
          sendBtn.disabled = false;
          history.push({ role: "partner", text: res.replyRu });
          appendTurn("partner", res.replyRu, res.replyTranslation, res.replyTranslit);
          window.AudioEngine?.speak(res.replyRu);
          tipBox.textContent = res.feedback || "";
          setSuggestions(res.suggestedReplies);
          if (turnIndex === 2 && window.SRS) {
            window.SRS.addActivityXP(15, "roleplay", { scenario: currentScenario.id });
            window.PrivyetikTelemetry?.trackRoleplayComplete(currentScenario.id, currentScenario.level, turnIndex);
          }
        };

        form.addEventListener("submit", (e) => {
          e.preventDefault();
          submitUserText(input.value);
        });

        micBtn.addEventListener("click", async () => {
          if (!window.SpeechEngine?.isSupported?.()) {
            tipBox.textContent = "Speech recognition is unavailable on this browser — type or tap a suggestion below.";
            return;
          }
          try {
            micBtn.disabled = true;
            const res = await window.SpeechEngine.startListening({ lang: "ru-RU" });
            micBtn.disabled = false;
            if (res?.transcript) submitUserText(res.transcript);
          } catch {
            micBtn.disabled = false;
          }
        });

        appendTurn("partner", currentScenario.openingRu, currentScenario.openingEn, currentScenario.openingTranslit);
        setSuggestions(currentScenario.suggestions);
        body.append(picker, chatLog, tipBox, suggestionsRow, form);
      };

      renderScenarioShell();
    });
  }

  // --- RUSSIAN TEXT / ARTICLE IMPORTER ---
  function setupTextImporterModal() {
    const openBtn = document.getElementById("dict-import-text-btn");
    const analyzeBtn = document.getElementById("text-importer-analyze-btn");
    const saveNewBtn = document.getElementById("text-importer-save-btn");
    const closeBtn = document.getElementById("modal-text-importer-close");
    if (!openBtn || !analyzeBtn) return;

    let lastAnalysis = null;

    openBtn.addEventListener("click", () => {
      if (window.openModal) window.openModal("modal-text-importer");
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        if (window.closeModal) window.closeModal("modal-text-importer");
      });
    }

    analyzeBtn.addEventListener("click", () => {
      const raw = document.getElementById("text-importer-input")?.value || "";
      if (!raw.trim() || !window.RussianTextImporter || !window.SRS) return;
      const vocab = [
        ...(window.defaultVocabulary || []),
        ...(window.exampleVocabulary || []),
        ...(window.expandedVocabulary || []),
        ...window.SRS.getCustomWordsList()
      ];
      lastAnalysis = window.RussianTextImporter.analyzeText(raw, vocab, window.SRS.getCardProgressMap());
      window.PrivyetikTelemetry?.trackTextImport(lastAnalysis.uniqueCount);

      const summary = document.getElementById("text-importer-summary");
      const list = document.getElementById("text-importer-results");
      summary.textContent = `${lastAnalysis.coveragePct}% known coverage · ${lastAnalysis.knownCount} known · ${lastAnalysis.learningCount} learning · ${lastAnalysis.newCount} new words`;
      list.replaceChildren();
      lastAnalysis.words.slice(0, 60).forEach(entry => {
        const chip = el("span", `${entry.token}${entry.matchedWord ? ` (${entry.matchedWord.translation})` : ""}`, `importer-word-pill status-${entry.status}`);
        list.append(chip);
      });
      if (saveNewBtn) {
        const addable = lastAnalysis.words.filter(w => w.status === "new");
        saveNewBtn.hidden = addable.length === 0;
        saveNewBtn.textContent = `➕ Add ${Math.min(addable.length, 25)} new words to Custom Deck`;
      }
    });

    if (saveNewBtn) {
      saveNewBtn.addEventListener("click", () => {
        if (!lastAnalysis || !window.SRS) return;
        const addable = lastAnalysis.words.filter(w => w.status === "new").slice(0, 25);
        addable.forEach(item => {
          window.SRS.addCustomWord({
            word: item.matchedWord ? item.matchedWord.word : item.token,
            accented: item.matchedWord ? (item.matchedWord.accented || item.matchedWord.word) : item.token,
            translation: item.matchedWord ? item.matchedWord.translation : "Imported from Russian text",
            pos: item.matchedWord?.pos || "noun",
            level: item.matchedWord?.level || "A1",
            category: "Imported Text",
            exampleRu: item.contextSentence,
            exampleEn: ""
          });
        });
        saveNewBtn.textContent = `✓ Saved ${addable.length} words!`;
        saveNewBtn.disabled = true;
        if (window.refreshAppUI) window.refreshAppUI();
      });
    }
  }

  // --- PRONUNCIATION SHADOWING LOOP & DISTRACTION-FREE MODE ---
  function setupStudyUXEnhancements() {
    const focusBtn = document.getElementById("study-focus-toggle-btn");
    if (focusBtn) {
      focusBtn.addEventListener("click", () => {
        const active = document.body.classList.toggle("distraction-free-study");
        focusBtn.setAttribute("aria-pressed", String(active));
        focusBtn.textContent = active ? "✕ Exit Focus" : "⛶ Focus";
      });
    }

    const recordBtn = document.getElementById("pronounce-shadow-record-btn");
    const compareBtn = document.getElementById("pronounce-shadow-compare-btn");
    if (recordBtn && compareBtn && window.AudioEngine) {
      recordBtn.addEventListener("click", async () => {
        if (!window.AudioEngine.isShadowSupported()) {
          window.alert("Audio recording is not supported in this browser.");
          return;
        }
        if (window.AudioEngine.isRecordingShadow()) {
          await window.AudioEngine.stopShadowRecording();
          recordBtn.textContent = "🔴 Record Mine";
          compareBtn.hidden = !window.AudioEngine.hasShadowRecording();
        } else {
          try {
            await window.AudioEngine.startShadowRecording();
            recordBtn.textContent = "⏹️ Stop Recording";
          } catch {
            window.alert("Microphone permission is needed to record your pronunciation.");
          }
        }
      });

      compareBtn.addEventListener("click", async () => {
        const wordText = document.getElementById("pronounce-word")?.textContent || "";
        window.AudioEngine.speak(wordText, 0.9);
        setTimeout(() => {
          window.AudioEngine.playShadowRecording();
        }, 1200);
      });
    }
  }

  function wireEntryPoints() {
    const closeLabBtn = document.getElementById("roadmap-lab-close");
    const labDialog = getLabDialog();
    if (closeLabBtn && labDialog) {
      closeLabBtn.addEventListener("click", () => labDialog.close());
    }

    const bind = (id, fn) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", fn);
    };
    bind("mode-select-cloze", openClozeLab);
    bind("mode-select-stress", openStressLab);
    bind("mode-select-stories", () => openStoriesLab(null));
    bind("mode-select-roleplay", openRoleplayLab);
    bind("dashboard-leeches-start-btn", () => {
      if (!window.SRS || !window.startStudySession) return;
      const ids = window.SRS.getTrickyCards().slice(0, 12).map(w => w.id);
      if (ids.length) window.startStudySession("flashcard", { ids, purpose: { type: "retry" } });
    });

    setupTextImporterModal();
    setupStudyUXEnhancements();
  }

  function init() {
    wireEntryPoints();
    syncMascotSvg("idle");
    renderDashboardExtras();
    if (window.PrivyetikI18n && window.SRS) {
      window.PrivyetikI18n.applyLanguage(window.SRS.getSetting("nativeLanguage", "en"));
    }
  }

  window.RoadmapUI = {
    init,
    syncMascotSvg,
    renderDashboardExtras,
    renderStatsEnhancements,
    openClozeLab,
    openStressLab,
    openStoriesLab,
    openRoleplayLab
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
