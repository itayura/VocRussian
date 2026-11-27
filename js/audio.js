// Privyetik Audio Engine: Neural Clip Playback + Text-to-Speech + Local Shadowing Recorder + Haptics

(function () {
  let audioCtx = null;
  let russianVoice = null;
  let activeClipAudio = null;

  // Local-only Pronunciation Shadowing Recorder state (never uploaded)
  let shadowRecorder = null;
  let shadowStream = null;
  let shadowChunks = [];
  let shadowBlobUrl = null;
  let isShadowRecording = false;

  function getAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function loadRussianVoice() {
    if (typeof speechSynthesis === "undefined") return;
    const voices = speechSynthesis.getVoices();
    russianVoice = voices.find(v => v.lang === "ru-RU" || v.lang.startsWith("ru")) || null;
  }

  if (typeof speechSynthesis !== "undefined") {
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = loadRussianVoice;
    }
    loadRussianVoice();
  }

  function getClipUrl(wordId) {
    if (!wordId || typeof window === "undefined" || !window.audioAssetManifest) return null;
    const manifest = window.audioAssetManifest;
    const file = manifest.clips && manifest.clips[wordId];
    if (!file) return null;
    const base = String(manifest.basePath || "").replace(/\/+$/, "");
    return base ? `${base}/${file}` : file;
  }

  function speakWithTTS(text, rate = 1.0) {
    if (typeof speechSynthesis === "undefined") {
      console.warn("Speech Synthesis is not supported in this browser.");
      return;
    }
    speechSynthesis.cancel();
    const cleanText = String(text || "").replace(/\u0301/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "ru-RU";
    utterance.rate = rate;

    if (russianVoice) {
      utterance.voice = russianVoice;
    } else {
      loadRussianVoice();
      if (russianVoice) utterance.voice = russianVoice;
    }
    speechSynthesis.speak(utterance);
  }

  const AudioEngine = {
    getAudioSource: function (wordId) {
      return getClipUrl(wordId) ? "neural" : "tts";
    },

    // --- NEURAL AUDIO FIRST, WITH SMOOTH TTS FALLBACK ---
    speak: function (text, rate = 1.0, wordId = null) {
      if (activeClipAudio) {
        try {
          activeClipAudio.pause();
          activeClipAudio.currentTime = 0;
        } catch {}
        activeClipAudio = null;
      }

      const clipUrl = getClipUrl(wordId);
      if (clipUrl && typeof Audio !== "undefined") {
        try {
          if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
          const clip = new Audio(clipUrl);
          clip.playbackRate = rate;
          clip.onerror = () => speakWithTTS(text, rate);
          activeClipAudio = clip;
          const playPromise = clip.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => speakWithTTS(text, rate));
          }
          return;
        } catch {
          // Fall back cleanly to TTS
        }
      }

      speakWithTTS(text, rate);
    },

    // --- LOCAL-ONLY PRONUNCIATION SHADOWING LOOP ---
    isShadowSupported: function () {
      return typeof navigator !== "undefined"
        && Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
        && typeof MediaRecorder !== "undefined";
    },

    hasShadowRecording: function () {
      return Boolean(shadowBlobUrl);
    },

    isRecordingShadow: function () {
      return isShadowRecording;
    },

    startShadowRecording: async function () {
      if (!this.isShadowSupported()) {
        throw new Error("Audio recording is not supported in this browser.");
      }
      if (isShadowRecording) return;
      if (shadowBlobUrl) {
        URL.revokeObjectURL(shadowBlobUrl);
        shadowBlobUrl = null;
      }
      shadowChunks = [];
      shadowStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      shadowRecorder = new MediaRecorder(shadowStream);
      shadowRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) shadowChunks.push(event.data);
      };
      shadowRecorder.start();
      isShadowRecording = true;
    },

    stopShadowRecording: function () {
      return new Promise((resolve) => {
        if (!shadowRecorder || !isShadowRecording) {
          isShadowRecording = false;
          resolve(shadowBlobUrl);
          return;
        }
        shadowRecorder.onstop = () => {
          const blob = new Blob(shadowChunks, { type: shadowRecorder.mimeType || "audio/webm" });
          shadowBlobUrl = URL.createObjectURL(blob);
          if (shadowStream) {
            shadowStream.getTracks().forEach(t => t.stop());
            shadowStream = null;
          }
          isShadowRecording = false;
          resolve(shadowBlobUrl);
        };
        shadowRecorder.stop();
      });
    },

    playShadowRecording: function () {
      if (!shadowBlobUrl) return Promise.resolve(false);
      return new Promise((resolve) => {
        const audio = new Audio(shadowBlobUrl);
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
        audio.play().catch(() => resolve(false));
      });
    },

    // Subtle mobile tactile feedback gated by animations setting
    haptic: function (type = "tap") {
      try {
        if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
        if (window.SRS && window.SRS.getSetting("animationsEnabled", true) === false) return;
        if (type === "success") navigator.vibrate([12, 24, 18]);
        else if (type === "error") navigator.vibrate([35, 30, 35]);
        else navigator.vibrate(10);
      } catch {}
    },

    // --- SYNTHESIZED SOUND EFFECTS ---
    playSuccess: function () {
      this.haptic("success");
      try {
        const ctx = getAudioContext();
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(659.25, now);
        gain1.gain.setValueAtTime(0, now);
        gain1.gain.linearRampToValueAtTime(0.15, now + 0.05);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.25);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(880.00, now + 0.08);
        gain2.gain.setValueAtTime(0, now + 0.08);
        gain2.gain.linearRampToValueAtTime(0.15, now + 0.13);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.08);
        osc2.stop(now + 0.4);
      } catch (e) {
        console.warn("Failed to play success sound: ", e);
      }
    },

    playError: function () {
      this.haptic("error");
      try {
        const ctx = getAudioContext();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(130.81, now);
        osc.frequency.linearRampToValueAtTime(85.00, now + 0.3);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      } catch (e) {
        console.warn("Failed to play error sound: ", e);
      }
    },

    playFlip: function () {
      try {
        const ctx = getAudioContext();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(150.00, now);
        osc.frequency.exponentialRampToValueAtTime(350.00, now + 0.08);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      } catch (e) {
        console.warn("Failed to play flip sound: ", e);
      }
    },

    playLevelUp: function () {
      try {
        const ctx = getAudioContext();
        const now = ctx.currentTime;
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
        const noteDuration = 0.08;
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * noteDuration);
          gain.gain.setValueAtTime(0, now + idx * noteDuration);
          gain.gain.linearRampToValueAtTime(0.12, now + idx * noteDuration + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * noteDuration + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * noteDuration);
          osc.stop(now + idx * noteDuration + 0.25);
        });
      } catch (e) {
        console.warn("Failed to play level-up fanfare: ", e);
      }
    }
  };

  window.AudioEngine = AudioEngine;
})();
