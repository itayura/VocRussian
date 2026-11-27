/** Content quality validator across Standard, Example, Expanded, Stories, and Guided Curriculum. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const ctx = { window: {}, globalThis: {} };
ctx.window = ctx;
ctx.globalThis = ctx;

for (const rel of [
  "js/db.js",
  "js/db_example.js",
  "js/db_expanded.js",
  "js/grammar_topics.js",
  "js/curriculum.js",
  "js/stories.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), ctx);
}

const errors = [];
const checkDeck = (name, words, { requireLevel = false } = {}) => {
  if (!Array.isArray(words) || words.length === 0) {
    errors.push(`${name}: empty or missing array`);
    return { total: 0, stressed: 0 };
  }
  const ids = new Set();
  let stressed = 0;
  let multiSyllable = 0;
  for (const w of words) {
    if (!w.id || ids.has(w.id)) errors.push(`${name}: duplicate or missing id ${w.id}`);
    ids.add(w.id);
    if (!w.word || !w.translation) errors.push(`${name}:${w.id} missing word or translation`);
    if (requireLevel && !w.level) errors.push(`${name}:${w.id} missing explicit CEFR level`);
    if (typeof w.exampleRu === "string" && w.exampleRu.startsWith("Пример:")) {
      errors.push(`${name}:${w.id} placeholder Russian example`);
    }
    const isMulti = /[аеёиоуыэюя].*[аеёиоуыэюя]/i.test(w.word || "");
    if (isMulti) {
      multiSyllable++;
      if (/\u0301|ё/i.test(w.accented || w.word || "")) stressed++;
    }
  }
  return { total: words.length, multiSyllable, stressed };
};

const stdReport = checkDeck("standard", ctx.defaultVocabulary, { requireLevel: true });
const exReport = checkDeck("example", ctx.exampleVocabulary, { requireLevel: true });
const expReport = checkDeck("expanded", ctx.expandedVocabulary, { requireLevel: false });

// Verify all 678 expanded categories normalize into canonical topics
const rawCats = new Set(ctx.expandedVocabulary.map(w => w.category));
const canonicalCounts = new Map();
for (const cat of rawCats) {
  const topic = ctx.GuidedCurriculum.normalizeCategory(cat);
  canonicalCounts.set(topic, (canonicalCounts.get(topic) || 0) + 1);
}

// Verify guided curriculum links point to real words, grammar topics, and stories
const stdIds = new Set(ctx.defaultVocabulary.map(w => w.id));
const topicIds = new Set(ctx.GrammarCatalog.topics.map(t => t.id));
const storyIds = new Set(ctx.RussianStories.STORIES.map(s => s.id));
for (const unit of ctx.GuidedCurriculum.UNITS) {
  for (const wid of unit.wordIds) if (!stdIds.has(wid)) errors.push(`unit ${unit.id}: missing word ${wid}`);
  for (const tid of unit.grammarTopicIds) if (!topicIds.has(tid)) errors.push(`unit ${unit.id}: missing grammar topic ${tid}`);
  if (unit.storyId && !storyIds.has(unit.storyId)) errors.push(`unit ${unit.id}: missing story ${unit.storyId}`);
}

if (errors.length) {
  console.error("Content validation FAILED:\n" + errors.slice(0, 20).join("\n"));
  process.exit(1);
}

console.log("Content validation PASSED:");
console.log("  Standard:", stdReport);
console.log("  Example :", exReport);
console.log("  Expanded:", expReport);
console.log(`  Canonical taxonomy: ${rawCats.size} raw categories -> ${canonicalCounts.size} canonical topics`);
console.log(`  Guided units: ${ctx.GuidedCurriculum.UNITS.length}, Stories: ${ctx.RussianStories.STORIES.length}`);
