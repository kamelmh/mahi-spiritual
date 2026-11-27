/**
 * Quran Audio Repetition Engine
 * Advanced memorization-focused audio system with:
 * - Verse-range loop controls (A→B)
 * - Variable repetition patterns (3-7-10 with auto-advance)
 * - Gap-fill mode (pause for user recitation)
 * - Shadow recitation (delayed echo)
 * - Speed gradient (gradually increasing speed)
 * - Sleep/background continuous mode
 * - Multiple renowned qari support
 * 
 * Audio sources: everyayah.com (per-ayah), mp3quran.net CDN (per-surah)
 */
const QuranAudioEngine = (() => {
  'use strict';

  // ─── Reciters ─────────────────────────────────────────────────
  const RECITERS = {
    alafasy: {
      id: 'alafasy',
      name: 'Mishary Rashid Alafasy',
      shortName: 'Alafasy',
      ayahBase: 'https://everyayah.com/data/Alafasy_128kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1',
      quality: 'high',
    },
      basit: {
      id: 'basit',
      name: 'Abdul Basit Abdul Samad (Murattal)',
      shortName: 'Abdul Basit',
      ayahBase: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3',
      quality: 'high',
    },
    muaiqly: {
      id: 'muaiqly',
      name: 'Maher Al Muaiqly',
      shortName: 'Muaiqly',
      ayahBase: 'https://everyayah.com/data/MaherAlMuaiqly128kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1',
      quality: 'high',
    },
    minshawi: {
      id: 'minshawi',
      name: 'Muhammad Siddiq Al-Minshawi',
      shortName: 'Minshawi',
      ayahBase: 'https://everyayah.com/data/Minshawy_Murattal_128kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1',
      quality: 'medium',
    },
    husary: {
      id: 'husary',
      name: 'Mahmoud Khalil Al-Husary',
      shortName: 'Husary',
      ayahBase: 'https://everyayah.com/data/Husary_128kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1',
      quality: 'medium',
    },
    ajmee: {
      id: 'ajmee',
      name: 'Saad Al-Ghamdi',
      shortName: 'Al-Ghamdi',
      ayahBase: 'https://everyayah.com/data/Ghamadi_40kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1',
      quality: 'high',
    },
    radwaan: {
      id: 'radwaan',
      name: 'Muhammad Jibreel',
      shortName: 'Jibreel',
      ayahBase: 'https://everyayah.com/data/Muhammad_Jibreel_128kbps',
      surahBase: 'https://cdn.mp3quran.net/audio/muhammad-jibreel/r1',
      quality: 'high',
    },
    hafsan_asim: {
      id: 'hafsan_asim',
      name: 'Maher Al Muaiqly (Hafs an Asim)',
      shortName: 'Muaiqly',
      surahBase: 'https://server11.mp3quran.net/maher',
      quality: 'high',
    },
  };

  // ─── Audio URL Builders ───────────────────────────────────────
  function getAyahAudioUrl(surah, ayah, reciterId = 'alafasy') {
    const reciter = RECITERS[reciterId] || RECITERS.alafasy;
    const s = String(surah).padStart(3, '0');
    const a = String(ayah).padStart(3, '0');
    return `${reciter.ayahBase}/${s}${a}.mp3`;
  }

  function getSurahAudioUrl(surah, reciterId = 'alafasy') {
    const reciter = RECITERS[reciterId] || RECITERS.alafasy;
    const s = String(surah).padStart(3, '0');
    return `${reciter.surahBase}/${s}.mp3`;
  }

  // ─── State ────────────────────────────────────────────────────
  const STORAGE_KEY = 'quran-audio-engine';

  let state = {
    // Playback
    currentSurah: 1,
    currentAyah: 1,
    isPlaying: false,
    volume: 0.8,
    playbackRate: 1.0,
    reciter: 'alafasy',

    // Range loop
    rangeStart: 1,
    rangeEnd: null, // null = end of surah
    rangeActive: false,

    // Repetition
    repeatPattern: [3], // e.g. [3, 7, 10] = 3x, then 7x, then 10x
    currentRepeatCount: 0,
    currentPatternIndex: 0,
    totalRepeatsForCurrent: 3,

    // Gap-fill
    gapFillEnabled: false,
    gapFillDuration: 3, // seconds of silence after each ayah

    // Shadow recitation
    shadowEnabled: false,
    shadowDelay: 2, // seconds delay before playback starts

    // Speed gradient
    speedGradientEnabled: false,
    speedGradientStart: 0.75,
    speedGradientEnd: 1.25,
    speedGradientStep: 0.05,
    speedGradientInterval: 5, // ayahs between speed increases
    speedGradientAyahCount: 0,

    // Sleep mode
    sleepMode: false,
    sleepModeSurah: 1,
    sleepModeDuration: 30, // minutes
    sleepModeEndTime: null,

    // Session stats
    totalAyahsPlayed: 0,
    sessionStartTime: null,
  };

  let audio = null;
  let gapTimer = null;
  let sleepTimer = null;
  let onAyahChange = null;
  let onStateChange = null;
  let onSessionEnd = null;

  // ─── Persistence ──────────────────────────────────────────────
  function save() {
    try {
      const toSave = { ...state };
      delete toSave.sessionStartTime;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (_) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state = { ...state, ...JSON.parse(raw) };
      // A reload never resumes audio; never restore a stale "playing" flag.
      state.isPlaying = false;
    } catch (_) {}
  }

  // ─── Audio Engine ─────────────────────────────────────────────
  function initAudio() {
    if (audio) return;
    audio = new Audio();
    audio.preload = 'auto';
    audio.volume = state.volume;

    audio.addEventListener('ended', onAudioEnded);
    audio.addEventListener('error', onAudioError);
    audio.addEventListener('timeupdate', onTimeUpdate);
  }

  function onAudioEnded() {
    if (state.gapFillEnabled) {
      startGapTimer();
    } else {
      handleAyahComplete();
    }
  }

  function onAudioError() {
    // Try next reciter as fallback
    const reciterIds = Object.keys(RECITERS);
    const currentIdx = reciterIds.indexOf(state.reciter);
    const nextIdx = (currentIdx + 1) % reciterIds.length;
    if (nextIdx !== currentIdx) {
      state.reciter = reciterIds[nextIdx];
      playCurrentAyah();
    } else {
      state.isPlaying = false;
      notifyStateChange();
    }
  }

  function onTimeUpdate() {
    if (onAyahChange && audio) {
      onAyahChange({
        surah: state.currentSurah,
        ayah: state.currentAyah,
        currentTime: audio.currentTime,
        duration: audio.duration || 0,
        progress: audio.duration ? (audio.currentTime / audio.duration) : 0,
      });
    }
  }

  // ─── Gap-Fill Timer ──────────────────────────────────────────
  function startGapTimer() {
    clearGapTimer();
    gapTimer = setTimeout(() => {
      handleAyahComplete();
    }, state.gapFillDuration * 1000);
  }

  function clearGapTimer() {
    if (gapTimer) { clearTimeout(gapTimer); gapTimer = null; }
  }

  // ─── Core Playback ────────────────────────────────────────────
  function playCurrentAyah() {
    initAudio();
    clearGapTimer();

    const url = getAyahAudioUrl(state.currentSurah, state.currentAyah, state.reciter);

    if (state.shadowEnabled) {
      // Shadow mode: delayed playback
      audio.currentTime = 0;
      audio.src = url;
      audio.load();
      setTimeout(() => {
        if (state.isPlaying) {
          audio.playbackRate = state.playbackRate;
          audio.play().catch(() => {});
        }
      }, state.shadowDelay * 1000);
    } else {
      if (audio.src !== url) {
        audio.src = url;
        audio.load();
      }
      audio.playbackRate = state.playbackRate;
      audio.play().catch(() => {});
    }

    state.isPlaying = true;
    state.totalAyahsPlayed++;
    notifyStateChange();
    save();
  }

  function handleAyahComplete() {
    state.currentRepeatCount++;

    // Check if we've completed the repeat pattern
    if (state.currentRepeatCount >= state.totalRepeatsForCurrent) {
      // Move to next pattern step or next ayah
      if (state.currentPatternIndex < state.repeatPattern.length - 1) {
        state.currentPatternIndex++;
        state.totalRepeatsForCurrent = state.repeatPattern[state.currentPatternIndex];
        state.currentRepeatCount = 0;
        // Repeat same ayah with new count
        playCurrentAyah();
        return;
      } else {
        // Pattern complete — advance to next ayah
        state.currentPatternIndex = 0;
        state.totalRepeatsForCurrent = state.repeatPattern[0];
        state.currentRepeatCount = 0;

        // Apply speed gradient
        if (state.speedGradientEnabled) {
          state.speedGradientAyahCount++;
          if (state.speedGradientAyahCount >= state.speedGradientInterval) {
            state.speedGradientAyahCount = 0;
            state.playbackRate = Math.min(
              state.speedGradientEnd,
              state.playbackRate + state.speedGradientStep
            );
            if (audio) audio.playbackRate = state.playbackRate;
          }
        }

        advanceToNextAyah();
        return;
      }
    }

    // Still repeating
    playCurrentAyah();
  }

  function advanceToNextAyah() {
    let nextAyah = state.currentAyah + 1;
    const maxAyah = state.rangeEnd || getMaxAyahs(state.currentSurah);

    if (nextAyah > maxAyah) {
      if (state.rangeActive) {
        // Loop back to range start
        nextAyah = state.rangeStart;
      } else if (state.sleepMode) {
        // Sleep mode: loop entire surah
        nextAyah = 1;
      } else {
        // End of surah
        state.isPlaying = false;
        notifyStateChange();
        if (onSessionEnd) onSessionEnd(getSessionStats());
        save();
        return;
      }
    }

    state.currentAyah = nextAyah;
    if (state.isPlaying) playCurrentAyah();
    else notifyStateChange();
  }

  // ─── Controls ─────────────────────────────────────────────────
  function play() {
    state.isPlaying = true;
    playCurrentAyah();
    notifyStateChange();
  }

  function pause() {
    state.isPlaying = false;
    clearGapTimer();
    if (audio) audio.pause();
    notifyStateChange();
    save();
  }

  function togglePlay() {
    if (state.isPlaying) pause();
    else play();
  }

  function stop() {
    state.isPlaying = false;
    clearGapTimer();
    if (audio) { audio.pause(); audio.currentTime = 0; }
    notifyStateChange();
    save();
  }

  function nextAyah() {
    if (state.currentAyah < getMaxAyahs(state.currentSurah)) {
      state.currentAyah++;
      state.currentRepeatCount = 0;
      state.currentPatternIndex = 0;
      state.totalRepeatsForCurrent = state.repeatPattern[0];
      if (state.isPlaying) playCurrentAyah();
      else notifyStateChange();
      save();
    }
  }

  function prevAyah() {
    if (state.currentAyah > 1) {
      state.currentAyah--;
      state.currentRepeatCount = 0;
      state.currentPatternIndex = 0;
      state.totalRepeatsForCurrent = state.repeatPattern[0];
      if (state.isPlaying) playCurrentAyah();
      else notifyStateChange();
      save();
    }
  }

  function goToAyah(surah, ayah) {
    state.currentSurah = surah;
    state.currentAyah = ayah;
    state.currentRepeatCount = 0;
    state.currentPatternIndex = 0;
    state.totalRepeatsForCurrent = state.repeatPattern[0];
    if (state.isPlaying) playCurrentAyah();
    else notifyStateChange();
    save();
  }

  // ─── Range Controls ──────────────────────────────────────────
  function setRange(start, end) {
    state.rangeStart = start;
    state.rangeEnd = end;
    state.rangeActive = true;
    state.currentAyah = start;
    state.currentRepeatCount = 0;
    state.currentPatternIndex = 0;
    state.totalRepeatsForCurrent = state.repeatPattern[0];
    save();
    notifyStateChange();
  }

  function clearRange() {
    state.rangeActive = false;
    state.rangeStart = 1;
    state.rangeEnd = null;
    save();
    notifyStateChange();
  }

  // ─── Repetition Pattern ──────────────────────────────────────
  function setRepeatPattern(pattern) {
    if (!Array.isArray(pattern) || pattern.length === 0) return;
    state.repeatPattern = pattern;
    state.currentPatternIndex = 0;
    state.totalRepeatsForCurrent = pattern[0];
    state.currentRepeatCount = 0;
    save();
    notifyStateChange();
  }

  // ─── Gap-Fill ────────────────────────────────────────────────
  function setGapFill(enabled, duration = 3) {
    state.gapFillEnabled = enabled;
    state.gapFillDuration = Math.max(1, Math.min(10, duration));
    save();
    notifyStateChange();
  }

  // ─── Shadow Recitation ───────────────────────────────────────
  function setShadow(enabled, delay = 2) {
    state.shadowEnabled = enabled;
    state.shadowDelay = Math.max(0.5, Math.min(5, delay));
    save();
    notifyStateChange();
  }

  // ─── Speed Gradient ──────────────────────────────────────────
  function setSpeedGradient(enabled, start = 0.75, end = 1.25, step = 0.05, interval = 5) {
    state.speedGradientEnabled = enabled;
    state.speedGradientStart = start;
    state.speedGradientEnd = end;
    state.speedGradientStep = step;
    state.speedGradientInterval = interval;
    state.speedGradientAyahCount = 0;
    state.playbackRate = start;
    if (audio) audio.playbackRate = start;
    save();
    notifyStateChange();
  }

  function setPlaybackRate(rate) {
    state.playbackRate = Math.max(0.5, Math.min(2.0, rate));
    if (audio) audio.playbackRate = state.playbackRate;
    save();
    notifyStateChange();
  }

  // ─── Volume ───────────────────────────────────────────────────
  function setVolume(vol) {
    state.volume = Math.max(0, Math.min(1, vol));
    if (audio) audio.volume = state.volume;
    save();
    notifyStateChange();
  }

  // ─── Reciter ──────────────────────────────────────────────────
  function setReciter(reciterId) {
    if (!RECITERS[reciterId]) return;
    state.reciter = reciterId;
    const wasPlaying = state.isPlaying;
    if (wasPlaying) pause();
    save();
    if (wasPlaying) play();
    notifyStateChange();
  }

  // ─── Sleep Mode ──────────────────────────────────────────────
  function startSleepMode(durationMinutes = 30) {
    state.sleepMode = true;
    state.sleepModeDuration = durationMinutes;
    state.sleepModeEndTime = Date.now() + durationMinutes * 60 * 1000;
    state.rangeActive = true;
    state.rangeStart = 1;
    state.rangeEnd = null;

    // Gentle start
    state.playbackRate = 0.85;
    state.volume = Math.min(state.volume, 0.4);
    if (audio) {
      audio.playbackRate = state.playbackRate;
      audio.volume = state.volume;
    }

    play();
    notifyStateChange();
    save();

    // Set end timer
    sleepTimer = setTimeout(() => {
      stopSleepMode();
    }, durationMinutes * 60 * 1000);
  }

  function stopSleepMode() {
    state.sleepMode = false;
    state.sleepModeEndTime = null;
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
    stop();
    notifyStateChange();
    save();
  }

  // ─── Surah Max Ayahs ─────────────────────────────────────────
  function getMaxAyahs(surah) {
    const ayahCounts = [
      7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
      112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,
      35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,
      28,20,56,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,
      8,3,9,5,4,7,3,6,3,5,4,5,3,6,3,10,4,4,3,6,5,6,3,5,4,5,5,8,8,3,5,3,10,4,4,3,
      13,14,11,11,12,11,11,11,8,11,11,6,3,7,3,6,3,5,4,5,3,4,3,10,4,3,7,3,3,3,9,5,
    ];
    return ayahCounts[surah - 1] || 7;
  }

  // ─── Session Stats ────────────────────────────────────────────
  function getSessionStats() {
    const duration = state.sessionStartTime
      ? Math.floor((Date.now() - state.sessionStartTime) / 1000)
      : 0;
    return {
      surah: state.currentSurah,
      ayahsPlayed: state.totalAyahsPlayed,
      durationSeconds: duration,
      reciter: RECITERS[state.reciter]?.name || state.reciter,
      avgSpeed: state.playbackRate,
      modes: {
        rangeLoop: state.rangeActive,
        gapFill: state.gapFillEnabled,
        shadow: state.shadowEnabled,
        speedGradient: state.speedGradientEnabled,
        sleepMode: state.sleepMode,
      },
    };
  }

  // ─── Notifications ────────────────────────────────────────────
  function notifyStateChange() {
    if (onStateChange) onStateChange({ ...state });
  }

  // ─── Public API ───────────────────────────────────────────────
  return {
    // Playback
    play,
    pause,
    togglePlay,
    stop,
    nextAyah,
    prevAyah,
    goToAyah,

    // Range
    setRange,
    clearRange,

    // Repetition
    setRepeatPattern,

    // Modes
    setGapFill,
    setShadow,
    setSpeedGradient,
    setPlaybackRate,

    // Volume & reciter
    setVolume,
    setReciter,

    // Sleep
    startSleepMode,
    stopSleepMode,

    // State
    getState: () => ({ ...state }),
    getSessionStats,
    getReciters: () => ({ ...RECITERS }),

    // Callbacks
    setOnAyahChange: (fn) => { onAyahChange = fn; },
    setOnStateChange: (fn) => { onStateChange = fn; },
    setOnSessionEnd: (fn) => { onSessionEnd = fn; },

    // Init
    init: () => { load(); initAudio(); },
  };
})();

window.QuranAudioEngine = QuranAudioEngine;
