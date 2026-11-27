/* Canonical Russian taxonomy (normalizing 678 expanded categories) and 12-unit Guided A1-B1 Curriculum. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GuidedCurriculum = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const CANONICAL_TOPICS = [
    "Greetings & Basics",
    "People & Family",
    "Food & Dining",
    "Home & Living",
    "Travel & Transport",
    "City & Places",
    "Time & Calendar",
    "Work & Study",
    "Shopping & Money",
    "Health & Body",
    "Nature & Weather",
    "Emotions & Personality",
    "Actions & Daily Life",
    "Communication & Speech",
    "Adjectives & Descriptions",
    "Connectors & Grammar",
    "Culture & Media",
    "Technology & Science",
    "Business & Law",
    "Sports & Hobbies",
    "Society & Politics",
    "Clothing & Appearance",
    "Numbers & Quantity",
    "General"
  ];

  const TOPIC_RULES = [
    [/greet|hello|polite|farewell|basic|phrase|introduc|welcome|courtesy|привет|вежлив/i, "Greetings & Basics"],
    [/family|people|person|friend|relationship|parent|child|human|pronoun|люди|семья|человек/i, "People & Family"],
    [/food|drink|eat|cook|kitchen|fruit|veget|meat|meal|cafe|restaurant|sweet|еда|кухн|напит/i, "Food & Dining"],
    [/home|house|room|furnitur|apart|clean|sleep|bed|living|жиль|дом|мебел/i, "Home & Living"],
    [/travel|transport|train|car|bus|airport|flight|ticket|road|motion|trip|vehicle|путешеств|транспорт|дорог/i, "Travel & Transport"],
    [/city|place|build|street|bank|hotel|park|map|direction|country|nation|geograph|город|мест|стран/i, "City & Places"],
    [/time|date|day|month|year|hour|week|season|clock|calendar|schedule|often|врем|календар/i, "Time & Calendar"],
    [/work|job|office|school|study|universit|learn|teach|educat|profession|career|уч[её]б|работ|школ|професс/i, "Work & Study"],
    [/shop|money|price|buy|sell|pay|store|market|cost|bank|financ|магазин|покуп|деньг|цен/i, "Shopping & Money"],
    [/health|body|medic|doctor|ill|sick|pain|hospital|head|hand|face|feel|здоров|болезн|медиц/i, "Health & Body"],
    [/natur|weather|rain|sun|snow|animal|plant|tree|sea|river|earth|sky|climat|погод|животн|растен|природ/i, "Nature & Weather"],
    [/emot|feel|happy|sad|love|fear|angry|mood|personal|mind|think|psych|внутренний мир|чувств|эмоц/i, "Emotions & Personality"],
    [/cloth|wear|shirt|shoe|dress|coat|color|colour|appear|look|одежд|внешн/i, "Clothing & Appearance"],
    [/number|count|quant|size|measur|math|much|many|few|мер|числ|колич/i, "Numbers & Quantity"],
    [/talk|speak|say|ask|answer|communicat|letter|word|language|write|read|общен|реч|язык/i, "Communication & Speech"],
    [/tech|comput|internet|phone|science|space|data|engin|dig|техник|наук|компьют/i, "Technology & Science"],
    [/busin|law|legal|court|rule|contract|compan|econom|trade|бизнес|прав|закон|эконом/i, "Business & Law"],
    [/sport|game|hobby|music|play|swim|run|exercis|свободное время|спорт|отдых|хобби/i, "Sports & Hobbies"],
    [/cultur|art|book|film|movie|theater|histor|religion|holiday|культур|искусств|праздник/i, "Culture & Media"],
    [/societ|polit|govern|state|war|peace|public|news|media|политик|обществ|государств/i, "Society & Politics"],
    [/adj|describ|qualit|good|bad|big|small|fast|slow|shape|mater|описан|качеств/i, "Adjectives & Descriptions"],
    [/conj|prep|particl|adverb|gramm|modal|question|граммат|союз|предлог/i, "Connectors & Grammar"],
    [/verb|action|daily|routin|do|make|go|take|give|move|действ|движен/i, "Actions & Daily Life"]
  ];

  function normalizeCategory(rawCategory) {
    const clean = String(rawCategory || "").replace(/^[A-C][1-2]\s*[-–:]\s*/i, "").trim();
    if (!clean) return "General";
    for (const [pattern, topic] of TOPIC_RULES) {
      if (pattern.test(clean)) return topic;
    }
    return "General";
  }

  const UNITS = [
    {
      id: "unit_1", number: 1, level: "A1", icon: "👋",
      title: "First Words & Greetings",
      description: "Say hello, thank people, and ask simple questions.",
      wordIds: ["v_1", "v_2", "v_3", "v_4", "v_5", "v_6", "v_7", "v_8", "v_9", "v_10"],
      grammarTopicIds: ["nominative_case"],
      storyId: "story_morning_coffee",
      challengeId: "introductions"
    },
    {
      id: "unit_2", number: 2, level: "A1", icon: "🏡",
      title: "People, Pronouns & Places",
      description: "Introduce yourself and talk about home and family.",
      wordIds: ["v_11", "v_12", "v_13", "v_14", "v_15", "v_16", "v_17", "v_18", "v_19", "v_20"],
      grammarTopicIds: ["noun_plurals", "prepositional_case"],
      storyId: "story_new_neighbor",
      challengeId: null
    },
    {
      id: "unit_3", number: 3, level: "A1", icon: "🍲",
      title: "Food, Drinks & Shopping",
      description: "Order coffee, ask for bread, and say what is missing.",
      wordIds: ["v_21", "v_22", "v_23", "v_24", "v_25", "v_26", "v_27", "v_28", "v_29", "v_30"],
      grammarTopicIds: ["accusative_case", "genitive_case"],
      storyId: "story_family_dinner",
      challengeId: "cafe"
    },
    {
      id: "unit_4", number: 4, level: "A1", icon: "🚇",
      title: "Getting Around Town",
      description: "Ask directions, navigate the metro, and catch your train.",
      wordIds: ["v_31", "v_32", "v_33", "v_34", "v_35", "v_36", "v_37", "v_38", "v_39", "v_40"],
      grammarTopicIds: ["verb_conjugations", "imperatives"],
      storyId: "story_lost_in_city",
      challengeId: "train"
    },
    {
      id: "unit_5", number: 5, level: "A1", icon: "☀️",
      title: "Time, Weather & Plans",
      description: "Talk about yesterday, tomorrow, and weekend plans.",
      wordIds: ["v_41", "v_42", "v_43", "v_44", "v_45", "v_46", "v_47", "v_48", "v_49", "v_50"],
      grammarTopicIds: ["past_tense", "time_expressions"],
      storyId: "story_weather_plans",
      challengeId: null
    },
    {
      id: "unit_6", number: 6, level: "A2", icon: "📚",
      title: "Gifts, Interests & Dative",
      description: "Express likes ('мне нравится') and give things to others.",
      wordIds: ["v_51", "v_52", "v_53", "v_54", "v_55", "v_56", "v_57", "v_58", "v_59", "v_60"],
      grammarTopicIds: ["dative_case", "adjectives_declension"],
      storyId: "story_bookshop",
      challengeId: null
    },
    {
      id: "unit_7", number: 7, level: "A2", icon: "🩺",
      title: "Health & Everyday Needs",
      description: "Describe how you feel and count days and items.",
      wordIds: ["v_61", "v_62", "v_63", "v_64", "v_65", "v_66", "v_67", "v_68", "v_69", "v_70"],
      grammarTopicIds: ["numerals_agreement", "impersonal_sentences"],
      storyId: "story_doctor_visit",
      challengeId: null
    },
    {
      id: "unit_8", number: 8, level: "A2", icon: "🚄",
      title: "Travel & Verbs of Motion",
      description: "Distinguish walking vs. riding and one-way vs. round-trip travel.",
      wordIds: ["v_71", "v_72", "v_73", "v_74", "v_75", "v_76", "v_77", "v_78", "v_79", "v_80"],
      grammarTopicIds: ["verbs_of_motion", "future_tense"],
      storyId: "story_train_kazan",
      challengeId: null
    },
    {
      id: "unit_9", number: 9, level: "B1", icon: "🎸",
      title: "Habits & Verb Aspects",
      description: "Contrast ongoing habits with completed results.",
      wordIds: ["v_81", "v_82", "v_83", "v_84", "v_85", "v_86", "v_87", "v_88", "v_89", "v_90"],
      grammarTopicIds: ["verb_aspects", "instrumental_case"],
      storyId: "story_new_hobby",
      challengeId: null
    },
    {
      id: "unit_10", number: 10, level: "B1", icon: "💻",
      title: "Work, Projects & Reflexives",
      description: "Discuss goals, remote work, and reflexive verbs.",
      wordIds: ["v_91", "v_92", "v_93", "v_94", "v_95", "v_96", "v_97", "v_98", "v_99", "v_100"],
      grammarTopicIds: ["reflexive_verbs", "pronouns_declension"],
      storyId: "story_remote_work",
      challengeId: null
    },
    {
      id: "unit_11", number: 11, level: "B1", icon: "🫖",
      title: "Culture, Comparisons & Clauses",
      description: "Connect ideas naturally with который and comparatives.",
      wordIds: ["v_101", "v_102", "v_103", "v_104", "v_105", "v_106", "v_107", "v_108", "v_109", "v_110"],
      grammarTopicIds: ["relative_clauses_conjunctions", "comparatives_superlatives"],
      storyId: "story_night_trains_culture",
      challengeId: null
    },
    {
      id: "unit_12", number: 12, level: "B1", icon: "☂️",
      title: "Hypotheticals & Nuanced Motion",
      description: "Express 'if I had...' wishes and prefixed motion verbs.",
      wordIds: ["v_111", "v_112", "v_113", "v_114", "v_115", "v_116", "v_117", "v_118", "v_119", "v_120"],
      grammarTopicIds: ["subjunctive_conditional", "prefixed_motion_verbs", "participles_gerunds"],
      storyId: "story_unexpected_rain",
      challengeId: null
    }
  ];

  function getUnitProgress(unit, cardProgress = {}, grammarProgress = {}, completedStories = {}) {
    if (!unit) return { percent: 0, wordsMastered: 0, wordsTotal: 0, grammarMastered: 0, storyDone: false };
    const wordsTotal = unit.wordIds.length;
    let wordsSeen = 0;
    for (const id of unit.wordIds) {
      const p = cardProgress[id];
      if (p && ((p.correctCount || 0) >= 1 || (p.box || 1) >= 2)) wordsSeen++;
    }

    const grammarTotal = unit.grammarTopicIds.length || 1;
    let grammarDone = 0;
    for (const topicId of unit.grammarTopicIds) {
      const hasScore = Object.entries(grammarProgress || {}).some(([k, v]) =>
        (k === topicId || k.startsWith(topicId + "_")) && (v?.totalCorrect || v?.attempts?.length || v?.lessonCompleted)
      );
      if (hasScore) grammarDone++;
    }

    const storyDone = Boolean(completedStories && unit.storyId && completedStories[unit.storyId]);
    const wordScore = wordsTotal > 0 ? wordsSeen / wordsTotal : 1;
    const grammarScore = grammarDone / grammarTotal;
    const storyScore = unit.storyId ? (storyDone ? 1 : 0) : 1;
    const percent = Math.round((wordScore * 0.5 + grammarScore * 0.3 + storyScore * 0.2) * 100);

    return {
      percent,
      wordsMastered: wordsSeen,
      wordsTotal,
      grammarMastered: grammarDone,
      grammarTotal: unit.grammarTopicIds.length,
      storyDone
    };
  }

  function getRecommendedUnit(cardProgress = {}, grammarProgress = {}, completedStories = {}, targetLevel = null) {
    const candidates = targetLevel ? UNITS.filter(u => u.level === targetLevel) : UNITS;
    const list = candidates.length ? candidates : UNITS;
    for (const unit of list) {
      if (getUnitProgress(unit, cardProgress, grammarProgress, completedStories).percent < 80) {
        return unit;
      }
    }
    return list[list.length - 1];
  }

  return {
    CANONICAL_TOPICS,
    UNITS,
    normalizeCategory,
    getUnitProgress,
    getRecommendedUnit
  };
});
