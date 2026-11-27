/* "Import Anything" Russian text / lyrics / article analyzer. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RussianTextImporter = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  function normalizeToken(token) {
    return String(token || "")
      .normalize("NFC")
      .replace(/\u0301/g, "")
      .toLowerCase()
      .trim();
  }

  function splitSentences(text) {
    return String(text || "")
      .split(/(?<=[.!?…\n])\s+/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  function findWordMatch(tokenLower, knownWordMap) {
    if (!knownWordMap) return null;
    const direct = knownWordMap.get(tokenLower) || knownWordMap.get(tokenLower.replace(/ё/g, "е"));
    if (direct) return direct;
    if (tokenLower.length >= 5) {
      // Lightweight stem match (5+ chars) to recognize inflected nouns/verbs
      const stem = tokenLower.slice(0, tokenLower.length - 2);
      for (const [key, entry] of knownWordMap.entries()) {
        if (key.length >= 4 && key.startsWith(stem) && Math.abs(key.length - tokenLower.length) <= 3) {
          return entry;
        }
      }
    }
    return null;
  }

  function analyzeText(rawText, vocabulary = [], cardProgress = {}) {
    const text = String(rawText || "").trim();
    const sentences = splitSentences(text);
    const knownWordMap = new Map();

    for (const w of vocabulary || []) {
      const key = normalizeToken((w.word || "").split(/[\/,(]/)[0]);
      if (key && !knownWordMap.has(key)) knownWordMap.set(key, w);
    }

    const tokenStats = new Map();
    let totalTokens = 0;
    let knownTokens = 0;

    for (const sentence of sentences) {
      const words = sentence.match(/[а-яёА-ЯЁ]{2,}/g) || [];
      for (const raw of words) {
        totalTokens++;
        const key = normalizeToken(raw);
        if (!key) continue;

        const match = findWordMatch(key, knownWordMap);
        const prog = match ? cardProgress[match.id] : null;
        const box = prog ? (prog.box || 1) : 0;
        const seen = prog && ((prog.correctCount || 0) + (prog.wrongCount || 0) > 0);
        const status = seen && box >= 3 ? "known" : seen ? "learning" : "new";
        if (status === "known") knownTokens++;

        if (!tokenStats.has(key)) {
          tokenStats.set(key, {
            token: raw.toLowerCase(),
            normalized: key,
            count: 0,
            status,
            matchedWord: match || null,
            contextSentence: sentence
          });
        }
        tokenStats.get(key).count++;
      }
    }

    const uniqueWords = [...tokenStats.values()].sort((a, b) => {
      const rank = { new: 0, learning: 1, known: 2 };
      return rank[a.status] - rank[b.status] || b.count - a.count;
    });

    const knownCount = uniqueWords.filter(w => w.status === "known").length;
    const learningCount = uniqueWords.filter(w => w.status === "learning").length;
    const newCount = uniqueWords.filter(w => w.status === "new").length;
    const coveragePct = totalTokens > 0 ? Math.round((knownTokens / totalTokens) * 100) : 0;

    return {
      totalTokens,
      uniqueCount: uniqueWords.length,
      knownCount,
      learningCount,
      newCount,
      coveragePct,
      words: uniqueWords
    };
  }

  return { normalizeToken, analyzeText };
});
