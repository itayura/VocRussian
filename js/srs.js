// Privyetik Spaced Repetition System (SRS) & State Management

(function () {
  const DAY_MS = 24 * 60 * 60 * 1000;

  // Fallback box intervals (used for manual box promotions / legacy migration)
  const INTERVALS = {
    1: 1 * DAY_MS,   // Box 1: 1 day
    2: 2 * DAY_MS,   // Box 2: 2 days
    3: 4 * DAY_MS,   // Box 3: 4 days
    4: 7 * DAY_MS,   // Box 4: 7 days
    5: 14 * DAY_MS,  // Box 5: 14 days
  };

  // FSRS-5 adaptive scheduling constants (power forgetting curve, R(S,S) = 0.9)
  const FSRS_DECAY = -0.5;
  const FSRS_FACTOR = 19 / 81;
  const FSRS_REQUEST_RETENTION = 0.9;
  const FSRS_MAX_INTERVAL_DAYS = 365;
  const FSRS_INITIAL_STABILITY = { 1: 1.0, 2: 1.5, 3: 2.4, 4: 5.0 };
  const FSRS_INITIAL_DIFFICULTY = { 1: 7.2, 2: 6.2, 3: 5.0, 4: 3.6 };
  const BOX_SEED_STABILITY = { 1: 1.0, 2: 2.4, 3: 5.0, 4: 10.0, 5: 21.0 };
  const LEECH_LAPSE_THRESHOLD = 4;
  const MAX_STREAK_FREEZES = 2;

  const DAILY_STREAK_XP = 20;
  const MAX_ACTIVITY_LOG_ENTRIES = 500;

  const STORAGE_KEYS = {
    PROGRESS: "voc_russian_progress", // card status: box, nextReview, fsrs, stats
    CUSTOM_WORDS: "voc_russian_custom", // custom words added by user
    GLOBAL_STATS: "voc_russian_stats", // streak, XP, correct/wrong counts, history logs
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function stabilityToBox(days) {
    if (days < 2) return 1;
    if (days < 4.5) return 2;
    if (days < 10) return 3;
    if (days < 21) return 4;
    return 5;
  }

  function formatIntervalDays(days) {
    const rounded = Math.max(1, Math.round(days));
    if (rounded < 30) return `${rounded}d`;
    if (rounded < 335) return `${(rounded / 30).toFixed(1).replace(/\.0$/, "")}mo`;
    return `${(rounded / 365).toFixed(1).replace(/\.0$/, "")}yr`;
  }

  function ensureFsrsState(prog) {
    if (prog.fsrs && Number.isFinite(prog.fsrs.stability) && Number.isFinite(prog.fsrs.difficulty)) {
      return prog.fsrs;
    }
    const reps = (prog.correctCount || 0) + (prog.wrongCount || 0);
    const box = clamp(Math.round(Number(prog.box) || 1), 1, 5);
    return {
      stability: reps > 0 || box > 1 ? (BOX_SEED_STABILITY[box] || 1.0) : 0,
      difficulty: 5.0,
      reps: reps,
      lapses: prog.wrongCount || 0,
      lastReview: prog.updatedAt || null
    };
  }

  function computeFsrsNext(prog, isCorrect, rating, now) {
    const grade = !isCorrect ? 1 : (rating === "easy" ? 4 : (rating === "hard" ? 2 : 3));
    const prev = ensureFsrsState(prog);
    const hasPrior = prev.stability > 0 && (prev.reps > 0 || (prog.box || 1) > 1);

    let stability;
    let difficulty;
    let lapses = prev.lapses || 0;
    const reps = (prev.reps || 0) + 1;

    if (!hasPrior) {
      stability = FSRS_INITIAL_STABILITY[grade];
      difficulty = FSRS_INITIAL_DIFFICULTY[grade];
      if (grade === 1) lapses += 1;
    } else {
      const elapsedDays = prev.lastReview ? Math.max(0, (now - prev.lastReview) / DAY_MS) : prev.stability;
      const retrievability = Math.pow(1 + FSRS_FACTOR * (elapsedDays / Math.max(0.1, prev.stability)), FSRS_DECAY);
      // Difficulty mean-reverts gently toward 5.0
      const rawD = prev.difficulty - 0.7 * (grade - 3);
      difficulty = clamp(0.9 * rawD + 0.1 * 5.0, 1.0, 10.0);

      if (grade === 1) {
        lapses += 1;
        // Post-lapse stability resets review to 1 day while tracking difficulty/lapses
        stability = 1.0;
      } else {
        const hardPenalty = grade === 2 ? 0.65 : 1.0;
        const easyBonus = grade === 4 ? 1.35 : 1.0;
        const effectiveR = Math.min(retrievability, FSRS_REQUEST_RETENTION);
        const factor = Math.exp(1.55) * (11 - difficulty) * Math.pow(Math.max(0.5, prev.stability), -0.15) * (Math.exp(0.95 * (1 - effectiveR)) - 1) * hardPenalty * easyBonus;
        const minGrowth = grade === 4 ? 1.8 : (grade === 3 ? 1.35 : 1.1);
        stability = clamp(prev.stability * Math.max(minGrowth, 1 + factor), 1.0, FSRS_MAX_INTERVAL_DAYS);
      }
    }

    const intervalDays = grade === 1
      ? 1
      : clamp(Math.round(stability * 10) / 10, 1, FSRS_MAX_INTERVAL_DAYS);
    const box = grade === 1 ? 1 : stabilityToBox(intervalDays);

    return {
      stability: Math.round(stability * 100) / 100,
      difficulty: Math.round(difficulty * 100) / 100,
      reps,
      lapses,
      lastReview: now,
      intervalDays,
      box,
      leech: lapses >= LEECH_LAPSE_THRESHOLD
    };
  }

  // State caches
  let cardProgress = {};
  let overridesCache = null;
  function getOverridesCached() {
    if (overridesCache === null) {
      try { overridesCache = JSON.parse(localStorage.getItem("voc_russian_overrides")) || {}; } catch { overridesCache = {}; }
    }
    return overridesCache;
  }
  function invalidateOverridesCache() { overridesCache = null; }
  let customWords = [];
  let globalStats = {
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    totalCorrect: 0,
    totalAttempts: 0,
    dailyXpLog: {} // { "YYYY-MM-DD": xpValue }
  };

  // --- INTERNAL UTILS ---

  function triggerBgPush(type, id, data) {
    if (window.SupabaseSync && typeof window.SupabaseSync.handleLocalChange === "function") {
      window.SupabaseSync.handleLocalChange(type, id, data);
    }
  }

  function loadFromStorage() {
    try {
      cardProgress = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS)) || {};
      customWords = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_WORDS)) || [];
      globalStats = JSON.parse(localStorage.getItem(STORAGE_KEYS.GLOBAL_STATS)) || {
        xp: 0,
        streak: 0,
        lastActiveDate: null,
        totalCorrect: 0,
        totalAttempts: 0,
        dailyXpLog: {}
      };
      if (!globalStats.settings) {
        globalStats.settings = {};
      }
      const legacyDummy = cardProgress.dummy_xp_holder;
      if (legacyDummy) {
        globalStats.totalCorrect = Math.max(0, (globalStats.totalCorrect || 0) - (legacyDummy.correctCount || 0));
        globalStats.totalAttempts = Math.max(0, (globalStats.totalAttempts || 0) - (legacyDummy.correctCount || 0) - (legacyDummy.wrongCount || 0));
        delete cardProgress.dummy_xp_holder;
      }
    } catch (e) {
      console.error("Failed to load local storage state, initializing empty.", e);
      cardProgress = {};
      customWords = [];
      globalStats = { xp: 0, streak: 0, lastActiveDate: null, totalCorrect: 0, totalAttempts: 0, dailyXpLog: {}, settings: {} };
    }
  }

  function saveToStorage() {
    if (globalStats && globalStats.settings) {
      globalStats.settings.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      globalStats.settings.timezoneOffset = -new Date().getTimezoneOffset(); // offset in minutes
    }
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(cardProgress));
    localStorage.setItem(STORAGE_KEYS.CUSTOM_WORDS, JSON.stringify(customWords));
    localStorage.setItem(STORAGE_KEYS.GLOBAL_STATS, JSON.stringify(globalStats));
    if (typeof window !== "undefined" && window.PrivyetikIDB && typeof window.PrivyetikIDB.put === "function") {
      window.PrivyetikIDB.put("voc_russian_backup_mirror", { cardProgress, customWords, globalStats, savedAt: Date.now() });
    }
  }

  function getFormattedDate(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getCalendarDayNumber(dateString) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString || "");
    if (!match) return null;
    return Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000);
  }

  function getCalendarDayDifference(fromDate, toDate) {
    const fromDay = getCalendarDayNumber(fromDate);
    const toDay = getCalendarDayNumber(toDate);
    if (fromDay === null || toDay === null) return null;
    return toDay - fromDay;
  }

  function checkAndUpdateStreak() {
    const todayStr = getFormattedDate();
    globalStats.settings = globalStats.settings || {};
    if (!globalStats.lastActiveDate) {
      globalStats.streak = 0;
      return;
    }

    // Vacation mode protects streaks while the learner is away
    if (globalStats.settings.vacationMode) {
      return;
    }

    const diffDays = getCalendarDayDifference(globalStats.lastActiveDate, todayStr);

    if (diffDays === 2 && (globalStats.settings.streakFreezes || 0) > 0 && (globalStats.streak || 0) > 0) {
      // Auto-apply one earned streak freeze to bridge a single missed calendar day
      globalStats.settings.streakFreezes = Math.max(0, (globalStats.settings.streakFreezes || 0) - 1);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      globalStats.lastActiveDate = getFormattedDate(yesterday);
      globalStats.settings.lastFreezeUsedDate = todayStr;
      globalStats.updatedAt = Date.now();
      return;
    }

    if (diffDays !== null && diffDays > 1) {
      // Streak broken
      globalStats.streak = 0;
    }
  }

  function addXP(amount, source = "general", metadata = {}) {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    globalStats.xp = (globalStats.xp || 0) + amount;
    
    // Track daily XP log
    const todayStr = getFormattedDate();
    globalStats.dailyXpLog = globalStats.dailyXpLog || {};
    const previousDailyXp = globalStats.dailyXpLog[todayStr] || 0;
    globalStats.dailyXpLog[todayStr] = previousDailyXp + amount;

    globalStats.activityLog = Array.isArray(globalStats.activityLog) ? globalStats.activityLog : [];
    globalStats.activityLog.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      source,
      xp: amount,
      date: todayStr,
      occurredAt: Date.now(),
      ...metadata
    });
    if (globalStats.activityLog.length > MAX_ACTIVITY_LOG_ENTRIES) {
      globalStats.activityLog = globalStats.activityLog.slice(-MAX_ACTIVITY_LOG_ENTRIES);
    }

    // A streak day is earned only once the documented daily XP goal is reached.
    const lastActive = globalStats.lastActiveDate;
    const today = getFormattedDate();
    const crossedDailyGoal = previousDailyXp < DAILY_STREAK_XP && globalStats.dailyXpLog[todayStr] >= DAILY_STREAK_XP;
    if (crossedDailyGoal && lastActive !== today) {
      if (lastActive) {
        const diffDays = getCalendarDayDifference(lastActive, today);

        if (diffDays === 1) {
          globalStats.streak = (globalStats.streak || 0) + 1;
        } else if (diffDays === null || diffDays > 1) {
          globalStats.streak = 1;
        }
      } else {
        globalStats.streak = 1;
      }
      globalStats.lastActiveDate = today;
      globalStats.settings = globalStats.settings || {};
      globalStats.settings.maxStreak = Math.max(globalStats.settings.maxStreak || 0, globalStats.streak || 0);
      // Earn 1 Streak Freeze every 7 consecutive days (up to MAX_STREAK_FREEZES)
      if (globalStats.streak > 0 && globalStats.streak % 7 === 0) {
        const currentFreezes = globalStats.settings.streakFreezes || 0;
        const lastMilestone = globalStats.settings.lastFreezeMilestoneDate || "";
        if (currentFreezes < MAX_STREAK_FREEZES && lastMilestone !== today) {
          globalStats.settings.streakFreezes = currentFreezes + 1;
          globalStats.settings.lastFreezeMilestoneDate = today;
        }
      }
    }
    globalStats.updatedAt = Date.now();
    saveToStorage();
    triggerBgPush("stats", null, globalStats);
    return amount;
  }

  // --- PUBLIC API ---

  const SRS = {
    init: function () {
      loadFromStorage();
      checkAndUpdateStreak();
      saveToStorage();
    },

    // Get active database name ('standard' | 'expanded' | 'custom')
    getActiveDb: function() {
      return localStorage.getItem("voc_russian_active_db") || "standard";
    },

    // Set active database name
    setActiveDb: function(dbName) {
      localStorage.setItem("voc_russian_active_db", dbName);
      return true;
    },

    // Lazy-load large built-in decks on demand to keep initial startup fast
    ensureDeckLoaded: function (dbName) {
      const target = dbName || this.getActiveDb();
      if (target !== "expanded" && target !== "example") {
        return Promise.resolve(true);
      }
      if (target === "expanded" && Array.isArray(window.expandedVocabulary) && window.expandedVocabulary.length > 0) {
        return Promise.resolve(true);
      }
      if (target === "example" && Array.isArray(window.exampleVocabulary) && window.exampleVocabulary.length > 0) {
        return Promise.resolve(true);
      }
      if (typeof document === "undefined") {
        return Promise.resolve(false);
      }
      SRS._deckLoadPromises = SRS._deckLoadPromises || {};
      if (SRS._deckLoadPromises[target]) {
        return SRS._deckLoadPromises[target];
      }
      const src = target === "expanded" ? "js/db_expanded.js" : "js/db_example.js";
      SRS._deckLoadPromises[target] = new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = src;
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = (err) => {
          console.error(`Failed to lazy-load deck script ${src}:`, err);
          delete SRS._deckLoadPromises[target];
          resolve(false);
        };
        document.head.appendChild(script);
      });
      return SRS._deckLoadPromises[target];
    },

    // Get all words (default + custom)
    getAllWords: function () {
      const activeDb = this.getActiveDb();
      if (activeDb === "expanded") {
        return window.expandedVocabulary || [];
      } else if (activeDb === "example") {
        return window.exampleVocabulary || [];
      } else if (activeDb === "standard") {
        return window.defaultVocabulary || [];
      }
      
      // It's a custom deck (either default 'custom' or a user-created 'deck_xxxx')
      return customWords.filter(w => {
        const wDeckId = w.deckId || "custom";
        return wDeckId === activeDb;
      });
    },

    // Get specific word by ID
    getWord: function (id) {
      return this.getAllWords().find(w => w.id === id);
    },

    // Get CEFR level of a word
    getWordLevel: function (word) {
      if (!word) return "A1";
      if (word.level) return word.level;
      if (word.category) {
        const match = word.category.match(/^([A-C][1-2])\b/i);
        if (match) return match[1].toUpperCase();
      }
      return "A1";
    },

    // Read-only progress lookup that never allocates/bloats cardProgress for unseen cards
    peekCardProgress: function (id) {
      if (cardProgress[id]) return cardProgress[id];
      return {
        id: id,
        box: 1,
        nextReview: 0,
        correctCount: 0,
        wrongCount: 0,
        starred: false,
        hidden: false
      };
    },

    // Get progress details for a card
    getCardProgress: function (id) {
      if (!cardProgress[id]) {
        // Initialize if not exists
        cardProgress[id] = {
          id: id,
          box: 1,
          nextReview: Date.now(), // Due immediately
          correctCount: 0,
          wrongCount: 0,
          starred: false,
          updatedAt: Date.now()
        };
      }
      if (!cardProgress[id].updatedAt) {
        cardProgress[id].updatedAt = Date.now();
      }
      return cardProgress[id];
    },

    // Get all due cards
    getDueCards: function () {
      const now = Date.now();
      const all = this.getAllWords();
      return all.filter(word => {
        const prog = this.peekCardProgress(word.id);
        return !prog.hidden && prog.nextReview <= now;
      });
    },

    // Score a card based on active study outcome
    scoreCard: function (id, isCorrect, rating = "good", context = {}) {
      const prog = this.getCardProgress(id);
      // A resumed session may replay its last checkpoint after the review was saved.
      const existing = context.reviewId && (prog.reviewEvents || []).find(event => event.reviewId === context.reviewId);
      if (existing) return { newBox: existing.box, xpGained: 0, nextReview: existing.nextReview, duplicate: true };
      
      prog.correctCount = prog.correctCount || 0;
      prog.wrongCount = prog.wrongCount || 0;
      
      globalStats.totalAttempts = (globalStats.totalAttempts || 0) + 1;

      const now = Date.now();
      let xpGained = 0;
      const isDue = !prog.nextReview || now >= prog.nextReview;

      if (isCorrect) {
        prog.correctCount++;
        globalStats.totalCorrect = (globalStats.totalCorrect || 0) + 1;
        
        // Adaptive FSRS-5 scheduling only advances stability when card is due (or brand new)
        if (isDue) {
          const next = computeFsrsNext(prog, true, rating, now);
          prog.box = next.box;
          prog.nextReview = now + Math.round(next.intervalDays * DAY_MS);
          prog.fsrs = {
            stability: next.stability,
            difficulty: next.difficulty,
            reps: next.reps,
            lapses: next.lapses,
            lastReview: now
          };
          prog.leech = next.leech;
        }
        xpGained = isDue ? 15 : 0; // Optional practice should not be an unlimited XP source.
      } else {
        prog.wrongCount++;
        const next = computeFsrsNext(prog, false, rating, now);
        prog.box = 1;
        prog.nextReview = now + Math.round(next.intervalDays * DAY_MS);
        prog.fsrs = {
          stability: next.stability,
          difficulty: next.difficulty,
          reps: next.reps,
          lapses: next.lapses,
          lastReview: now
        };
        prog.leech = next.leech;
        xpGained = isDue ? 5 : 0; // Non-due practice does not award repeatable XP.
      }

      // Update progress memory
      prog.updatedAt = now;
      prog.reviewEvents = Array.isArray(prog.reviewEvents) ? prog.reviewEvents : [];
      prog.reviewEvents.push({
        id: `${prog.updatedAt}_${Math.random().toString(36).slice(2, 8)}`,
        correct: !!isCorrect,
        due: isDue,
        rating,
        reviewId: context.reviewId || null,
        mode: context.mode || null,
        xpGained,
        at: prog.updatedAt,
        box: prog.box,
        nextReview: prog.nextReview
      });
      if (prog.reviewEvents.length > 100) prog.reviewEvents = prog.reviewEvents.slice(-100);
      cardProgress[id] = prog;
      
      // Save stats
      if (xpGained > 0) {
        addXP(xpGained, "vocab_review", { wordId: id, correct: isCorrect, due: isDue });
      }
      saveToStorage();
      
      triggerBgPush("progress", id, prog);
      
      return {
        newBox: prog.box,
        xpGained: xpGained,
        nextReview: prog.nextReview
      };
    },

    // Add a custom word
    addCustomWord: function (wordData) {
      const activeDb = this.getActiveDb();
      const isBuiltIn = (activeDb === "standard" || activeDb === "expanded" || activeDb === "example");
      const targetDeckId = isBuiltIn ? "custom" : activeDb;

      const id = "custom_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
      const newWord = {
        id: id,
        word: wordData.word.trim(),
        accented: wordData.accented ? wordData.accented.trim() : wordData.word.trim(),
        translation: wordData.translation.trim(),
        transliteration: wordData.transliteration ? wordData.transliteration.trim() : "",
        pos: wordData.pos || "noun",
        category: wordData.category || "Custom",
        level: wordData.level || "A1",
        exampleRu: wordData.exampleRu ? wordData.exampleRu.trim() : "",
        exampleEn: wordData.exampleEn ? wordData.exampleEn.trim() : "",
        deckId: targetDeckId,
        updatedAt: Date.now()
      };

      customWords.push(newWord);

      // If activeDb was built-in, switch active DB to targetDeckId
      if (isBuiltIn) {
        this.setActiveDb(targetDeckId);
      }

      // Initialize progress
      const prog = this.getCardProgress(id);
      prog.updatedAt = Date.now();
      saveToStorage();
      
      triggerBgPush("word", id, newWord);
      triggerBgPush("progress", id, prog);
      return newWord;
    },

    // Edit an existing word (supports both default override details and custom edits)
    editWord: function (id, updatedFields) {
      // Find in custom words
      const customIdx = customWords.findIndex(w => w.id === id);
      if (customIdx !== -1) {
        customWords[customIdx] = { ...customWords[customIdx], ...updatedFields, updatedAt: Date.now() };
        saveToStorage();
        triggerBgPush("word", id, customWords[customIdx]);
        return true;
      }
      
      let overrides = JSON.parse(localStorage.getItem("voc_russian_overrides")) || {};
      const defaultWord = this.getAllWords().find(w => w.id === id) || {};
      overrides[id] = { 
        id: id,
        word: defaultWord.word || "",
        accented: defaultWord.accented || "",
        translation: defaultWord.translation || "",
        transliteration: defaultWord.transliteration || "",
        pos: defaultWord.pos || "",
        category: defaultWord.category || "",
        exampleRu: defaultWord.exampleRu || defaultWord.example_ru || "",
        exampleEn: defaultWord.exampleEn || defaultWord.example_en || "",
        ...overrides[id], 
        ...updatedFields, 
        updatedAt: Date.now() 
      };
      localStorage.setItem("voc_russian_overrides", JSON.stringify(overrides));
      invalidateOverridesCache();
      triggerBgPush("word", id, overrides[id]);
      return true;
    },

    // Delete a word
    deleteWord: function (id) {
      // Only custom words can be hard-deleted from database
      const idx = customWords.findIndex(w => w.id === id);
      if (idx !== -1) {
        customWords.splice(idx, 1);
        delete cardProgress[id];
        
        let deletedIds = JSON.parse(localStorage.getItem("voc_russian_deleted_custom_ids")) || [];
        if (!deletedIds.includes(id)) {
          deletedIds.push(id);
          localStorage.setItem("voc_russian_deleted_custom_ids", JSON.stringify(deletedIds));
        }
        
        saveToStorage();
        triggerBgPush("word_delete", id, null);
        return true;
      }
      
      // For default words, we can't delete from standard database, but we can set a "hidden" flag in progress to exclude them.
      const prog = this.getCardProgress(id);
      prog.hidden = true;
      prog.updatedAt = Date.now();
      saveToStorage();
      triggerBgPush("progress", id, prog);
      return true;
    },

    // Unhide a deleted default word
    restoreWord: function(id) {
      const prog = this.getCardProgress(id);
      prog.hidden = false;
      prog.updatedAt = Date.now();
      saveToStorage();
      triggerBgPush("progress", id, prog);
    },

    // Toggle Favorite status
    toggleStar: function (id) {
      const prog = this.getCardProgress(id);
      prog.starred = !prog.starred;
      prog.updatedAt = Date.now();
      saveToStorage();
      triggerBgPush("progress", id, prog);
      return prog.starred;
    },

    // Set Leitner Box manually
    setCardBox: function (id, newBox) {
      const prog = this.getCardProgress(id);
      const normalizedBox = Math.max(1, Math.min(5, Math.round(Number(newBox) || 1)));
      prog.box = normalizedBox;
      const interval = INTERVALS[normalizedBox];
      prog.nextReview = Date.now() + interval;
      prog.updatedAt = Date.now();
      cardProgress[id] = prog;
      saveToStorage();
      triggerBgPush("progress", id, prog);
      return prog;
    },

    promoteCardToBox: function (id, targetBox) {
      const prog = this.getCardProgress(id);
      const normalizedTarget = Math.max(1, Math.min(5, Number(targetBox) || 1));
      if ((prog.box || 1) >= normalizedTarget) return prog;
      prog.box = normalizedTarget;
      prog.nextReview = Date.now() + INTERVALS[normalizedTarget];
      prog.updatedAt = Date.now();
      cardProgress[id] = prog;
      saveToStorage();
      triggerBgPush("progress", id, prog);
      return prog;
    },

    promoteCardsToBoxes: function (promotions) {
      if (!Array.isArray(promotions) || promotions.length === 0) return 0;
      const now = Date.now();
      let changed = 0;
      promotions.forEach(({ id, targetBox }) => {
        if (!id) return;
        const prog = this.getCardProgress(id);
        const normalizedTarget = Math.max(1, Math.min(5, Number(targetBox) || 1));
        if ((prog.box || 1) >= normalizedTarget) return;
        prog.box = normalizedTarget;
        prog.nextReview = now + INTERVALS[normalizedTarget];
        prog.updatedAt = now;
        cardProgress[id] = prog;
        changed++;
      });
      if (changed > 0) {
        saveToStorage();
        // One merged sync covers the batch without thousands of localStorage writes.
        triggerBgPush("stats", null, globalStats);
      }
      return changed;
    },

    // Preview FSRS intervals for UI buttons (Hard / Good / Easy)
    previewIntervals: function (id, now = Date.now()) {
      const prog = this.getCardProgress(id);
      const hard = computeFsrsNext(prog, false, "hard", now);
      const good = computeFsrsNext(prog, true, "good", now);
      const easy = computeFsrsNext(prog, true, "easy", now);
      return {
        hard: { days: hard.intervalDays, label: formatIntervalDays(hard.intervalDays), box: hard.box },
        good: { days: good.intervalDays, label: formatIntervalDays(good.intervalDays), box: good.box },
        easy: { days: easy.intervalDays, label: formatIntervalDays(easy.intervalDays), box: easy.box }
      };
    },

    // 7-day upcoming review workload forecast
    getReviewForecast: function (days = 7, now = Date.now()) {
      const allWords = this.getAllWords().filter(w => !this.peekCardProgress(w.id).hidden);
      const startOfToday = new Date(now);
      startOfToday.setHours(0, 0, 0, 0);
      const buckets = [];
      for (let i = 0; i < days; i++) {
        const d = new Date(startOfToday.getTime() + i * DAY_MS);
        buckets.push({
          date: getFormattedDate(d),
          label: i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }),
          count: 0
        });
      }
      allWords.forEach(w => {
        const prog = this.peekCardProgress(w.id);
        const seen = (prog.correctCount || 0) + (prog.wrongCount || 0) > 0;
        if (!seen) return; // Forecast tracks scheduled reviews, not unseen backlog
        const dueAt = prog.nextReview || now;
        if (dueAt <= startOfToday.getTime() + DAY_MS) {
          buckets[0].count++;
        } else {
          const offset = Math.floor((dueAt - startOfToday.getTime()) / DAY_MS);
          if (offset >= 1 && offset < days) buckets[offset].count++;
        }
      });
      return buckets;
    },

    // Cards repeatedly lapsed ("leeches") or recently missed
    getTrickyCards: function () {
      const allWords = this.getAllWords().filter(w => !this.peekCardProgress(w.id).hidden);
      return allWords.filter(w => {
        const p = this.peekCardProgress(w.id);
        const events = Array.isArray(p.reviewEvents) ? p.reviewEvents : [];
        const lastWrong = events.length > 0 && events[events.length - 1].correct === false;
        const lapses = p.fsrs?.lapses ?? p.wrongCount ?? 0;
        return Boolean(p.leech || lastWrong || lapses >= LEECH_LAPSE_THRESHOLD || (p.wrongCount > 0 && p.wrongCount >= p.correctCount));
      });
    },

    getLeeches: function (threshold = LEECH_LAPSE_THRESHOLD) {
      const allWords = this.getAllWords().filter(w => !this.peekCardProgress(w.id).hidden);
      return allWords.filter(w => {
        const p = this.peekCardProgress(w.id);
        const lapses = p.fsrs?.lapses ?? p.wrongCount ?? 0;
        return Boolean(p.leech || lapses >= threshold);
      });
    },

    // Streak Freeze & Vacation Mode helpers
    getStreakProtectionStatus: function () {
      const settings = globalStats.settings || {};
      return {
        freezes: settings.streakFreezes || 0,
        maxFreezes: MAX_STREAK_FREEZES,
        vacationMode: Boolean(settings.vacationMode),
        vacationStartedAt: settings.vacationStartedAt || null,
        lastFreezeUsedDate: settings.lastFreezeUsedDate || null
      };
    },

    setVacationMode: function (enabled) {
      globalStats.settings = globalStats.settings || {};
      const nextEnabled = Boolean(enabled);
      const wasEnabled = Boolean(globalStats.settings.vacationMode);
      if (nextEnabled === wasEnabled) return this.getStreakProtectionStatus();

      const now = Date.now();
      if (nextEnabled) {
        globalStats.settings.vacationMode = true;
        globalStats.settings.vacationStartedAt = now;
      } else {
        const startedAt = Number(globalStats.settings.vacationStartedAt) || now;
        const pausedMs = Math.max(0, now - startedAt);
        if (pausedMs > 0) {
          // Shift scheduled reviews forward so returning from vacation does not create an avalanche
          Object.values(cardProgress).forEach(prog => {
            if (prog && Number.isFinite(prog.nextReview) && ((prog.correctCount || 0) + (prog.wrongCount || 0) > 0)) {
              prog.nextReview += pausedMs;
              prog.updatedAt = now;
            }
          });
        }
        globalStats.settings.vacationMode = false;
        delete globalStats.settings.vacationStartedAt;
        // Keep lastActiveDate fresh if they had an active streak before vacation
        if ((globalStats.streak || 0) > 0) {
          const yesterday = new Date(now - DAY_MS);
          globalStats.lastActiveDate = getFormattedDate(yesterday);
        }
      }
      globalStats.updatedAt = now;
      saveToStorage();
      triggerBgPush("stats", null, globalStats);
      return this.getStreakProtectionStatus();
    },

    // Get stats summary
    getStatsSummary: function () {
      const allWords = this.getAllWords().filter(w => !this.peekCardProgress(w.id).hidden);
      const boxCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      let starredCount = 0;
      let leechCount = 0;

      allWords.forEach(w => {
        const prog = this.peekCardProgress(w.id);
        boxCounts[prog.box] = (boxCounts[prog.box] || 0) + 1;
        if (prog.starred) starredCount++;
        if (prog.leech || ((prog.fsrs?.lapses ?? prog.wrongCount ?? 0) >= LEECH_LAPSE_THRESHOLD)) leechCount++;
      });

      const rawDueCount = this.getDueCards().length;
      const dueCap = this.getSetting("dueCap", 20);
      const dueCount = Math.min(rawDueCount, dueCap);
      const protection = this.getStreakProtectionStatus();

      return {
        xp: globalStats.xp || 0,
        streak: globalStats.streak || 0,
        streakFreezes: protection.freezes,
        vacationMode: protection.vacationMode,
        leechCount: leechCount,
        totalAttempts: globalStats.totalAttempts || 0,
        totalCorrect: globalStats.totalCorrect || 0,
        correctPercentage: globalStats.totalAttempts > 0 
          ? Math.round((globalStats.totalCorrect / globalStats.totalAttempts) * 100) 
          : 0,
        dueCount: dueCount,
        starredCount: starredCount,
        boxCounts: boxCounts,
        totalWords: allWords.length,
        dailyXpLog: globalStats.dailyXpLog || {}
      };
    },

    // Get progress details for charts
    getLast7DaysXp: function() {
      const result = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = getFormattedDate(d);
        const xp = (globalStats.dailyXpLog && globalStats.dailyXpLog[dateStr]) || 0;
        
        // Formatted label like "Jun 11"
        const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        result.push({ date: dateStr, label: label, xp: xp });
      }
      return result;
    },

    // Reset all progress data
    resetAllData: function () {
      localStorage.removeItem(STORAGE_KEYS.PROGRESS);
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_WORDS);
      localStorage.removeItem(STORAGE_KEYS.GLOBAL_STATS);
      localStorage.removeItem("voc_russian_overrides");
      invalidateOverridesCache();
      localStorage.removeItem("voc_russian_deleted_custom_ids");
      localStorage.removeItem("voc_russian_grammar_progress");
      localStorage.removeItem("voc_grammar_progress");
      localStorage.removeItem("voc_placement_test_taken");
      localStorage.removeItem("voc_placement_reward_claimed");
      localStorage.removeItem("voc_progress_backup_before_placement");
      localStorage.removeItem("voc_alphabet_game_completed");
      localStorage.removeItem("voc_russian_session_v1");
      localStorage.removeItem("voc_russian_challenge_session_v1");
      
      cardProgress = {};
      customWords = [];
      globalStats = { xp: 0, streak: 0, lastActiveDate: null, totalCorrect: 0, totalAttempts: 0, dailyXpLog: {}, settings: {}, updatedAt: Date.now() };
      
      saveToStorage();
      triggerBgPush("reset", null, null);
    },

    // Export payload
    exportJSON: function () {
      const data = {
        progress: cardProgress,
        customWords: customWords,
        stats: globalStats,
        overrides: JSON.parse(localStorage.getItem("voc_russian_overrides")) || {},
        grammarProgress: window.GrammarManager ? window.GrammarManager.getGrammarProgressMap() : {},
        placementTestTaken: localStorage.getItem("voc_placement_test_taken") === "true",
        placementRewardClaimed: localStorage.getItem("voc_placement_reward_claimed") === "true",
        alphabetCompleted: localStorage.getItem("voc_alphabet_game_completed") === "true"
      };
      return JSON.stringify(data, null, 2);
    },

    // Import payload. Validate the entire backup before changing any live state.
    importJSON: function (jsonStr) {
      try {
        if (typeof jsonStr !== "string" || jsonStr.length > 10 * 1024 * 1024) {
          throw new Error("Backup is empty or too large.");
        }
        const data = JSON.parse(jsonStr);
        const isRecord = value => value && typeof value === "object" && !Array.isArray(value);
        if (!isRecord(data) || !isRecord(data.progress) || !Array.isArray(data.customWords) || !isRecord(data.stats)) {
          throw new Error("Backup is missing required progress, word, or statistics data.");
        }
        Object.entries(data.progress).forEach(([id, progress]) => {
          if (!id || !isRecord(progress)) throw new Error("Invalid card progress entry.");
          const box = Number(progress.box || 1);
          if (!Number.isInteger(box) || box < 1 || box > 5) throw new Error("Invalid Leitner box value.");
          ["correctCount", "wrongCount"].forEach(key => {
            if (progress[key] !== undefined && (!Number.isFinite(progress[key]) || progress[key] < 0)) throw new Error("Invalid review count.");
          });
          if (progress.reviewEvents !== undefined && !Array.isArray(progress.reviewEvents)) throw new Error("Invalid review history.");
        });
        data.customWords.forEach(word => {
          if (!isRecord(word) || typeof word.id !== "string" || typeof word.word !== "string" || typeof word.translation !== "string") {
            throw new Error("Invalid custom word entry.");
          }
        });
        ["xp", "streak", "totalCorrect", "totalAttempts"].forEach(key => {
          if (data.stats[key] !== undefined && (!Number.isFinite(data.stats[key]) || data.stats[key] < 0)) throw new Error("Invalid statistics value.");
        });
        if (data.stats.dailyXpLog !== undefined && !isRecord(data.stats.dailyXpLog)) throw new Error("Invalid daily XP history.");
        if (data.stats.activityLog !== undefined && !Array.isArray(data.stats.activityLog)) throw new Error("Invalid activity history.");
        if (data.overrides !== undefined && !isRecord(data.overrides)) throw new Error("Invalid word overrides.");
        if (data.grammarProgress !== undefined && !isRecord(data.grammarProgress)) throw new Error("Invalid grammar progress.");

        cardProgress = data.progress;
        customWords = data.customWords;
        globalStats = data.stats;
        globalStats.settings = isRecord(globalStats.settings) ? globalStats.settings : {};
        localStorage.setItem("voc_russian_overrides", JSON.stringify(data.overrides || {}));
        invalidateOverridesCache();
        localStorage.setItem("voc_russian_grammar_progress", JSON.stringify(data.grammarProgress || {}));
        if (window.GrammarManager) window.GrammarManager.loadFromStorage();

        if (data.placementTestTaken === true) localStorage.setItem("voc_placement_test_taken", "true");
        else localStorage.removeItem("voc_placement_test_taken");
        if (data.placementRewardClaimed === true) localStorage.setItem("voc_placement_reward_claimed", "true");
        else localStorage.removeItem("voc_placement_reward_claimed");
        if (data.alphabetCompleted === true) localStorage.setItem("voc_alphabet_game_completed", "true");
        else localStorage.removeItem("voc_alphabet_game_completed");

        saveToStorage();
        return true;
      } catch (e) {
        console.error("Invalid backup import", e);
        return false;
      }
    },

    getSetting: function (key, defaultValue) {
      if (!globalStats.settings) {
        globalStats.settings = {};
      }
      if (globalStats.settings[key] === undefined) {
        return defaultValue;
      }
      return globalStats.settings[key];
    },

    setSetting: function (key, value) {
      if (!globalStats.settings) {
        globalStats.settings = {};
      }
      globalStats.settings[key] = value;
      globalStats.updatedAt = Date.now();
      saveToStorage();
      triggerBgPush("stats", null, globalStats);
    },

    getCustomDecks: function() {
      if (!globalStats.settings) globalStats.settings = {};
      return globalStats.settings.customDecks || [];
    },

    createCustomDeck: function(name) {
      if (!globalStats.settings) globalStats.settings = {};
      if (!globalStats.settings.customDecks) globalStats.settings.customDecks = [];
      
      const id = "deck_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
      const newDeck = {
        id: id,
        name: name.trim(),
        createdAt: Date.now()
      };
      
      globalStats.settings.customDecks.push(newDeck);
      globalStats.updatedAt = Date.now();
      saveToStorage();
      triggerBgPush("stats", null, globalStats);
      return newDeck;
    },

    deleteCustomDeck: function(id) {
      if (!globalStats.settings || !globalStats.settings.customDecks) return false;
      const decks = globalStats.settings.customDecks;
      const idx = decks.findIndex(d => d.id === id);
      if (idx !== -1) {
        decks.splice(idx, 1);
        globalStats.updatedAt = Date.now();
        
        // Delete all words belonging to this deck
        const wordsToDelete = customWords.filter(w => (w.deckId || "custom") === id);
        wordsToDelete.forEach(w => {
          this.deleteWord(w.id);
        });

        if (this.getActiveDb() === id) {
          this.setActiveDb("custom");
        }
        
        saveToStorage();
        triggerBgPush("stats", null, globalStats);
        return true;
      }
      return false;
    },

    importCustomDeck: function(name, words) {
      if (!globalStats.settings) globalStats.settings = {};
      if (!globalStats.settings.customDecks) globalStats.settings.customDecks = [];
      
      const newDeckId = "deck_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
      const newDeck = {
        id: newDeckId,
        name: name.trim(),
        createdAt: Date.now()
      };
      
      globalStats.settings.customDecks.push(newDeck);
      globalStats.updatedAt = Date.now();
      
      // Add all words
      words.forEach(w => {
        const wordId = "custom_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
        const newWord = {
          id: wordId,
          word: w.word.trim(),
          accented: w.accented ? w.accented.trim() : w.word.trim(),
          translation: w.translation.trim(),
          transliteration: w.transliteration ? w.transliteration.trim() : "",
          pos: w.pos || "noun",
          category: w.category || "Custom",
          level: w.level || "A1",
          exampleRu: w.exampleRu ? w.exampleRu.trim() : "",
          exampleEn: w.exampleEn ? w.exampleEn.trim() : "",
          deckId: newDeckId,
          updatedAt: Date.now()
        };
        customWords.push(newWord);
        
        // Initialize progress for the imported card
        const prog = this.getCardProgress(wordId);
        prog.updatedAt = Date.now();
        triggerBgPush("word", wordId, newWord);
        triggerBgPush("progress", wordId, prog);
      });

      saveToStorage();
      triggerBgPush("stats", null, globalStats);
      return newDeckId;
    },

    saveToStorage: function(id = null, prog = null) {
      saveToStorage();
      if (id && prog) {
        triggerBgPush("progress", id, prog);
      }
    },
    addXP: function(amount, source = "general", metadata = {}) {
      return addXP(amount, source, metadata);
    },
    addActivityXP: function(amount, source, metadata = {}) {
      return addXP(amount, source, metadata);
    },
    getDailyStreakGoal: function() {
      return DAILY_STREAK_XP;
    }
  };

  // Merge overrides on load
  const origGetAllWords = SRS.getAllWords;
  SRS.getAllWords = function() {
    const words = origGetAllWords.call(this);
    const overrides = getOverridesCached();
    if (!overrides || Object.keys(overrides).length === 0) return words;
    return words.map(w => (overrides[w.id] ? { ...w, ...overrides[w.id] } : w));
  };

  // Add getter/setter API for SupabaseSync
  SRS.getCardProgressMap = function() {
    return cardProgress;
  };
  SRS.getCustomWordsList = function() {
    return customWords;
  };
  SRS.getGlobalStats = function() {
    return globalStats;
  };
  SRS.getOverridesMap = function() {
    return JSON.parse(localStorage.getItem("voc_russian_overrides")) || {};
  };
  SRS.setAllData = function(progress, customWordsList, stats, overrides) {
    if (progress) cardProgress = progress;
    if (customWordsList) customWords = customWordsList;
    if (stats) {
      globalStats = stats;
      if (!globalStats.settings) {
        globalStats.settings = {};
      }
    }
    if (overrides) {
      localStorage.setItem("voc_russian_overrides", JSON.stringify(overrides));
      invalidateOverridesCache();
    }
    saveToStorage();
  };

  window.SRS = SRS;
})();
