/* Multi-language UI localization (en, he RTL, es, fr) + 120 offline Hebrew core translations. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PrivyetikI18n = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const STRINGS = {
    en: {
      nav_landing: "Welcome",
      nav_dashboard: "Dashboard",
      nav_study: "Study",
      nav_dictionary: "Dictionary",
      nav_grammar: "Grammar",
      nav_sync: "Account",
      nav_stats: "Stats",
      nav_alphabet: "Alphabet",
      nav_settings: "Settings",
      nav_more: "More",
      dash_eyebrow: "YOUR DAILY RUSSIAN",
      dash_subtitle: "A little practice. A little closer to fluent.",
      dash_due_label: "Cards Due",
      dash_streak_label: "Day Streak",
      dash_xp_label: "Total XP",
      study_title: "How will you practice?",
      study_subtitle: "Pick a mode and make a little progress today.",
      dict_title: "Russian Dictionary",
      stats_title: "Learning Stats",
      settings_title: "Settings",
      focus_mode: "Focus"
    },
    he: {
      nav_landing: "ברוכים הבאים",
      nav_dashboard: "לוח בקרה",
      nav_study: "תרגול",
      nav_dictionary: "מילון",
      nav_grammar: "דקדוק",
      nav_sync: "חשבון",
      nav_stats: "סטטיסטיקה",
      nav_alphabet: "אלפבית",
      nav_settings: "הגדרות",
      nav_more: "עוד",
      dash_eyebrow: "הרוסית היומית שלך",
      dash_subtitle: "קצת תרגול בכל יום. צעד נוסף לשליטה בשפה.",
      dash_due_label: "כרטיסיות לחזרה",
      dash_streak_label: "רצף ימים",
      dash_xp_label: "נקודות XP",
      study_title: "איך תרצו לתרגל?",
      study_subtitle: "בחרו מצב תרגול והתקדמו היום.",
      dict_title: "מילון רוסית",
      stats_title: "סטטיסטיקת למידה",
      settings_title: "הגדרות",
      focus_mode: "מצב מיקוד"
    },
    es: {
      nav_landing: "Inicio",
      nav_dashboard: "Panel",
      nav_study: "Estudiar",
      nav_dictionary: "Diccionario",
      nav_grammar: "Gramática",
      nav_sync: "Cuenta",
      nav_stats: "Estadísticas",
      nav_alphabet: "Alfabeto",
      nav_settings: "Ajustes",
      nav_more: "Más",
      dash_eyebrow: "TU RUSO DIARIO",
      dash_subtitle: "Un poco de práctica. Un paso más hacia la fluidez.",
      dash_due_label: "Tarjetas pendientes",
      dash_streak_label: "Racha de días",
      dash_xp_label: "XP Total",
      study_title: "¿Cómo quieres practicar?",
      study_subtitle: "Elige un modo y avanza un poco hoy.",
      dict_title: "Diccionario de ruso",
      stats_title: "Estadísticas",
      settings_title: "Ajustes",
      focus_mode: "Enfoque"
    },
    fr: {
      nav_landing: "Accueil",
      nav_dashboard: "Tableau de bord",
      nav_study: "Étudier",
      nav_dictionary: "Dictionnaire",
      nav_grammar: "Grammaire",
      nav_sync: "Compte",
      nav_stats: "Statistiques",
      nav_alphabet: "Alphabet",
      nav_settings: "Paramètres",
      nav_more: "Plus",
      dash_eyebrow: "VOTRE RUSSE QUOTIDIEN",
      dash_subtitle: "Un peu de pratique chaque jour pour progresser.",
      dash_due_label: "Cartes à revoir",
      dash_streak_label: "Série de jours",
      dash_xp_label: "XP Total",
      study_title: "Comment voulez-vous pratiquer ?",
      study_subtitle: "Choisissez un mode et progressez aujourd'hui.",
      dict_title: "Dictionnaire russe",
      stats_title: "Statistiques",
      settings_title: "Paramètres",
      focus_mode: "Mode focus"
    }
  };

  const HEBREW_CORE_TRANSLATIONS = {
    v_1: "שלום (לא רשמי)",
    v_2: "שלום (רשמי / רבים)",
    v_3: "תודה",
    v_4: "בבקשה / על לא דבר",
    v_5: "כן",
    v_6: "לא",
    v_7: "להתראות (רשמי)",
    v_8: "ביי (לא רשמי)",
    v_9: "טוב / בסדר",
    v_10: "רע / לא טוב",
    v_11: "סליחה / סלח לי",
    v_12: "אני",
    v_13: "אתה / את",
    v_14: "הוא",
    v_15: "היא",
    v_16: "אנחנו",
    v_17: "אתם / אתן (רשמי)",
    v_18: "הם / הן",
    v_19: "מי",
    v_20: "מה / ש...",
    v_21: "איפה",
    v_22: "מתי",
    v_23: "למה",
    v_24: "איך",
    v_25: "אדם / בן אדם",
    v_26: "חבר",
    v_27: "משפחה",
    v_28: "בית",
    v_29: "עיר",
    v_30: "מדינה / ארץ",
    v_31: "עבודה",
    v_32: "ספר",
    v_33: "מים",
    v_34: "אוכל",
    v_35: "יום",
    v_36: "זמן",
    v_37: "להיות",
    v_38: "ללכת (ברגל)",
    v_39: "לנסוע (בכלי תחבורה)",
    v_40: "לעשות / להכין",
    v_41: "לדבר / לומר",
    v_42: "לדעת",
    v_43: "לחשוב",
    v_44: "לרצות",
    v_45: "לראות",
    v_46: "לשמוע",
    v_47: "לקרוא",
    v_48: "לכתוב",
    v_49: "להבין",
    v_50: "לעבוד",
    v_51: "לאהוב",
    v_52: "לחיות / לגור",
    v_53: "חדש",
    v_54: "ישן / זקן",
    v_55: "טוב",
    v_56: "רע",
    v_57: "גדול",
    v_58: "קטן",
    v_59: "יפה",
    v_60: "מהיר",
    v_61: "איטי",
    v_62: "יקר",
    v_63: "זול",
    v_64: "קר",
    v_65: "חם",
    v_66: "קשה",
    v_67: "קל",
    v_68: "שדה תעופה",
    v_69: "כרטיס",
    v_70: "מלון",
    v_71: "מסעדה",
    v_72: "תפריט",
    v_73: "חשבון",
    v_74: "חנות",
    v_75: "כמה זה עולה?",
    v_76: "הצילו! / תעזרו לי",
    v_77: "איפה נמצא...?",
    v_78: "אחד",
    v_79: "שתיים",
    v_80: "שלוש",
    v_81: "ארבע",
    v_82: "חמש",
    v_83: "עשר",
    v_84: "מאה",
    v_85: "היום",
    v_86: "אתמול",
    v_87: "מחר",
    v_88: "שעה",
    v_89: "שבוע",
    v_90: "חודש / ירח",
    v_91: "מה שלומך?",
    v_92: "איך קוראים לך? (רשמי)",
    v_93: "נעים מאוד",
    v_94: "אני לא מבין / מבינה",
    v_95: "האם אתם מדברים אנגלית?",
    v_96: "איפה השירותים?",
    v_97: "אהבה",
    v_98: "אושר",
    v_99: "שמש",
    v_100: "מזג אוויר",
    v_101: "חכם",
    v_102: "עצוב",
    v_103: "שמח / מאושר",
    v_104: "טעים",
    v_105: "לחם",
    v_106: "תה",
    v_107: "קפה",
    v_108: "חלב",
    v_109: "חלון",
    v_110: "דלת",
    v_111: "מכונית",
    v_112: "דרך / כביש",
    v_113: "שם",
    v_114: "לדבר רוסית",
    v_115: "יום טוב!",
    v_116: "להבין רוסית",
    v_117: "כמה זה עולה?",
    v_118: "איפה המטרו?",
    v_119: "אני לא יודע / יודעת",
    v_120: "בהצלחה!"
  };

  function isRtlLanguage(lang) {
    return lang === "he" || lang === "ar";
  }

  function t(key, lang = "en") {
    const dict = STRINGS[lang] || STRINGS.en;
    return dict[key] || STRINGS.en[key] || key;
  }

  function getOfflineTranslation(wordId, lang) {
    if (lang === "he" && wordId && HEBREW_CORE_TRANSLATIONS[wordId]) {
      return HEBREW_CORE_TRANSLATIONS[wordId];
    }
    return null;
  }

  const NAV_KEYS = [
    ["nav-btn-landing", "nav_landing"],
    ["nav-btn-dashboard", "nav_dashboard"],
    ["nav-btn-study", "nav_study"],
    ["nav-btn-dictionary", "nav_dictionary"],
    ["nav-btn-grammar", "nav_grammar"],
    ["nav-btn-sync", "nav_sync"],
    ["nav-btn-stats", "nav_stats"],
    ["nav-btn-alphabet", "nav_alphabet"],
    ["nav-btn-settings", "nav_settings"],
    ["mobile-more-btn", "nav_more"]
  ];

  function applyLanguage(lang = "en", doc = typeof document !== "undefined" ? document : null) {
    const normalized = STRINGS[lang] ? lang : "en";
    if (!doc || !doc.documentElement) return normalized;
    doc.documentElement.lang = normalized;
    doc.documentElement.dir = isRtlLanguage(normalized) ? "rtl" : "ltr";

    for (const [btnId, key] of NAV_KEYS) {
      const span = doc.querySelector(`#${btnId} span`);
      if (span) span.textContent = t(key, normalized);
    }

    doc.querySelectorAll("[data-i18n]").forEach(node => {
      const key = node.getAttribute("data-i18n");
      if (key) node.textContent = t(key, normalized);
    });
    return normalized;
  }

  return {
    STRINGS,
    HEBREW_CORE_TRANSLATIONS,
    isRtlLanguage,
    t,
    getOfflineTranslation,
    applyLanguage
  };
});
