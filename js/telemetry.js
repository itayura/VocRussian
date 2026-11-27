/* Privacy-safe product & learning funnel telemetry. No PII or learner content leaves the device. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PrivyetikTelemetry = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const ALLOWED_KEYS = new Set([
    "mode", "level", "count", "durationSec", "source", "outcome",
    "unitId", "topicId", "scenario", "lang", "score", "recovered"
  ]);
  const BLOCKED_KEYS = new Set([
    "word", "words", "sentence", "sentences", "email", "text",
    "answer", "answers", "deckName", "userMessage", "transcript"
  ]);
  const sessionDedupe = new Set();

  function sanitizeParams(params) {
    if (!params || typeof params !== "object") return {};
    const safe = {};
    for (const [key, val] of Object.entries(params)) {
      if (BLOCKED_KEYS.has(key) || !ALLOWED_KEYS.has(key)) continue;
      if (typeof val === "number" && Number.isFinite(val)) {
        safe[key] = val;
      } else if (typeof val === "boolean") {
        safe[key] = val;
      } else if (typeof val === "string") {
        safe[key] = val.slice(0, 64);
      }
    }
    return safe;
  }

  function track(eventName, params = {}, dedupeKey = null) {
    if (!eventName || typeof eventName !== "string") return false;
    if (dedupeKey) {
      const token = `${eventName}:${dedupeKey}`;
      if (sessionDedupe.has(token)) return false;
      sessionDedupe.add(token);
    }
    const safeParams = sanitizeParams(params);
    try {
      if (typeof globalThis !== "undefined" && typeof globalThis.gtag === "function") {
        globalThis.gtag("event", eventName, safeParams);
      }
    } catch {
      // Telemetry failures must never disrupt learning flows
    }
    return safeParams;
  }

  function resetSessionDedupe() {
    sessionDedupe.clear();
  }

  return {
    ALLOWED_KEYS,
    BLOCKED_KEYS,
    sanitizeParams,
    track,
    resetSessionDedupe,
    trackSessionComplete: (mode, count, durationSec, dedupeKey) =>
      track("study_session_completed", { mode, count, durationSec, outcome: "completed" }, dedupeKey),
    trackMissionComplete: (count, dedupeKey) =>
      track("daily_mission_completed", { count, outcome: "completed" }, dedupeKey),
    trackDrillComplete: (mode, score, count) =>
      track("micro_drill_completed", { mode, score, count, outcome: "completed" }),
    trackRoleplayComplete: (scenario, level, count) =>
      track("roleplay_completed", { scenario, level, count, outcome: "completed" }),
    trackStoryComplete: (unitId, level, score) =>
      track("story_completed", { unitId, level, score, outcome: "completed" }),
    trackTextImport: (count) =>
      track("russian_text_imported", { count, source: "text_importer" })
  };
});
