/* Russian word stress & vowel-reduction (akanie / ikanie) micro-drill. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.StressDrill = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const VOWELS = new Set(["а", "е", "ё", "и", "о", "у", "ы", "э", "ю", "я"]);

  function analyzeWord(wordObj) {
    const accented = String((wordObj && (wordObj.accented || wordObj.word)) || "").normalize("NFC");
    const chars = Array.from(accented);
    const letters = [];
    let stressedIndex = -1;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === "\u0301") {
        if (letters.length > 0 && letters[letters.length - 1].isVowel) {
          stressedIndex = letters.length - 1;
          letters[letters.length - 1].stressed = true;
        }
        continue;
      }
      const lower = ch.toLowerCase();
      const isVowel = VOWELS.has(lower);
      const entry = {
        char: ch,
        lower,
        index: letters.length,
        isVowel,
        stressed: lower === "ё"
      };
      if (entry.stressed) stressedIndex = entry.index;
      letters.push(entry);
    }

    const vowelIndices = letters.filter(l => l.isVowel).map(l => l.index);
    if (stressedIndex < 0 || vowelIndices.length < 2) return null;

    // Detect Russian vowel reduction patterns (unstressed о -> а, unstressed е/я -> и)
    const reductions = [];
    letters.forEach(l => {
      if (!l.isVowel || l.stressed) return;
      if (l.lower === "о") reductions.push("unstressed «о» reduces toward «а» (akanie)");
      else if (l.lower === "е" || l.lower === "я") reductions.push(`unstressed «${l.lower}» reduces toward «и» (ikanie)`);
    });

    return {
      id: wordObj.id || accented,
      word: wordObj.word || accented.replace(/\u0301/g, ""),
      accented,
      translation: wordObj.translation || "",
      transliteration: wordObj.transliteration || "",
      letters,
      vowelIndices,
      stressedIndex,
      stressedChar: letters[stressedIndex].char,
      reductionHints: [...new Set(reductions)]
    };
  }

  function buildRound(words, count = 8) {
    const candidates = [];
    const seen = new Set();
    for (const w of words || []) {
      const analyzed = analyzeWord(w);
      if (!analyzed) continue;
      if (/\s/.test(analyzed.word)) continue; // Single-word focus keeps stress unambiguous
      const key = analyzed.word.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push(analyzed);
    }
    candidates.sort(() => Math.random() - 0.5);
    return candidates.slice(0, count);
  }

  function checkTap(item, letterIndex) {
    if (!item) return { correct: false, stressedIndex: -1, explanation: "" };
    const correct = letterIndex === item.stressedIndex;
    const hintText = item.reductionHints.length
      ? ` Notice: ${item.reductionHints.join("; ")}.`
      : "";
    return {
      correct,
      stressedIndex: item.stressedIndex,
      explanation: correct
        ? `Spot on! Stress falls on «${item.stressedChar}» in ${item.accented}.${hintText}`
        : `Stress falls on «${item.stressedChar}» in ${item.accented}.${hintText}`
    };
  }

  return { VOWELS, analyzeWord, buildRound, checkTap };
});
