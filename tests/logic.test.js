const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const GrammarCatalog = require("../js/grammar_topics.js");
const Journey = require("../js/learning_journey.js");

test("daily missions balance due, tricky and new words without hidden cards or duplicates", () => {
  const now = Date.now();
  const words = Array.from({ length: 15 }, (_, i) => ({ id: `m${i}` }));
  const progress = {};
  for (let i = 0; i < 6; i++) progress[`m${i}`] = { correctCount: 1, nextReview: now - 1000, reviewEvents: [{ at: now - 2000, correct: true }] };
  for (let i = 6; i < 9; i++) progress[`m${i}`] = { wrongCount: 1, nextReview: now + Journey.DAY, reviewEvents: [{ at: now - i, correct: false }] };
  progress.m14 = { hidden: true };
  const plan = Journey.mission(words, progress, now);
  assert.deepEqual(plan.counts, { review: 4, tricky: 2, fresh: 2 });
  assert.equal(new Set(plan.items.map(i => i.id)).size, 8);
  assert.ok(!plan.items.some(i => i.id === "m14"));
  assert.equal(Journey.mission([], {}, now).items.length, 0);
  assert.equal(Journey.mission([{ id: "hidden" }], { hidden: { hidden: true } }, now).items.length, 0);
});

test("weekly learning evidence requires later recall and excludes future and stale events", () => {
  const now = new Date(2026, 8, 8, 12).getTime();
  const day = Journey.DAY;
  const summary = Journey.weekly({
    recalled: { reviewEvents: [{ at: now - 4 * day, correct: true }, { at: now - day, correct: true, mode: "flashcard" }] },
    recovered: { reviewEvents: [{ at: now - day, correct: false }, { at: now - 1000, correct: true, mode: "writing" }] },
    revealed: { reviewEvents: [{ at: now - 100, correct: false }] },
    stale: { reviewEvents: [{ at: now - 10 * day, correct: true }] },
    future: { reviewEvents: [{ at: now + day, correct: true }] }
  }, { dailyXpLog: { "2026-09-08": 20, "2026-09-01": 50 } }, now);
  assert.equal(summary.remembered, 1);
  assert.equal(summary.recovered, 1);
  assert.equal(summary.practiced, 3);
  assert.equal(summary.activeDays, 1);
  assert.deepEqual(summary.skills, ["flashcard", "writing"]);
});

test("replaying a session review cannot duplicate XP or review evidence", () => {
  const { SRS } = loadSRS();
  const first = SRS.scoreCard("w1", true, "good", { reviewId: "session:0", mode: "flashcard" });
  const second = SRS.scoreCard("w1", false, "hard", { reviewId: "session:0", mode: "flashcard" });
  assert.equal(first.xpGained, 15);
  assert.equal(second.xpGained, 0);
  assert.equal(SRS.getStatsSummary().totalAttempts, 1);
  assert.equal(SRS.getCardProgress("w1").reviewEvents.length, 1);
  assert.equal(SRS.getCardProgress("w1").reviewEvents[0].correct, true);
});

test("weekly skills include repeated challenges even when no additional XP is earned", () => {
  const now = Date.now();
  const summary = Journey.weekly({}, { settings: { journeyChallenges: { cafe: { completedAt: now - 1000 } } } }, now);
  assert.deepEqual(summary.skills, ["challenge"]);
  assert.equal(summary.activeDays, 0);
  assert.equal(summary.practiced, 0);
});

test("invalid saved sessions are ignored and Russian challenge answers tolerate punctuation", () => {
  for (const raw of ["bad-json", "null", JSON.stringify({ version: 1, ids: [] })]) {
    assert.equal(Journey.readSession(makeStorage({ [Journey.SESSION_KEY]: raw })), null);
  }
  assert.equal(Journey.normalizeAnswer("  МОЖНО кофе, пожалуйста? "), "можно кофе пожалуйста");
  assert.equal(Journey.normalizeAnswer("Где вокза́л?"), "где вокзал");
  const context = { window: {} }; vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/challenges.js", "utf8"), context);
  assert.equal(context.window.RussianChallenges.length, 3);
  for (const challenge of context.window.RussianChallenges) {
    assert.ok(challenge.phrases.length >= 3);
    assert.ok(challenge.questions.some(q => !q.choices));
    for (const q of challenge.questions) if (q.choices) assert.equal(q.choices.filter(a => a === q.answer).length, 1);
  }
});

function makeStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    clear: () => values.clear()
  };
}

function loadSRS() {
  const localStorage = makeStorage();
  const context = {
    window: { defaultVocabulary: [{ id: "w1", word: "test", translation: "test", level: "A1" }], expandedVocabulary: [] },
    localStorage, console: { ...console, error() {} }, Intl, Date, Math, JSON, setTimeout, clearTimeout
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/srs.js", "utf8"), context);
  context.window.SRS.init();
  return { SRS: context.window.SRS, localStorage };
}

function loadGrammar() {
  const localStorage = makeStorage();
  const document = {
    readyState: "loading",
    addEventListener() {},
    getElementById() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement() { return { innerHTML: "", content: { querySelectorAll: () => [] } }; }
  };
  const context = {
    window: { SRS: { addActivityXP() {} } }, localStorage, document,
    console, Date, Math, JSON, setTimeout, clearTimeout, alert() {}
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/grammar.js", "utf8"), context);
  context.window.GrammarManager.loadFromStorage();
  return context.window.GrammarManager;
}

function loadNetwork(fetchImpl = () => new Promise(() => {})) {
  const context = {
    window: { fetch: fetchImpl },
    console,
    Promise,
    Error,
    Number,
    AbortController,
    setTimeout,
    clearTimeout
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/network.js", "utf8"), context);
  return context.window.PrivyetikNetwork;
}

test("network deadlines reject stalled operations instead of loading forever", async () => {
  const Network = loadNetwork();
  await assert.rejects(
    Network.withTimeout(new Promise(() => {}), 5, "Timed out in test"),
    error => error.name === "TimeoutError" && error.code === "REQUEST_TIMEOUT" && error.message === "Timed out in test"
  );
});

test("timed fetches abort the underlying request", async () => {
  let aborted = false;
  const Network = loadNetwork((input, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener("abort", () => {
      aborted = true;
      const error = new Error("aborted");
      error.name = "AbortError";
      reject(error);
    }, { once: true });
  }));

  await assert.rejects(
    Network.fetch("https://example.invalid", {}, 5),
    error => error.name === "TimeoutError" && error.code === "REQUEST_TIMEOUT"
  );
  assert.equal(aborted, true);
});

test("grammar catalog defines one unique 24-topic path across five groups", () => {
  assert.equal(GrammarCatalog.topics.length, 24);
  assert.equal(GrammarCatalog.groups.length, 5);
  assert.equal(new Set(GrammarCatalog.topics.map(topic => topic.id)).size, 24);
  assert.deepEqual(
    GrammarCatalog.groups.map(group => GrammarCatalog.getTopicsForGroup(group.id).length),
    [4, 5, 7, 6, 2]
  );
  assert.equal(GrammarCatalog.getTopic("verb_aspects").hasTrainingHub, true);
});

test("streak starts at the documented 20 XP goal and only increments once per day", () => {
  const { SRS } = loadSRS();
  SRS.addActivityXP(10, "test");
  assert.equal(SRS.getStatsSummary().streak, 0);
  SRS.addActivityXP(10, "test");
  assert.equal(SRS.getStatsSummary().streak, 1);
  SRS.addActivityXP(50, "test");
  assert.equal(SRS.getStatsSummary().streak, 1);
  assert.equal(SRS.getGlobalStats().settings.maxStreak, 1);
});

test("SRS ratings use distinct intervals and non-due reviews cannot farm XP", () => {
  const goodContext = loadSRS();
  const good = goodContext.SRS.scoreCard("w1", true, "good");
  assert.equal(good.newBox, 2);
  assert.equal(good.xpGained, 15);
  assert.ok(good.nextReview - Date.now() > 1.9 * 86400000);
  const repeated = goodContext.SRS.scoreCard("w1", true, "good");
  assert.equal(repeated.newBox, 2);
  assert.equal(repeated.xpGained, 0);

  const easyContext = loadSRS();
  const easy = easyContext.SRS.scoreCard("w1", true, "easy");
  assert.equal(easy.newBox, 3);
  assert.ok(easy.nextReview - Date.now() > 3.9 * 86400000);

  const hardContext = loadSRS();
  hardContext.SRS.setCardBox("w1", 4);
  hardContext.SRS.getCardProgress("w1").nextReview = Date.now() - 1;
  const hard = hardContext.SRS.scoreCard("w1", false, "hard");
  assert.equal(hard.newBox, 1);
  assert.equal(hard.xpGained, 5);
});

test("backup import is validated before state is changed", () => {
  const { SRS } = loadSRS();
  SRS.addActivityXP(20, "test");
  const before = SRS.exportJSON();
  assert.equal(SRS.importJSON('{"progress":[]}'), false);
  assert.equal(SRS.getStatsSummary().xp, 20);
  assert.equal(SRS.importJSON(before), true);
  assert.equal(SRS.getStatsSummary().xp, 20);
});

test("grammar mastery is evidence-based and lesson completion is not treated as proficiency", () => {
  const grammar = loadGrammar();
  assert.equal(grammar.recordLessonCompleted("nominative_case"), true);
  assert.equal(grammar.recordLessonCompleted("nominative_case"), false);
  assert.equal(grammar.getTopicMastery("nominative_case", "A1"), 0);

  assert.equal(grammar.recordQuizCompleted("nominative_case", "A1", 5, 5), true);
  assert.equal(grammar.getTopicMastery("nominative_case", "A1"), 75);
  assert.equal(grammar.getTopicMastery("nominative_case"), 26);

  grammar.recordQuizCompleted("nominative_case", "A1", 0, 3);
  const progress = grammar.getGrammarProgressMap().nominative_case_A1;
  assert.equal(progress.totalCorrect, 5);
  assert.equal(progress.totalQuestions, 8);
  assert.equal(progress.avgScore, 63);
  assert.equal(grammar.getTopicMastery("nominative_case", "A1"), 40);
  assert.equal(grammar.getGrammarLevel(), "Pre-A1");
  assert.equal(grammar.recordQuizCompleted("nominative_case", "A1", 6, 5), false);
});

test("grammar CEFR requires breadth and discounts stale evidence", () => {
  const grammar = loadGrammar();
  const topics = [
    "nominative_case", "accusative_case", "genitive_case", "dative_case",
    "instrumental_case", "prepositional_case", "verb_aspects"
  ];
  topics.slice(0, 6).forEach(topic => grammar.recordQuizCompleted(topic, "A1", 9, 10));
  assert.equal(grammar.getGrammarLevel(), "Pre-A1");
  assert.ok(grammar.getGrammarProficiency().readiness.A1.progress < 100);

  grammar.recordQuizCompleted(topics[6], "A1", 9, 10);
  assert.equal(grammar.getGrammarLevel(), "A1");
  assert.equal(grammar.getGrammarProficiency().targetLevel, "A2");

  const now = Date.now();
  grammar.setGrammarProgressMap({
    nominative_case_A1: {
      topicId: "nominative_case_A1",
      attempts: [{ id: "old", correct: 40, total: 40, at: now - (360 * 86400000) }]
    }
  });
  const staleMastery = grammar.getTopicMastery("nominative_case", "A1");
  grammar.setGrammarProgressMap({
    nominative_case_A1: {
      topicId: "nominative_case_A1",
      attempts: [{ id: "recent", correct: 40, total: 40, at: now }]
    }
  });
  assert.ok(grammar.getTopicMastery("nominative_case", "A1") > staleMastery);
});

test("placement creates an estimate without inventing topic mastery", () => {
  const grammar = loadGrammar();
  assert.equal(grammar.recordPlacementAssessment("B1", [
    { level: "A1", correct: 5, total: 5 },
    { level: "A2", correct: 4, total: 5 },
    { level: "B1", correct: 3, total: 5 }
  ]), true);
  const proficiency = grammar.getGrammarProficiency();
  assert.equal(proficiency.level, "B1");
  assert.equal(proficiency.basis, "placement");
  assert.equal(grammar.getTopicMastery("nominative_case"), 0);
  assert.equal(grammar.getGrammarProgressMap().nominative_case, undefined);

  const beginner = loadGrammar();
  assert.equal(beginner.recordPlacementAssessment("Pre-A1", [
    { level: "A1", correct: 2, total: 5 }
  ]), true);
  assert.equal(beginner.getGrammarProficiency().level, "Pre-A1");
  assert.equal(beginner.getGrammarProficiency().basis, "placement");
});

test("placement question source and generated JSON stay valid and in sync", () => {
  const source = fs.readFileSync("js/placement.js", "utf8");
  const start = source.indexOf("const PLACEMENT_QUESTIONS = ");
  const end = source.indexOf("];", start);
  const questions = vm.runInNewContext(source.slice(start + "const PLACEMENT_QUESTIONS = ".length, end + 1));
  const snapshot = JSON.parse(fs.readFileSync("placement_questions.json", "utf8"));
  assert.equal(JSON.stringify(questions), JSON.stringify(snapshot));
  for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
    assert.ok(questions.filter(question => question.level === level).length >= 5);
  }
  questions.forEach(question => assert.ok(question.choices.includes(question.answer), "Question " + question.id + " is missing its answer choice"));
});

test("expanded vocabulary does not contain indistinguishable duplicate cards", () => {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/db_expanded.js", "utf8"), context);
  const keys = context.window.expandedVocabulary.map(word => word.word.normalize("NFC").toLowerCase() + "|" + word.translation.toLowerCase());
  assert.equal(new Set(keys).size, keys.length);
});

test("AI quiz validation rejects malformed and ambiguous questions", () => {
  const grammar = loadGrammar();
  const validQuestion = {
    topicId: "pronouns_declension",
    sentencePattern: "Это [blank] (твой) имя?",
    answer: "твоё",
    choices: ["твоё", "твоя", "твои", "твоей"],
    translation: "Is this your name?",
    transliteration: "Eto tvoyo imya?",
    explanation: "Имя is neuter, so твоё is required."
  };
  const malformedNameQuestion = {
    ...validQuestion,
    sentencePattern: "Как [blank] (имя) тебя зовут?",
    translation: "What is your name?"
  };
  const duplicateChoices = {
    ...validQuestion,
    choices: ["твоё", "твоя", "твои", "твоё"]
  };

  assert.equal(grammar.isValidQuizQuestion(validQuestion, ["pronouns_declension"]), true);
  assert.equal(grammar.isValidQuizQuestion(malformedNameQuestion, ["pronouns_declension"]), false);
  assert.equal(grammar.isValidQuizQuestion(duplicateChoices, ["pronouns_declension"]), false);
  assert.equal(grammar.filterQuizQuestions([validQuestion, malformedNameQuestion], ["pronouns_declension"]).length, 1);
});

test("example vocabulary deck loads, contains unique cards, and integrates with SRS", () => {
  const context = { window: {}, localStorage: {
    data: {},
    getItem: function(k) { return this.data[k] || null; },
    setItem: function(k, v) { this.data[k] = String(v); },
    removeItem: function(k) { delete this.data[k]; }
  } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/db_example.js", "utf8"), context);
  const words = context.window.exampleVocabulary;
  assert.ok(Array.isArray(words));
  assert.ok(words.length >= 500, `Expected at least 500 words, got ${words.length}`);
  
  const keys = words.map(w => w.word.normalize("NFC").toLowerCase());
  assert.equal(new Set(keys).size, keys.length, "Example vocabulary contains duplicate Russian words");

    words.forEach(w => {
    assert.ok(w.id && w.id.startsWith("vx_"), `Word ${w.word} has invalid ID`);
    assert.ok(w.word && w.word.length > 0, "Word is missing Russian text");
    assert.ok(w.translation && w.translation.length > 0, `Word ${w.word} is missing translation`);
    assert.ok(w.category && w.category.length > 0, `Word ${w.word} is missing category`);
    assert.ok(w.level && ["A1", "A2", "B1", "B2", "C1", "C2"].includes(w.level), `Word ${w.word} has invalid level`);
    assert.ok(w.exampleRu && w.exampleRu.length > 15, `Word ${w.word} is missing valid Russian example sentence`);
    assert.ok(w.exampleEn && w.exampleEn.length > 15, `Word ${w.word} is missing valid English example sentence`);
    assert.ok(!w.exampleRu.startsWith("Пример:"), `Word ${w.word} still has placeholder example`);
    assert.ok(!w.exampleEn.startsWith("Example:"), `Word ${w.word} still has placeholder English example`);
  });

  // Test SRS integration with activeDb = "example"
  vm.runInContext(fs.readFileSync("js/srs.js", "utf8"), context);
  context.window.SRS.setActiveDb("example");
  const srsWords = context.window.SRS.getAllWords();
  assert.equal(srsWords.length, words.length);
  assert.equal(context.window.SRS.getWord(words[0].id).word, words[0].word);
});

test("offline grammar engine provides 24 structured lessons, validated question bank, and matrix drills", () => {
  const grammar = loadGrammar();
  const { GrammarOffline, QUESTIONS } = require("../js/grammar_offline.js");
  
  assert.ok(GrammarOffline, "GrammarOffline failed to load");

  const topics = GrammarOffline.getAllTopics();
  assert.equal(topics.length, 24, "Expected 24 offline grammar topics");

  topics.forEach(topicId => {
    const lesson = GrammarOffline.getLesson(topicId);
    assert.ok(lesson, `Missing lesson for topic ${topicId}`);
    assert.ok(lesson.title && lesson.title.length > 5, `Topic ${topicId} missing title`);
    assert.ok(lesson.description && lesson.description.length > 20, `Topic ${topicId} missing description`);
    assert.ok(Array.isArray(lesson.rules) && lesson.rules.length >= 2, `Topic ${topicId} missing rules`);
    assert.ok(Array.isArray(lesson.examples) && lesson.examples.length >= 2, `Topic ${topicId} missing examples`);
  });

  // Verify all questions pass isValidQuizQuestion
  assert.ok(Array.isArray(QUESTIONS) && QUESTIONS.length >= 250, "Expected at least 250 curated questions");
  
  QUESTIONS.forEach(q => {
    assert.equal(grammar.isValidQuizQuestion(q, [q.topicId]), true, `Question ${q.id} failed validation: ${JSON.stringify(q)}`);
    assert.equal(/[\u0400-\u04ff]/u.test(q.transliteration), false, `Question ${q.id} contains Cyrillic in its transliteration`);
  });

  const a1Questions = GrammarOffline.getQuestions([], QUESTIONS.length, "A1");
  assert.ok(a1Questions.length > 0, "Expected A1 offline questions");
  assert.ok(a1Questions.every(q => q.cefr === "A1"), "A1 questions must carry A1 evidence");
  assert.ok(a1Questions.every(q => /A1/.test(GrammarOffline.getLesson(q.topicId).level)), "A1 quiz included a topic outside the selected level");

  const b1Questions = GrammarOffline.getQuestions(["instrumental_case"], 3, "B1");
  assert.equal(b1Questions.length, 3);
  assert.ok(b1Questions.every(q => q.topicId === "instrumental_case" && q.cefr === "B1"));
  assert.deepEqual(GrammarOffline.getQuestions(["nominative_case"], 3, "B1"), []);
  assert.deepEqual(GrammarOffline.getQuestions([], 3, "C2"), []);
  assert.deepEqual(GrammarOffline.getQuestions(["not_a_topic"], 3, "A1"), []);

  // Verify Matrix Drills
  const endingDrill = GrammarOffline.getEndingPickerDrill();
  assert.ok(endingDrill && endingDrill.stem && endingDrill.targetEnding && Array.isArray(endingDrill.choices));
  assert.equal(endingDrill.choices.includes(endingDrill.targetEnding), true);

  const detectiveDrill = GrammarOffline.getCaseDetectiveDrill();
  assert.ok(detectiveDrill && detectiveDrill.sentence && detectiveDrill.correctCase && Array.isArray(detectiveDrill.choices));
  assert.equal(detectiveDrill.choices.includes(detectiveDrill.correctCase), true);

  const aspectRound = GrammarOffline.getAspectMatchingRound(5);
  assert.equal(aspectRound.pairs.length, 5);
  assert.equal(aspectRound.left.length, 5);
  assert.equal(aspectRound.right.length, 5);

  // Expanded Aspect dataset & drill methods verification
  const allAspectPairs = GrammarOffline.getAspectPairs();
  assert.ok(allAspectPairs.length >= 100, `Expected at least 100 aspect pairs, got ${allAspectPairs.length}`);
  const a1Pairs = GrammarOffline.getAspectPairs({ level: "A1" });
  assert.ok(a1Pairs.length >= 20);
  const prefixPairs = GrammarOffline.getAspectPairs({ pattern: "prefix" });
  assert.ok(prefixPairs.length >= 30);
  const searched = GrammarOffline.getAspectPairs({ search: "читать" });
  assert.ok(searched.length >= 1 && searched[0].sv === "прочитать");

  const triggerDrill = GrammarOffline.getAspectTriggerDrill();
  assert.ok(triggerDrill && triggerDrill.sentencePattern && triggerDrill.trigger && triggerDrill.answer);
  assert.ok([triggerDrill.nsv, triggerDrill.sv].includes(triggerDrill.answer));

  const nuanceDrill = GrammarOffline.getAspectNuanceDrill();
  assert.ok(nuanceDrill && nuanceDrill.sentenceA && nuanceDrill.meaningA && nuanceDrill.sentenceB && nuanceDrill.meaningB);

  const transformDrill = GrammarOffline.getAspectTransformDrill();
  assert.ok(transformDrill && transformDrill.sourceSentence && transformDrill.targetSentencePattern && transformDrill.answer);
  assert.ok(transformDrill.choices.includes(transformDrill.answer));
});

test("offline grammar question bank has no learner-facing labels or duplicate prompts", () => {
  const { GrammarOffline } = require("../js/grammar_offline.js");
  const report = GrammarOffline.validateQuestionBank();
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.ok(report.total >= 264);
  assert.ok(report.byLevel.A1 > 0);
  assert.ok(report.byLevel.A2 > 0);
  assert.ok(report.byLevel.B1 > 0);
});

test("grammar quiz feedback is choice-aware for correct and incorrect answers", () => {
  const grammar = loadGrammar();
  const question = {
    answer: "книгу",
    explanation: "The direct object takes the Accusative form here."
  };
  const correct = grammar.buildQuizFeedback(question, "кни́гу");
  assert.equal(correct.isCorrect, true);
  assert.match(correct.text, /fits this sentence/);
  const incorrect = grammar.buildQuizFeedback(question, "книге");
  assert.equal(incorrect.isCorrect, false);
  assert.match(incorrect.text, /книгу/);
  assert.match(incorrect.text, /книге/);
});

test("visual generation planner deduplicates expanded concepts and emits mobile-safe jobs", () => {
  const {
    BUILTIN_GENERATION,
    TARGET,
    loadDeck,
    buildVisualPlan
  } = require("../scripts/plan-visual-generation.js");

  const words = loadDeck("expanded", path.resolve(__dirname, ".."));
  const plan = buildVisualPlan(words, { deck: "expanded" });

  assert.equal(plan.stats.words, 3376);
  assert.ok(plan.stats.uniqueConcepts < plan.stats.words);
  assert.ok(plan.stats.reusedMappings > 0);
  assert.deepEqual(TARGET, { width: 768, height: 512, format: "webp", maxBytes: 100000 });
  assert.deepEqual(BUILTIN_GENERATION, {
    mode: "built-in-imagegen",
    callsPerAsset: 1,
    sourceFormat: "png"
  });
  assert.match(plan.jobs[0].prompt, /readable at 320 CSS pixels wide/);
  assert.match(plan.jobs[0].prompt, /no text, letters, numbers/);
  assert.equal(plan.jobs[0].generationMode, "built-in-imagegen");
  assert.equal(plan.jobs[0].callsPerAsset, 1);
  assert.equal(plan.jobs[0].priorityRank, 1);
  assert.ok(plan.jobs.every((job, index) => index === 0 || plan.jobs[index - 1].priorityRank <= job.priorityRank));
  assert.equal(Object.hasOwn(plan.jobs[0], "model"), false);
  assert.match(plan.jobs[0].finalFile, /^expanded\/concepts\/concept-[a-f0-9]{16}\.webp$/);
  assert.equal(Object.keys(plan.wordMap).length, 3376);
});

test("visual runtime manifest keeps only published files and serializes valid browser code", () => {
  const {
    collectCompletedAssets,
    collectWordAssets,
    keepExistingAssets,
    sortAssets,
    serializeManifest
  } = require("../scripts/write-visual-runtime-manifest.js");
  const assetRoot = fs.mkdtempSync(path.join(process.cwd(), "scratch", "visual-manifest-test-"));

  try {
    fs.mkdirSync(path.join(assetRoot, "expanded", "concepts"), { recursive: true });
    fs.writeFileSync(path.join(assetRoot, "v_2.webp"), "webp");
    fs.writeFileSync(path.join(assetRoot, "ve_7.webp"), "webp");
    fs.writeFileSync(path.join(assetRoot, "vx_3.webp"), "webp");
    fs.writeFileSync(path.join(assetRoot, "expanded", "concepts", "concept-ready.webp"), "webp");

    const retained = keepExistingAssets({ v_10: "missing.webp" }, assetRoot);
    const localWords = collectWordAssets(assetRoot);
    const completed = collectCompletedAssets({
      assets: {
        ve_1: { file: "expanded/concepts/concept-ready.webp" },
        ve_2: { file: "expanded/concepts/concept-missing.webp" }
      }
    }, assetRoot);
    const assets = sortAssets({ ...retained, ...localWords, ...completed });
    assert.deepEqual(assets, {
      v_2: "v_2.webp",
      ve_1: "expanded/concepts/concept-ready.webp",
      ve_7: "ve_7.webp",
      vx_3: "vx_3.webp"
    });

    const source = serializeManifest({
      version: "test-v1",
      basePath: "https://cdn.example.test/visuals",
      target: { width: 768, height: 512, format: "webp", maxBytes: 100000 },
      assets
    });
    const sandbox = { window: {} };
    vm.runInNewContext(source, sandbox);
    assert.equal(sandbox.window.visualAssetManifest.version, "test-v1");
    assert.deepEqual(
      { ...sandbox.window.visualAssetManifest.assets },
      assets
    );
  } finally {
    fs.rmSync(assetRoot, { recursive: true, force: true });
  }
});

test("visual runtime manifest publishes every direct word image within the mobile size budget", () => {
  const repoRoot = path.resolve(__dirname, "..");
  const assetRoot = path.join(repoRoot, "assets", "images", "words", "memory");
  const directImages = fs.readdirSync(assetRoot).filter(filename =>
    /^((?:v|ve|vx)_\d+)\.webp$/i.test(filename)
  );
  const sandbox = { window: {} };
  vm.runInNewContext(
    fs.readFileSync(path.join(repoRoot, "js", "visual_assets.js"), "utf8"),
    sandbox
  );
  const manifest = sandbox.window.visualAssetManifest;

  assert.ok(directImages.length > 0);
  for (const filename of directImages) {
    const wordId = path.parse(filename).name.toLowerCase();
    assert.equal(manifest.assets[wordId], filename);
    assert.ok(
      fs.statSync(path.join(assetRoot, filename)).size <= manifest.target.maxBytes,
      `${filename} exceeds the ${manifest.target.maxBytes}-byte mobile budget`
    );
  }
});

test("visual replanning removes stale generated batches without touching other files", () => {
  const { clearGeneratedBatchFiles } = require("../scripts/plan-visual-generation.js");
  const batchRoot = fs.mkdtempSync(path.join(process.cwd(), "scratch", "visual-batch-test-"));

  try {
    fs.writeFileSync(path.join(batchRoot, "batch-0001-of-0029.jsonl"), "stale");
    fs.writeFileSync(path.join(batchRoot, "batch-0029-of-0029.jsonl"), "stale");
    fs.writeFileSync(path.join(batchRoot, "generation-notes.json"), "keep");
    assert.equal(clearGeneratedBatchFiles(batchRoot), 2);
    assert.equal(fs.existsSync(path.join(batchRoot, "batch-0001-of-0029.jsonl")), false);
    assert.equal(fs.existsSync(path.join(batchRoot, "batch-0029-of-0029.jsonl")), false);
    assert.equal(fs.existsSync(path.join(batchRoot, "generation-notes.json")), true);
  } finally {
    fs.rmSync(batchRoot, { recursive: true, force: true });
  }
});

test("SpeechUtils Russian text cleaning strips stress marks, trims, and removes punctuation", () => {
  const { SpeechUtils } = require("../js/speech.js");
  
  assert.equal(SpeechUtils.cleanRussianText("Приве́т!"), "привет");
  assert.equal(SpeechUtils.cleanRussianText("  Здравствуйте, друг... "), "здравствуйте друг");
  assert.equal(SpeechUtils.cleanRussianText("холо́дный"), "холодный");
  assert.equal(SpeechUtils.cleanRussianText("Ко́шка?"), "кошка");
});

test("SpeechUtils phonetic normalization treats ё and е as equivalents", () => {
  const { SpeechUtils } = require("../js/speech.js");
  
  assert.equal(SpeechUtils.phoneticNormalize("ёлка"), "елка");
  assert.equal(SpeechUtils.phoneticNormalize("Ещё"), "еще");
  assert.equal(SpeechUtils.phoneticNormalize("самолёт"), "самолет");
});

test("SpeechUtils Levenshtein distance and similarity calculation accurately measures pronunciation closeness", () => {
  const { SpeechUtils } = require("../js/speech.js");
  
  assert.equal(SpeechUtils.levenshteinDistance("привет", "привет"), 0);
  assert.equal(SpeechUtils.calculateSimilarity("привет", "привет"), 100);
  
  // Minor vowel vowel difference (phonetic tolerance for unstressed vowels in speech recognition)
  const simMinor = SpeechUtils.calculateSimilarity("спасибо", "спасиба");
  assert.ok(simMinor >= 80, `Expected similarity >= 80, got ${simMinor}`);
  
  // Completely different words
  const simDiff = SpeechUtils.calculateSimilarity("собака", "самолет");
  assert.ok(simDiff < 50, `Expected similarity < 50, got ${simDiff}`);
});

test("SpeechUtils computePronunciationDiff generates correct character breakdown", () => {
  const { SpeechUtils } = require("../js/speech.js");
  
  const diff = SpeechUtils.computePronunciationDiff("дом", "дам");
  assert.equal(diff.length, 3);
  assert.equal(diff[0].char, "д");
  assert.equal(diff[0].status, "correct");
  assert.equal(diff[1].char, "о");
  assert.equal(diff[1].status, "mismatch");
  assert.equal(diff[1].spokenChar, "а");
  assert.equal(diff[2].char, "м");
  assert.equal(diff[2].status, "correct");
});

test("SpeechEngine evaluate produces correct grades, emojis, and considers transcript alternatives", () => {
  const { SpeechEngine } = require("../js/speech.js");
  
  // Exact match
  const exact = SpeechEngine.evaluate("Здравствуйте", "здравствуйте");
  assert.equal(exact.isCorrect, true);
  assert.equal(exact.grade, "perfect");
  assert.equal(exact.score, 100);
  assert.equal(exact.emoji, "🌟");
  
  // Accented target word vs spoken transcript
  const accented = SpeechEngine.evaluate("холо́дный", "холодный");
  assert.equal(accented.isCorrect, true);
  assert.equal(accented.score, 100);
  
  // Alternative transcripts selection (if 2nd alternative is better)
  const withAlts = SpeechEngine.evaluate("пожалуйста", "пажалуста", {
    alternatives: ["пажалуста", "пожалуйста"]
  });
  assert.equal(withAlts.isCorrect, true);
  assert.equal(withAlts.score, 100);
  
  // Poor match
  const poor = SpeechEngine.evaluate("хорошо", "плохо");
  assert.equal(poor.isCorrect, false);
  assert.ok(poor.score < 50);
  assert.equal(poor.grade, "poor");
});

test("SpeechEngine agnostic provider architecture allows custom provider registration and activation", () => {
  const { SpeechEngine } = require("../js/speech.js");
  
  let started = false;
  let stopped = false;
  
  const mockProvider = {
    name: "mock",
    isSupported: () => true,
    startListening: (options) => {
      started = true;
      return Promise.resolve({ transcript: "тест", confidence: 0.95, alternatives: ["тест"] });
    },
    stopListening: () => {
      stopped = true;
    }
  };
  
  SpeechEngine.registerProvider("mock", mockProvider);
  assert.equal(SpeechEngine.getProviderName(), "web-speech");
  
  SpeechEngine.setProvider("mock");
  assert.equal(SpeechEngine.getProviderName(), "mock");
  assert.equal(SpeechEngine.isSupported(), true);
  
  // Switch back to default
  SpeechEngine.setProvider("webspeech");
  assert.equal(SpeechEngine.getProviderName(), "web-speech");
});

test("VoiceAnswers normalizes spoken choice labels and selects the closest unambiguous option", () => {
  const { normalizeAnswer, matchVoiceOption, chooseLanguage } = require("../js/voice_answers.js");

  assert.equal(normalizeAnswer("  -о́м! "), "ом");
  assert.equal(chooseLanguage(["книга", "книги", "книгу"]), "ru-RU");
  assert.equal(chooseLanguage(["Genitive Case", "Dative Case"]), "en-US");

  const russianMatch = matchVoiceOption("книгу", ["книга", "книги", "книгу", "книге"]);
  assert.equal(russianMatch.index, 2);
  assert.equal(russianMatch.label, "книгу");

  const englishMatch = matchVoiceOption("the genitive case", ["Accusative Case", "Genitive Case", "Dative Case"]);
  assert.equal(englishMatch.label, "Genitive Case");
  assert.equal(matchVoiceOption(["книгу", "книга"], ["книга", "книгу"]), null);
  assert.equal(matchVoiceOption("something unrelated", ["книга", "ручка"]), null);
});


test("FSRS-5 adapts intervals beyond the legacy 14-day ceiling and previews next review labels", () => {
  const { SRS } = loadSRS();
  const DAY = 86400000;
  let now = Date.now();

  // First good review
  const r1 = SRS.scoreCard("w1", true, "good");
  assert.equal(r1.newBox, 2);
  const firstDays = (r1.nextReview - now) / DAY;
  assert.ok(firstDays >= 2.0 && firstDays <= 4.0, `Expected ~2.4d first Good interval, got ${firstDays}`);

  // Preview mid-progression (well below 365d ceiling) must strictly separate Hard < Good < Easy
  const midPreview = SRS.previewIntervals("w1");
  assert.equal(midPreview.hard.label, "1d");
  assert.ok(midPreview.good.days > firstDays, "Good preview should advance beyond current stability");
  assert.ok(midPreview.easy.days > midPreview.good.days, "Easy preview should exceed Good preview");

  // Simulate repeated on-time reviews — stability must grow smoothly past 14 days
  for (let i = 0; i < 4; i++) {
    const p = SRS.getCardProgress("w1");
    p.fsrs.lastReview = Date.now() - Math.round(p.fsrs.stability * DAY);
    p.nextReview = Date.now() - 1000;
    SRS.scoreCard("w1", true, "good");
  }
  const mature = SRS.getCardProgress("w1");
  assert.equal(mature.box, 5);
  assert.ok(mature.fsrs.stability > 30, `Expected FSRS stability > 30d after 5 good reviews, got ${mature.fsrs.stability}`);

  const preview = SRS.previewIntervals("w1");
  assert.equal(preview.hard.label, "1d");
  assert.ok(preview.good.days >= mature.fsrs.stability);
  assert.ok(preview.easy.days >= preview.good.days);
});

test("SRS detects leeches, filters tricky cards, and computes 7-day review forecast", () => {
  const { SRS } = loadSRS();
  const DAY = 86400000;
  for (let i = 0; i < 4; i++) {
    const p = SRS.getCardProgress("w1");
    p.nextReview = Date.now() - 1000;
    SRS.scoreCard("w1", false, "hard");
  }
  const prog = SRS.getCardProgress("w1");
  assert.equal(prog.leech, true);
  assert.equal(SRS.getLeeches().length, 1);
  assert.equal(SRS.getTrickyCards().length, 1);
  assert.equal(SRS.getStatsSummary().leechCount, 1);

  // Schedule card for 2 days from now and verify 7-day forecast bucket
  prog.nextReview = Date.now() + 2 * DAY;
  const forecast = SRS.getReviewForecast(7);
  assert.equal(forecast.length, 7);
  assert.equal(forecast.reduce((sum, d) => sum + d.count, 0), 1);
});

test("earned streak freezes auto-bridge a single missed day and vacation mode shifts due dates", () => {
  const { SRS } = loadSRS();
  const DAY = 86400000;
  const stats = SRS.getGlobalStats();
  const twoDaysAgo = new Date(Date.now() - 2 * DAY);
  const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // Seed a 7-day streak with 1 freeze and simulate missing yesterday
  stats.streak = 7;
  stats.lastActiveDate = fmt(twoDaysAgo);
  stats.settings.streakFreezes = 1;
  SRS.saveToStorage();

  // Re-initialize to trigger checkAndUpdateStreak()
  SRS.init();
  assert.equal(SRS.getStatsSummary().streak, 7, "Streak freeze should preserve 7-day streak across 1 missed day");
  assert.equal(SRS.getStreakProtectionStatus().freezes, 0, "Freeze should be consumed");

  // Vacation mode preserves streak and shifts scheduled reviews forward on resume
  SRS.scoreCard("w1", true, "good");
  const beforeVacation = SRS.getCardProgress("w1").nextReview;
  SRS.setVacationMode(true);
  // Pretend vacation started 3 days ago
  SRS.getGlobalStats().settings.vacationStartedAt = Date.now() - 3 * DAY;
  SRS.setVacationMode(false);
  const afterVacation = SRS.getCardProgress("w1").nextReview;
  assert.ok(afterVacation - beforeVacation >= 2.9 * DAY, "Ending vacation mode should shift scheduled reviews forward");
});


test("PrivyetikI18n supports 4 languages, RTL detection, and all 120 Hebrew core word translations", () => {
  const I18n = require("../js/i18n.js");
  assert.deepEqual(Object.keys(I18n.STRINGS), ["en", "he", "es", "fr"]);
  assert.equal(I18n.isRtlLanguage("he"), true);
  assert.equal(I18n.isRtlLanguage("en"), false);
  assert.equal(I18n.getOfflineTranslation("v_1", "he"), "שלום (לא רשמי)");
  assert.equal(I18n.getOfflineTranslation("v_1", "en"), null);
  for (let i = 1; i <= 120; i++) {
    assert.ok(I18n.HEBREW_CORE_TRANSLATIONS[`v_${i}`], `Missing Hebrew translation for v_${i}`);
  }
});

test("OfflineInflections declines regular/irregular nouns and conjugates Russian verbs", () => {
  const Inflections = require("../js/inflections_offline.js");
  assert.equal(Inflections.detectGender("книга"), "feminine");
  assert.equal(Inflections.detectGender("время"), "neuter");
  assert.equal(Inflections.detectGender("папа"), "masculine");
  assert.equal(Inflections.detectGender("ночь"), "feminine");

  const kniga = Inflections.declineNoun("книга");
  assert.equal(kniga.cases.length, 6);
  assert.equal(kniga.cases[1].singular, "книги"); // Genitive
  assert.equal(kniga.cases[3].singular, "книгу"); // Accusative

  const chelovek = Inflections.declineNoun("человек");
  assert.equal(chelovek.cases[0].plural, "люди");
  assert.equal(chelovek.cases[1].plural, "людей");

  const govorit = Inflections.conjugateVerb("говорить");
  assert.equal(govorit.present[0].form, "говорю");
  assert.equal(govorit.present[5].form, "говорят");

  const forms = Inflections.getWordForms({ word: "вода", pos: "noun" });
  assert.equal(forms.pos, "noun");
  assert.equal(forms.rows.length, 6);
});

test("StressDrill locates stressed vowels, detects akanie/ikanie, and grades taps", () => {
  const StressDrill = require("../js/stress_drill.js");
  const analyzed = StressDrill.analyzeWord({ id: "s1", word: "молоко", accented: "молоко́", translation: "milk" });
  assert.ok(analyzed);
  assert.equal(analyzed.stressedIndex, 5);
  assert.equal(analyzed.stressedChar, "о");
  assert.ok(analyzed.reductionHints.some(h => h.includes("akanie")));

  const ok = StressDrill.checkTap(analyzed, 5);
  assert.equal(ok.correct, true);
  const bad = StressDrill.checkTap(analyzed, 1);
  assert.equal(bad.correct, false);

  const yoWord = StressDrill.analyzeWord({ id: "s2", word: "зелёный", accented: "зелёный", translation: "green" });
  assert.equal(yoWord.stressedChar, "ё");
});

test("ContextCloze creates 4-choice Russian sentence blanks using example sentences", () => {
  const ContextCloze = require("../js/cloze.js");
  const pool = [
    { id: "v_33", word: "Вода", accented: "Вода́", pos: "noun", translation: "Water", exampleRu: "Дайте мне стакан воды, пожалуйста.", exampleEn: "Give me a glass of water, please." },
    { id: "v_32", word: "Книга", pos: "noun", translation: "Book" },
    { id: "v_28", word: "Дом", pos: "noun", translation: "House" },
    { id: "v_105", word: "Хлеб", pos: "noun", translation: "Bread" }
  ];
  const item = ContextCloze.createItem(pool[0], pool);
  assert.ok(item);
  assert.equal(item.answer, "воды");
  assert.equal(item.maskedSentence.includes("_____"), true);
  assert.equal(item.choices.length, 4);
  assert.equal(item.choices.includes("воды"), true);
  assert.equal(new Set(item.choices).size, 4);
});

test("GuidedCurriculum maps all 678 expanded categories and links 12 valid A1-B1 units", () => {
  const Curriculum = require("../js/curriculum.js");
  const Stories = require("../js/stories.js");
  const GrammarCatalog = require("../js/grammar_topics.js");

  const context = { window: {} }; context.window = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("js/db_expanded.js", "utf8"), context);
  const mapped = new Set(context.window.expandedVocabulary.map(w => Curriculum.normalizeCategory(w.category)));
  assert.ok(mapped.size >= 12 && mapped.size <= 24, `Expected 12-24 canonical topics, got ${mapped.size}`);

  assert.equal(Curriculum.UNITS.length, 12);
  const topicIds = new Set(GrammarCatalog.topics.map(t => t.id));
  const storyIds = new Set(Stories.STORIES.map(s => s.id));
  Curriculum.UNITS.forEach(unit => {
    assert.ok(unit.wordIds.length === 10);
    unit.grammarTopicIds.forEach(id => assert.ok(topicIds.has(id), `Invalid grammar topic ${id} in ${unit.id}`));
    assert.ok(storyIds.has(unit.storyId), `Missing story ${unit.storyId} in ${unit.id}`);
  });

  const prog = Curriculum.getUnitProgress(Curriculum.UNITS[0], { v_1: { correctCount: 1 } }, {}, { story_morning_coffee: { completedAt: Date.now() } });
  assert.ok(prog.percent > 0 && prog.percent < 100);
});

test("RussianStories ships 12 graded stories A1-B1 without disturbing RussianChallenges", () => {
  const Stories = require("../js/stories.js");
  assert.equal(Stories.STORIES.length, 12);
  for (const level of ["A1", "A2", "B1"]) {
    assert.ok(Stories.getByLevel(level).length >= 3, `Expected stories for level ${level}`);
  }
  Stories.STORIES.forEach(story => {
    assert.ok(story.lines.length >= 3);
    assert.ok(story.glossary.length >= 4);
    assert.ok(story.questions.length >= 2);
    story.questions.forEach(q => {
      assert.equal(q.choices.filter(c => c === q.answer).length, 1);
    });
  });
});

test("RoleplayEngine provides 6 scenarios with offline partner replies and recasts", () => {
  const Roleplay = require("../js/roleplay.js");
  assert.equal(Roleplay.SCENARIOS.length, 6);
  const reply = Roleplay.generateOfflineReply("cafe", "Можно кофе с молоком, пожалуйста?", 0);
  assert.ok(reply.replyRu && reply.replyTranslation);
  assert.ok(Array.isArray(reply.suggestedReplies) && reply.suggestedReplies.length >= 2);

  const englishInput = Roleplay.generateOfflineReply("cafe", "hello coffee", 0);
  assert.ok(englishInput.feedback.includes("Cyrillic"));
});

test("RussianTextImporter tokenizes Cyrillic text, classifies known vs new words, and computes coverage", () => {
  const Importer = require("../js/text_importer.js");
  const vocab = [
    { id: "v_1", word: "Привет", translation: "Hello" },
    { id: "v_33", word: "Вода", translation: "Water" }
  ];
  const progress = { v_1: { box: 4, correctCount: 3 } };
  const analysis = Importer.analyzeText("Привет! Мне нужна холодная вода сейчас.", vocab, progress);
  assert.equal(analysis.knownCount, 1);
  assert.ok(analysis.newCount >= 3);
  assert.ok(analysis.coveragePct > 0 && analysis.coveragePct < 100);
  assert.ok(analysis.words.every(w => w.contextSentence.length > 0));
});

test("PrivyetikTelemetry strips PII/learner-content keys and deduplicates events", () => {
  const Telemetry = require("../js/telemetry.js");
  Telemetry.resetSessionDedupe();
  const captured = [];
  globalThis.gtag = (type, name, params) => captured.push({ type, name, params });
  try {
    Telemetry.track("study_session_completed", {
      mode: "flashcard",
      count: 10,
      word: "секрет",
      email: "user@example.com",
      sentence: "private text"
    }, "sess_1");
    Telemetry.track("study_session_completed", { mode: "flashcard", count: 10 }, "sess_1"); // Duplicate
    assert.equal(captured.length, 1);
    assert.equal(captured[0].params.mode, "flashcard");
    assert.equal(captured[0].params.word, undefined);
    assert.equal(captured[0].params.email, undefined);
    assert.equal(captured[0].params.sentence, undefined);
  } finally {
    delete globalThis.gtag;
  }
});


test("SRS.peekCardProgress reads defaults without bloating cardProgress storage", () => {
  const { SRS } = loadSRS();
  const beforeKeys = Object.keys(SRS.getCardProgressMap()).length;
  assert.equal(beforeKeys, 0);

  const peeked = SRS.peekCardProgress("unseen_999");
  assert.equal(peeked.box, 1);
  assert.equal(peeked.starred, false);
  SRS.getDueCards();
  SRS.getStatsSummary();
  SRS.getReviewForecast(7);
  SRS.getTrickyCards();
  SRS.getLeeches();

  assert.equal(Object.keys(SRS.getCardProgressMap()).length, 0, "Read-only SRS queries must not allocate empty progress rows");
});

test("optimized expanded and example decks have explicit CEFR levels, canonical categories, and 100% multi-syllable stress marks", () => {
  const ctx = { window: {} }; ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("js/db_expanded.js", "utf8"), ctx);
  vm.runInContext(fs.readFileSync("js/db_example.js", "utf8"), ctx);

  assert.equal(ctx.window.expandedVocabulary.length, 3376);
  const expCats = new Set();
  for (const w of ctx.window.expandedVocabulary) {
    assert.ok(["A1", "A2", "B1", "B2", "C1", "C2"].includes(w.level), `Missing explicit level on ${w.id}`);
    expCats.add(w.category);
    if (/[аеёиоуыэюя].*[аеёиоуыэюя]/i.test(w.word)) {
      assert.ok(/\u0301|ё/i.test(w.accented), `Missing stress mark on expanded ${w.id}:${w.word}`);
    }
  }
  assert.ok(expCats.size <= 24, `Expected <= 24 canonical expanded categories, got ${expCats.size}`);

  for (const w of ctx.window.exampleVocabulary) {
    if (/[аеёиоуыэюя].*[аеёиоуыэюя]/i.test(w.word)) {
      assert.ok(/\u0301|ё/i.test(w.accented), `Missing stress mark on example ${w.id}:${w.word}`);
    }
  }
});
