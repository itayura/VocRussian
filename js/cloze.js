/* "Words in the Wild" contextual cloze generator using existing example sentences. */
(function (root, factory) {
  const api = factory(typeof require === "function" ? require("./inflections_offline.js") : root.OfflineInflections);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ContextCloze = api;
})(typeof window !== "undefined" ? window : globalThis, function (OfflineInflections) {
  function stripStress(s) {
    return String(s || "").normalize("NFC").replace(/\u0301/g, "");
  }

  function findTargetInSentence(wordObj) {
    const sentence = stripStress(wordObj && wordObj.exampleRu);
    const rawWord = stripStress(wordObj && wordObj.word).split(/[\/,(]/)[0].trim();
    if (!sentence || !rawWord || rawWord.length < 2) return null;

    // 1. Exact word token match (case-insensitive)
    const tokens = sentence.match(/[а-яёА-ЯЁ-]+/g) || [];
    const baseLower = rawWord.toLowerCase().replace(/ё/g, "е");
    let matchedToken = tokens.find(t => t.toLowerCase().replace(/ё/g, "е") === baseLower);

    // 2. Inflected stem match (e.g., вода -> воды, книга -> книгу)
    if (!matchedToken && baseLower.length >= 4) {
      const stem = baseLower.slice(0, Math.max(3, baseLower.length - 2));
      matchedToken = tokens.find(t => {
        const tl = t.toLowerCase().replace(/ё/g, "е");
        return tl.startsWith(stem) && Math.abs(tl.length - baseLower.length) <= 4;
      });
    }

    if (!matchedToken) return null;
    const idx = sentence.indexOf(matchedToken);
    if (idx < 0) return null;
    const maskedSentence = sentence.slice(0, idx) + "_____" + sentence.slice(idx + matchedToken.length);
    return { answer: matchedToken, maskedSentence, fullSentence: sentence };
  }

  function buildMorphologicalDistractors(wordObj, answer) {
    if (!OfflineInflections || typeof OfflineInflections.getWordForms !== "function") return [];
    const forms = OfflineInflections.getWordForms(wordObj);
    if (!forms || !Array.isArray(forms.rows)) return [];
    const out = [];
    const seen = new Set([answer.toLowerCase()]);
    for (const row of forms.rows) {
      for (const cell of row.slice(1)) {
        const clean = stripStress(cell).trim();
        if (!clean || clean === "—" || seen.has(clean.toLowerCase())) continue;
        seen.add(clean.toLowerCase());
        out.push(answer[0] === answer[0].toUpperCase() ? clean[0].toUpperCase() + clean.slice(1) : clean);
      }
    }
    return out;
  }

  function createItem(wordObj, pool = []) {
    const match = findTargetInSentence(wordObj);
    if (!match) return null;

    const distractors = [];
    const used = new Set([match.answer.toLowerCase()]);

    // Prefer genuine morphological inflections of the same word first
    for (const form of buildMorphologicalDistractors(wordObj, match.answer)) {
      if (distractors.length >= 3) break;
      if (!used.has(form.toLowerCase())) {
        used.add(form.toLowerCase());
        distractors.push(form);
      }
    }

    // Backfill remaining distractors from matching POS or general pool
    const fallbackPool = (pool || [])
      .filter(w => w.id !== wordObj.id && w.word)
      .sort((a, b) => Number(b.pos === wordObj.pos) - Number(a.pos === wordObj.pos));

    for (const candidate of fallbackPool) {
      if (distractors.length >= 3) break;
      const clean = stripStress(candidate.word).split(/[\/,(]/)[0].trim().toLowerCase();
      if (!clean || /\s/.test(clean) || used.has(clean)) continue;
      used.add(clean);
      distractors.push(clean);
    }

    if (distractors.length < 3) return null;
    const choices = [match.answer, ...distractors.slice(0, 3)].sort(() => Math.random() - 0.5);

    return {
      wordId: wordObj.id,
      baseWord: wordObj.accented || wordObj.word,
      translation: wordObj.translation,
      pos: wordObj.pos || "",
      maskedSentence: match.maskedSentence,
      fullSentence: match.fullSentence,
      sentenceEn: wordObj.exampleEn || "",
      answer: match.answer,
      choices
    };
  }

  function buildSession(words, count = 10) {
    const shuffled = [...(words || [])].sort(() => Math.random() - 0.5);
    const items = [];
    for (const w of shuffled) {
      if (items.length >= count) break;
      const item = createItem(w, words);
      if (item) items.push(item);
    }
    return items;
  }

  return { findTargetInSentence, createItem, buildSession };
});
