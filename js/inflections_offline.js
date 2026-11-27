/* Deterministic offline Russian morphology engine (noun declensions & verb conjugations). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OfflineInflections = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const SOFT_SIGN_FEM = new Set([
    "ночь", "дочь", "мать", "тетрадь", "кровать", "дверь", "жизнь", "вещь",
    "любовь", "помощь", "новость", "радость", "часть", "площадь", "осень",
    "мышь", "соль", "боль", "пыль", "роль", "кровь", "мебель", "обувь"
  ]);
  const MASC_A_EXCEPTIONS = new Set(["папа", "дядя", "дедушка", "мужчина", "юноша", "коллега"]);
  const NEUTER_MYA = new Set(["время", "имя", "семя", "пламя", "знамя"]);
  const INDECLINABLE = new Set(["кофе", "метро", "такси", "кино", "пальто", "меню", "радио", "кафе", "фото", "бюро", "шоссе"]);
  const ANIMATE_HINTS = new Set([
    "человек", "друг", "брат", "сын", "отец", "папа", "муж", "мужчина", "мальчик",
    "дедушка", "дядя", "учитель", "врач", "студент", "ребёнок", "ребенок", "кот",
    "собака", "кошка", "мама", "мать", "дочь", "сестра", "жена", "женщина", "девушка", "девочка", "подруга"
  ]);

  const IRREGULAR_NOUNS = {
    "человек": {
      sg: ["человек", "человека", "человеку", "человека", "человеком", "человеке"],
      pl: ["люди", "людей", "людям", "людей", "людьми", "людях"]
    },
    "ребёнок": {
      sg: ["ребёнок", "ребёнка", "ребёнку", "ребёнка", "ребёнком", "ребёнке"],
      pl: ["дети", "детей", "детям", "детей", "детьми", "детях"]
    },
    "ребенок": {
      sg: ["ребёнок", "ребёнка", "ребёнку", "ребёнка", "ребёнком", "ребёнке"],
      pl: ["дети", "детей", "детям", "детей", "детьми", "детях"]
    },
    "мать": {
      sg: ["мать", "матери", "матери", "мать", "матерью", "матери"],
      pl: ["матери", "матерей", "матерям", "матерей", "матерями", "матерях"]
    },
    "дочь": {
      sg: ["дочь", "дочери", "дочери", "дочь", "дочерью", "дочери"],
      pl: ["дочери", "дочерей", "дочерям", "дочерей", "дочерями", "дочерях"]
    },
    "время": {
      sg: ["время", "времени", "времени", "время", "временем", "времени"],
      pl: ["времена", "времён", "временам", "времена", "временами", "временах"]
    },
    "имя": {
      sg: ["имя", "имени", "имени", "имя", "именем", "имени"],
      pl: ["имена", "имён", "именам", "имена", "именами", "именах"]
    },
    "день": {
      sg: ["день", "дня", "дню", "день", "днём", "дне"],
      pl: ["дни", "дней", "дням", "дни", "днями", "днях"]
    },
    "друг": {
      sg: ["друг", "друга", "другу", "друга", "другом", "друге"],
      pl: ["друзья", "друзей", "друзьям", "друзей", "друзьями", "друзьях"]
    },
    "дом": {
      sg: ["дом", "дома", "дому", "дом", "домом", "доме"],
      pl: ["дома", "домов", "домам", "дома", "домами", "домах"]
    },
    "город": {
      sg: ["город", "города", "городу", "город", "городом", "городе"],
      pl: ["города", "городов", "городам", "города", "городами", "городах"]
    },
    "глаз": {
      sg: ["глаз", "глаза", "глазу", "глаз", "глазом", "глазе"],
      pl: ["глаза", "глаз", "глазам", "глаза", "глазами", "глазах"]
    },
    "год": {
      sg: ["год", "года", "году", "год", "годом", "годе"],
      pl: ["годы", "лет", "годам", "годы", "годами", "годах"]
    },
    "брат": {
      sg: ["брат", "брата", "брату", "брата", "братом", "брате"],
      pl: ["братья", "братьев", "братьям", "братьев", "братьями", "братьях"]
    },
    "сын": {
      sg: ["сын", "сына", "сыну", "сына", "сыном", "сыне"],
      pl: ["сыновья", "сыновей", "сыновьям", "сыновей", "сыновьями", "сыновьях"]
    },
    "стул": {
      sg: ["стул", "стула", "стулу", "стул", "стулом", "стуле"],
      pl: ["стулья", "стульев", "стульям", "стулья", "стульями", "стульях"]
    },
    "дерево": {
      sg: ["дерево", "дерева", "дереву", "дерево", "деревом", "дереве"],
      pl: ["деревья", "деревьев", "деревьям", "деревья", "деревьями", "деревьях"]
    },
    "окно": {
      sg: ["окно", "окна", "окну", "окно", "окном", "окне"],
      pl: ["окна", "окон", "окнам", "окна", "окнами", "окнах"]
    },
    "письмо": {
      sg: ["письмо", "письма", "письму", "письмо", "письмом", "письме"],
      pl: ["письма", "писем", "письмам", "письма", "письмами", "письмах"]
    }
  };

  const IRREGULAR_VERBS = {
    "быть": { present: ["буду", "будешь", "будет", "будем", "будете", "будут"], past: ["был", "была", "было", "были"], imp: "будь / будьте", note: "Future forms (no present tense)" },
    "есть": { present: ["ем", "ешь", "ест", "едим", "едите", "едят"], past: ["ел", "ела", "ело", "ели"], imp: "ешь / ешьте" },
    "пить": { present: ["пью", "пьёшь", "пьёт", "пьём", "пьёте", "пьют"], past: ["пил", "пила", "пило", "пили"], imp: "пей / пейте" },
    "идти": { present: ["иду", "идёшь", "идёт", "идём", "идёте", "идут"], past: ["шёл", "шла", "шло", "шли"], imp: "иди / идите" },
    "ехать": { present: ["еду", "едешь", "едет", "едем", "едете", "едут"], past: ["ехал", "ехала", "ехало", "ехали"], imp: "поезжай / поезжайте" },
    "хотеть": { present: ["хочу", "хочешь", "хочет", "хотим", "хотите", "хотят"], past: ["хотел", "хотела", "хотело", "хотели"], imp: "хоти / хотите" },
    "мочь": { present: ["могу", "можешь", "может", "можем", "можете", "могут"], past: ["мог", "могла", "могло", "могли"], imp: "—" },
    "дать": { present: ["дам", "дашь", "даст", "дадим", "дадите", "дадут"], past: ["дал", "дала", "дало", "дали"], imp: "дай / дайте", note: "Perfective future" },
    "жить": { present: ["живу", "живёшь", "живёт", "живём", "живёте", "живут"], past: ["жил", "жила", "жило", "жили"], imp: "живи / живите" },
    "писать": { present: ["пишу", "пишешь", "пишет", "пишем", "пишете", "пишут"], past: ["писал", "писала", "писало", "писали"], imp: "пиши / пишите" },
    "говорить": { present: ["говорю", "говоришь", "говорит", "говорим", "говорите", "говорят"], past: ["говорил", "говорила", "говорило", "говорили"], imp: "говори / говорите" },
    "видеть": { present: ["вижу", "видишь", "видит", "видим", "видите", "видят"], past: ["видел", "видела", "видело", "видели"], imp: "смотри / смотрите" },
    "любить": { present: ["люблю", "любишь", "любит", "любим", "любите", "любят"], past: ["любил", "любила", "любило", "любили"], imp: "люби / любите" },
    "спать": { present: ["сплю", "спишь", "спит", "спим", "спите", "спят"], past: ["спал", "спала", "спало", "спали"], imp: "спи / спите" },
    "брать": { present: ["беру", "берёшь", "берёт", "берём", "берёте", "берут"], past: ["брал", "брала", "брало", "брали"], imp: "бери / берите" },
    "знать": { present: ["знаю", "знаешь", "знает", "знаем", "знаете", "знают"], past: ["знал", "знала", "знало", "знали"], imp: "знай / знайте" },
    "делать": { present: ["делаю", "делаешь", "делает", "делаем", "делаете", "делают"], past: ["делал", "делала", "делало", "делали"], imp: "делай / делайте" },
    "работать": { present: ["работаю", "работаешь", "работает", "работаем", "работаете", "работают"], past: ["работал", "работала", "работало", "работали"], imp: "работай / работайте" },
    "понимать": { present: ["понимаю", "понимаешь", "понимает", "понимаем", "понимаете", "понимают"], past: ["понимал", "понимала", "понимало", "понимали"], imp: "понимай / понимайте" }
  };

  const CASE_LABELS = [
    "Nominative (кто? что?)",
    "Genitive (кого? чего?)",
    "Dative (кому? чему?)",
    "Accusative (кого? что?)",
    "Instrumental (кем? чем?)",
    "Prepositional (о ком? о чём?)"
  ];

  const PRONOUN_LABELS = ["я", "ты", "он / она", "мы", "вы", "они"];

  function cleanLemma(raw) {
    return String(raw || "").normalize("NFC").replace(/\u0301/g, "").trim().toLowerCase();
  }

  function needsSpellingRuleI(stem) {
    return /[гкхжчшщ]$/.test(stem);
  }

  function isSibilantOrTs(stem) {
    return /[жчшщц]$/.test(stem);
  }

  function detectGender(rawWord) {
    const w = cleanLemma(rawWord);
    if (!w) return "masculine";
    if (INDECLINABLE.has(w)) return w === "кофе" ? "masculine" : "neuter";
    if (NEUTER_MYA.has(w) || /[оеё]$/.test(w)) return "neuter";
    if (MASC_A_EXCEPTIONS.has(w)) return "masculine";
    if (/[ая]$/.test(w)) return "feminine";
    if (w.endsWith("ь")) {
      if (SOFT_SIGN_FEM.has(w) || /(ость|есть|чь|шь|щь|жь)$/.test(w)) return "feminine";
      return "masculine";
    }
    return "masculine";
  }

  function declineNoun(rawWord, opts = {}) {
    const w = cleanLemma(rawWord);
    const gender = opts.gender || detectGender(w);
    const animate = opts.animate ?? ANIMATE_HINTS.has(w);

    if (IRREGULAR_NOUNS[w]) {
      const irr = IRREGULAR_NOUNS[w];
      return {
        word: w,
        gender,
        cases: CASE_LABELS.map((label, i) => ({
          caseName: label,
          singular: irr.sg[i],
          plural: irr.pl[i]
        }))
      };
    }

    if (INDECLINABLE.has(w)) {
      return {
        word: w,
        gender,
        indeclinable: true,
        cases: CASE_LABELS.map(label => ({ caseName: label, singular: w, plural: w }))
      };
    }

    let sg, pl;
    if (gender === "feminine") {
      if (w.endsWith("ия")) {
        const stem = w.slice(0, -1);
        sg = [w, stem + "и", stem + "и", stem + "ю", stem + "ей", stem + "и"];
        pl = [stem + "и", w.slice(0, -2) + "ий", stem + "ям", animate ? w.slice(0, -2) + "ий" : stem + "и", stem + "ями", stem + "ях"];
      } else if (w.endsWith("а")) {
        const stem = w.slice(0, -1);
        const nomPl = stem + (needsSpellingRuleI(stem) ? "и" : "ы");
        const genPl = stem;
        sg = [w, stem + (needsSpellingRuleI(stem) ? "и" : "ы"), stem + "е", stem + "у", stem + (isSibilantOrTs(stem) ? "ей" : "ой"), stem + "е"];
        pl = [nomPl, genPl, stem + "ам", animate ? genPl : nomPl, stem + "ами", stem + "ах"];
      } else if (w.endsWith("я")) {
        const stem = w.slice(0, -1);
        const genPl = stem + "ь";
        sg = [w, stem + "и", stem + "е", stem + "ю", stem + "ей", stem + "е"];
        pl = [stem + "и", genPl, stem + "ям", animate ? genPl : stem + "и", stem + "ями", stem + "ях"];
      } else if (w.endsWith("ь")) {
        const stem = w.slice(0, -1);
        const aEnd = /[жчшщ]$/.test(stem) ? "ам" : "ям";
        sg = [w, stem + "и", stem + "и", w, stem + "ью", stem + "и"];
        pl = [stem + "и", stem + "ей", stem + aEnd, animate ? stem + "ей" : stem + "и", stem + (/[жчшщ]$/.test(stem) ? "ами" : "ями"), stem + (/[жчшщ]$/.test(stem) ? "ах" : "ях")];
      } else {
        sg = [w, w, w, w, w, w];
        pl = [w, w, w, w, w, w];
      }
    } else if (gender === "neuter") {
      if (w.endsWith("ие")) {
        const stem = w.slice(0, -1);
        sg = [w, stem + "я", stem + "ю", w, stem + "ем", stem + "и"];
        pl = [stem + "я", w.slice(0, -2) + "ий", stem + "ям", stem + "я", stem + "ями", stem + "ях"];
      } else if (w.endsWith("е")) {
        const stem = w.slice(0, -1);
        sg = [w, stem + "я", stem + "ю", w, stem + "ем", stem + "е"];
        pl = [stem + "я", stem + "ей", stem + "ям", stem + "я", stem + "ями", stem + "ях"];
      } else {
        const stem = w.slice(0, -1);
        sg = [w, stem + "а", stem + "у", w, stem + "ом", stem + "е"];
        pl = [stem + "а", stem, stem + "ам", stem + "а", stem + "ами", stem + "ах"];
      }
    } else {
      // Masculine
      if (w.endsWith("а") || w.endsWith("я")) {
        const stem = w.slice(0, -1);
        const soft = w.endsWith("я");
        sg = [w, stem + (soft || needsSpellingRuleI(stem) ? "и" : "ы"), stem + "е", stem + (soft ? "ю" : "у"), stem + (soft ? "ей" : "ой"), stem + "е"];
        pl = [stem + (soft || needsSpellingRuleI(stem) ? "и" : "ы"), stem, stem + (soft ? "ям" : "ам"), animate ? stem : stem + (soft || needsSpellingRuleI(stem) ? "и" : "ы"), stem + (soft ? "ями" : "ами"), stem + (soft ? "ях" : "ах")];
      } else if (w.endsWith("ь")) {
        const stem = w.slice(0, -1);
        sg = [w, stem + "я", stem + "ю", animate ? stem + "я" : w, stem + "ем", stem + "е"];
        pl = [stem + "и", stem + "ей", stem + "ям", animate ? stem + "ей" : stem + "и", stem + "ями", stem + "ях"];
      } else if (w.endsWith("й")) {
        const stem = w.slice(0, -1);
        sg = [w, stem + "я", stem + "ю", animate ? stem + "я" : w, stem + "ем", stem + "е"];
        pl = [stem + "и", stem + "ев", stem + "ям", animate ? stem + "ев" : stem + "и", stem + "ями", stem + "ях"];
      } else {
        const stem = w;
        const nomPl = stem + (needsSpellingRuleI(stem) ? "и" : "ы");
        const genPl = stem + (/[жчшщ]$/.test(stem) ? "ей" : isSibilantOrTs(stem) ? "ев" : "ов");
        sg = [w, stem + "а", stem + "у", animate ? stem + "а" : w, stem + (isSibilantOrTs(stem) ? "ем" : "ом"), stem + "е"];
        pl = [nomPl, genPl, stem + "ам", animate ? genPl : nomPl, stem + "ами", stem + "ах"];
      }
    }

    return {
      word: w,
      gender,
      animate,
      cases: CASE_LABELS.map((label, i) => ({
        caseName: label,
        singular: sg[i],
        plural: pl[i]
      }))
    };
  }

  function conjugateVerb(rawVerb) {
    const w = cleanLemma(rawVerb);
    const reflexive = w.endsWith("ся") || w.endsWith("сь");
    const base = reflexive ? w.slice(0, -2) : w;

    if (IRREGULAR_VERBS[base]) {
      const irr = IRREGULAR_VERBS[base];
      const addRef = (form) => !reflexive || form === "—" ? form : (/[аеёиоуыэюяй]$/.test(form) ? form + "сь" : form + "ся");
      return {
        verb: w,
        conjugation: "irregular",
        note: irr.note || null,
        present: PRONOUN_LABELS.map((p, i) => ({ pronoun: p, form: addRef(irr.present[i]) })),
        past: { m: addRef(irr.past[0]), f: addRef(irr.past[1]), n: addRef(irr.past[2]), pl: addRef(irr.past[3]) },
        imperative: irr.imp
      };
    }

    const refSuffix = (form) => !reflexive ? form : (/[аеёиоуыэюяй]$/.test(form) ? form + "сь" : form + "ся");
    let presentForms;
    let conjugation;

    if (base.endsWith("овать") || base.endsWith("евать")) {
      conjugation = "1st (-овать/-евать → -у/-ю)";
      const stem = base.slice(0, -5);
      const u = base.endsWith("овать") ? "у" : "ю";
      presentForms = [stem + u + "ю", stem + u + "ешь", stem + u + "ет", stem + u + "ем", stem + u + "ете", stem + u + "ют"];
    } else if (base.endsWith("ить")) {
      conjugation = "2nd (-ить)";
      const stem = base.slice(0, -3);
      const sibilant = /[жчшщ]$/.test(stem);
      const labial = /[бвмпф]$/.test(stem);
      const firstStem = labial ? stem + "л" : stem;
      const firstEnd = sibilant ? "у" : "ю";
      const thirdPlEnd = sibilant ? "ат" : "ят";
      presentForms = [firstStem + firstEnd, stem + "ишь", stem + "ит", stem + "им", stem + "ите", stem + thirdPlEnd];
    } else if (base.endsWith("ать") || base.endsWith("ять") || base.endsWith("еть")) {
      conjugation = "1st (-ать/-ять/-еть)";
      const stem = base.slice(0, -2);
      presentForms = [stem + "ю", stem + "ешь", stem + "ет", stem + "ем", stem + "ете", stem + "ют"];
    } else {
      conjugation = "1st";
      const stem = base.slice(0, -2);
      presentForms = [stem + "у", stem + "ешь", stem + "ет", stem + "ем", stem + "ете", stem + "ут"];
    }

    const pastStem = base.endsWith("ть") ? base.slice(0, -2) : base;
    const impBase = presentForms[5].slice(0, -2);
    const impSg = /[аеёиоуыэюя]$/.test(impBase) ? impBase + "й" : impBase + "и";

    return {
      verb: w,
      conjugation,
      present: PRONOUN_LABELS.map((p, i) => ({ pronoun: p, form: refSuffix(presentForms[i]) })),
      past: {
        m: refSuffix(pastStem + "л"),
        f: refSuffix(pastStem + "ла"),
        n: refSuffix(pastStem + "ло"),
        pl: refSuffix(pastStem + "ли")
      },
      imperative: `${refSuffix(impSg)} / ${refSuffix(impSg + "те")}`
    };
  }

  function getWordForms(wordObj) {
    if (!wordObj) return null;
    const raw = (wordObj.word || "").split(/[\/,(]/)[0].trim();
    const pos = String(wordObj.pos || "").toLowerCase();
    const firstToken = cleanLemma(raw).split(/\s+/)[0];

    if (pos.includes("verb") || /(ть|ться|ти|чь)$/.test(firstToken)) {
      const conj = conjugateVerb(firstToken);
      return {
        pos: "verb",
        summary: `Verb · ${conj.conjugation}${conj.note ? ` · ${conj.note}` : ""}`,
        columns: ["Pronoun", "Present / Simple Future"],
        rows: conj.present.map(r => [r.pronoun, r.form]),
        extra: `Past: ${conj.past.m} (m) · ${conj.past.f} (f) · ${conj.past.n} (n) · ${conj.past.pl} (pl) | Imperative: ${conj.imperative}`
      };
    }

    if (pos.includes("noun") || (!pos && !/\s/.test(cleanLemma(raw)))) {
      const decl = declineNoun(firstToken);
      return {
        pos: "noun",
        gender: decl.gender,
        summary: `Noun · ${decl.gender}${decl.indeclinable ? " · indeclinable" : decl.animate ? " · animate" : ""}`,
        columns: ["Case", "Singular", "Plural"],
        rows: decl.cases.map(c => [c.caseName, c.singular, c.plural]),
        extra: null
      };
    }

    return {
      pos: pos || "phrase",
      summary: `${wordObj.pos || "Expression"} · CEFR ${wordObj.level || "A1"}`,
      columns: ["Form", "Russian"],
      rows: [
        ["Base / Dictionary", wordObj.accented || wordObj.word],
        ["Example", wordObj.exampleRu || "—"]
      ],
      extra: wordObj.exampleEn ? `Meaning: ${wordObj.exampleEn}` : null
    };
  }

  return {
    CASE_LABELS,
    detectGender,
    declineNoun,
    conjugateVerb,
    getWordForms
  };
});
