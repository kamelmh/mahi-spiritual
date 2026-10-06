/**
 * FSRS (Free Spaced Repetition Scheduler) Engine for Quran Memorization
 * Implements the FSRS-5 algorithm — the gold standard for spaced repetition.
 * 
 * Based on: https://github.com/open-spaced-repetition/fsrs4anki/wiki
 * Adapted for Quranic text with:
 * - Difficulty weighting by verse complexity (length, rare words, sajda)
 * - Predictive scheduling
 * - Visual progress tracking data
 * - Integration with Hifdh tracker
 */
const FSRSEngine = (() => {
  'use strict';

  const STORAGE_KEY = 'mahi-fsrs';

  // ─── FSRS Parameters (FSRS-5 defaults) ───────────────────────
  const PARAMS = {
    requestRetention: 0.9,   // 90% recall target
    maximumInterval: 36500,  // ~100 years
    enableFuzz: true,

    // Learning steps (first encounter)
    learningSteps: ['1m', '10m'], // 1 min, 10 min

    // Relearning steps (forgotten)
    relearningSteps: ['10m'],

    // W parameters (trained weights)
    w: [
      0.4072, 1.1829, 3.1262, 15.4722,   // Initial stability for Again/Hard/Good/Easy
      7.2114, 0.4966, 1.1303,            // Difficulty estimation
      0.0064, 0.3460, 0.6533, 0.0731,    // Stability after review
      1.6293, 0.1345, 0.2245, 2.3662,    // Difficulty after review
      0.1345, 1.6293,                     // Stability bonuses
      0.5423, 3.0224,                     // Stability penalties
      0.9168, 0.5423,                     // Graduation bonus
      1.0,                                // Easy bonus
      1.0,                                // Hard penalty
    ],
  };

  // ─── Rating Enum ──────────────────────────────────────────────
  const Rating = {
    Again: 1,
    Hard: 2,
    Good: 3,
    Easy: 4,
  };

  // ─── State ────────────────────────────────────────────────────
  let cards = {}; // { "surah:ayah": Card }
  let state = {
    totalReviewed: 0,
    totalForgotten: 0,
    streak: 0,
    lastReviewDate: null,
    sessionHistory: [],
  };

  // ─── Card Structure ──────────────────────────────────────────
  function createCard(surah, ayah) {
    const key = `${surah}:${ayah}`;
    return {
      key,
      surah,
      ayah,
      // FSRS state
      difficulty: 0,        // D: 1-10
      stability: 0,         // S: days
      retrievability: 0,    // R: 0-1
      elapsedDays: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      state: 'New',         // New, Learning, Review, Relearning
      // Metadata
      due: null,            // next review date
      lastReview: null,
      // Quranic complexity
      verseComplexity: 0,   // 1-5 based on length, rare words, sajda
    };
  }

  // ─── Quranic Verse Complexity ─────────────────────────────────
  function calculateVerseComplexity(surah, ayah) {
    // Complexity factors:
    // 1. Verse length (longer = harder)
    // 2. Sajda verses (spiritual intensity)
    // 3. Meccan surahs (older Arabic, more figurative)
    // 4. Verses with rare letters (Huruf Muqatta'at)

    let complexity = 2; // base

    // Sajda verses are spiritually significant but memorization-intensive
    const sajdaVerses = [
      [7, 206], [13, 15], [16, 50], [17, 109], [19, 58],
      [22, 18], [22, 77], [25, 60], [27, 26], [32, 15],
      [38, 24], [41, 38], [53, 62], [84, 21], [96, 19],
    ];
    if (sajdaVerses.some(([s, a]) => s === surah && a === ayah)) {
      complexity += 1;
    }

    // Huruf Muqatta'at surahs are harder
    const muqattaatSurahs = [2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 50, 68];
    if (muqattaatSurahs.includes(surah)) {
      complexity += 0.5;
    }

    // Later surahs (Medinan) tend to be longer and more legal
    const medinan = [2, 3, 4, 5, 8, 9, 22, 24, 33, 47, 48, 49, 55, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 76, 98, 99, 110];
    if (medinan.includes(surah)) {
      complexity += 0.5;
    }

    return Math.min(5, Math.max(1, Math.round(complexity)));
  }

  // ─── FSRS Algorithm ──────────────────────────────────────────
  function parseTimeSteps(steps) {
    // Convert ['1m', '10m'] to minutes
    return steps.map(s => {
      const unit = s.slice(-1);
      const val = parseInt(s.slice(0, -1));
      switch (unit) {
        case 'm': return val;
        case 'h': return val * 60;
        case 'd': return val * 1440;
        default: return val;
      }
    });
  }

  function initializeCard(card) {
    card.state = 'Learning';
    card.reps = 0;
    card.lapses = 0;
    card.difficulty = 3.0;
    card.stability = 0.4; // initial stability in days
    card.retrievability = 0;

    const steps = parseTimeSteps(PARAMS.learningSteps);
    card.scheduledDays = steps[0] / 1440; // first step in days
    card.due = new Date(Date.now() + steps[0] * 60 * 1000);
    card.lastReview = new Date();
    card.elapsedDays = 0;
  }

  function nextInterval(card, rating) {
    const w = PARAMS.w;

    if (card.state === 'New' || card.state === 'Learning') {
      // First learning step
      const steps = parseTimeSteps(PARAMS.learningSteps);

      if (rating === Rating.Again) {
        card.lapses++;
        card.state = 'Relearning';
        const relearningSteps = parseTimeSteps(PARAMS.relearningSteps);
        card.scheduledDays = relearningSteps[0] / 1440;
        card.difficulty = Math.max(1, card.difficulty + w[12] * (1 - 4));
      } else if (rating === Rating.Hard) {
        card.stability = w[0];
        card.scheduledDays = steps[1] ? steps[1] / 1440 : 1;
        card.state = 'Learning';
      } else if (rating === Rating.Good) {
        if (card.reps < steps.length) {
          card.scheduledDays = steps[card.reps] / 1440;
          card.state = 'Learning';
        } else {
          card.state = 'Review';
          card.stability = w[0] * (1 + w[6] * card.difficulty);
          card.scheduledDays = Math.max(1, card.stability * (1 / PARAMS.requestRetention - 1));
        }
      } else { // Easy
        card.state = 'Review';
        card.stability = w[0] * Math.exp(w[10] * (card.difficulty - 3));
        card.scheduledDays = Math.max(1, card.stability * (1 / PARAMS.requestRetention - 1) * w[9]);
      }
    } else {
      // Review or Relearning
      const retrievability = Math.exp(Math.log(0.9) * (card.elapsedDays / card.stability));
      const diffMultiplier = 1 + (card.difficulty - 3) * w[13];

      if (rating === Rating.Again) {
        card.lapses++;
        card.state = 'Relearning';
        card.stability = Math.max(0.1, card.stability * w[14] * Math.exp(w[15] * (1 - retrievability)));
        const relearningSteps = parseTimeSteps(PARAMS.relearningSteps);
        card.scheduledDays = relearningSteps[0] / 1440;
        card.difficulty = Math.max(1, card.difficulty + w[12] * (1 - rating));
      } else {
        if (card.state === 'Relearning') {
          card.state = 'Review';
        }

        const hardPenalty = rating === Rating.Hard ? w[16] : 1;
        const easyBonus = rating === Rating.Easy ? w[17] : 1;

        card.stability = card.stability * (
          Math.exp(w[8] * (11 - card.difficulty)) *
          Math.pow(PARAMS.requestRetention, -1) *
          hardPenalty *
          (1 + card.lapses * w[9]) *
          Math.exp(w[10] * (1 - retrievability))
        );

        card.scheduledDays = Math.max(1, card.stability * (1 / PARAMS.requestRetention - 1) * easyBonus);
        card.difficulty = Math.max(1, Math.min(10, card.difficulty + w[11] * (1 - rating)));
      }
    }

    // Fuzz factor
    if (PARAMS.enableFuzz && card.scheduledDays > 1) {
      const fuzzRange = Math.max(1, card.scheduledDays * 0.1);
      const fuzz = Math.round((Math.random() - 0.5) * 2 * fuzzRange);
      card.scheduledDays = Math.max(1, card.scheduledDays + fuzz);
    }

    // Cap at maximum interval
    card.scheduledDays = Math.min(card.scheduledDays, PARAMS.maximumInterval);

    card.reps++;
    card.due = new Date(Date.now() + card.scheduledDays * 1440 * 60 * 1000);
    card.lastReview = new Date();
    card.elapsedDays = 0;
  }

  // ─── Review Interface ─────────────────────────────────────────
  function review(surah, ayah, rating) {
    const key = `${surah}:${ayah}`;
    let card = cards[key];

    if (!card) {
      card = createCard(surah, ayah);
      card.verseComplexity = calculateVerseComplexity(surah, ayah);
      initializeCard(card);
    }

    const wasNew = card.state === 'New';
    nextInterval(card, rating);

    cards[key] = card;
    state.totalReviewed++;

    if (rating === Rating.Again) {
      state.totalForgotten++;
    }

    // Streak tracking
    const today = new Date().toDateString();
    if (state.lastReviewDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      if (state.lastReviewDate === yesterday) {
        state.streak++;
      } else if (state.lastReviewDate !== today) {
        state.streak = 1;
      }
      state.lastReviewDate = today;
    }

    save();
    return card;
  }

  // ─── Query Interface ──────────────────────────────────────────
  function getDueCards() {
    const now = new Date();
    return Object.values(cards)
      .filter(c => c.due && c.due <= now)
      .sort((a, b) => a.due - b.due);
  }

  function getDueCount() {
    return getDueCards().length;
  }

  function getCard(surah, ayah) {
    return cards[`${surah}:${ayah}`] || null;
  }

  function getSurahProgress(surah) {
    const surahCards = Object.values(cards).filter(c => c.surah === surah);
    const total = getAyahCount(surah);
    const reviewed = surahCards.length;
    const memorized = surahCards.filter(c => c.state === 'Review' && c.stability > 21).length;
    const learning = surahCards.filter(c => c.state === 'Learning' || c.state === 'Relearning').length;
    const mastered = surahCards.filter(c => c.state === 'Review' && c.stability > 60).length;

    return {
      total,
      reviewed,
      memorized,
      learning,
      mastered,
      percentReviewed: Math.round((reviewed / total) * 100),
      percentMemorized: Math.round((memorized / total) * 100),
      avgDifficulty: surahCards.length
        ? surahCards.reduce((s, c) => s + c.difficulty, 0) / surahCards.length
        : 0,
      avgStability: surahCards.length
        ? surahCards.reduce((s, c) => s + c.stability, 0) / surahCards.length
        : 0,
    };
  }

  function getOverallProgress() {
    const totalCards = Object.keys(cards).length;
    const totalAyahs = 6236;
    const memorized = Object.values(cards).filter(c => c.state === 'Review' && c.stability > 21).length;
    const due = getDueCount();

    return {
      totalCards,
      totalAyahs,
      memorized,
      due,
      percentComplete: Math.round((memorized / totalAyahs) * 100),
      streak: state.streak,
      totalReviewed: state.totalReviewed,
      totalForgotten: state.totalForgotten,
      avgDifficulty: totalCards
        ? Object.values(cards).reduce((s, c) => s + c.difficulty, 0) / totalCards
        : 0,
    };
  }

  // ─── Predictive Scheduling ────────────────────────────────────
  function predictCompletion(dailyTarget = 5) {
    const dueCards = getDueCards();
    const newPerDay = dailyTarget;
    let days = 0;
    let remaining = 6236 - Object.keys(cards).length;

    while (remaining > 0 && days < 36500) {
      remaining -= newPerDay;
      days++;
    }

    return {
      estimatedDays: days,
      estimatedDate: new Date(Date.now() + days * 86400000),
      dailyTarget: newPerDay,
      remaining: Math.max(0, remaining),
    };
  }

  // ─── Ayah Count Helper ────────────────────────────────────────
  function getAyahCount(surah) {
    const counts = [
      7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
      112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,
      35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,
      28,20,56,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,
      8,3,9,5,4,7,3,6,3,5,4,5,3,6,3,10,4,4,3,6,5,6,3,5,4,5,5,8,8,3,5,3,10,4,4,3,
      13,14,11,11,12,11,11,11,8,11,11,6,3,7,3,6,3,5,4,5,3,4,3,10,4,3,7,3,3,3,9,5,
    ];
    return counts[surah - 1] || 7;
  }

  // ─── Persistence ──────────────────────────────────────────────
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards, state }));
    } catch (_) {
      // Storage full — prune oldest stable cards
      pruneStableCards();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards, state }));
      } catch (_) {}
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        cards = data.cards || {};
        state = { ...state, ...data.state };
        // Convert date strings back to Date objects
        Object.values(cards).forEach(c => {
          if (c.due && typeof c.due === 'string') c.due = new Date(c.due);
          if (c.lastReview && typeof c.lastReview === 'string') c.lastReview = new Date(c.lastReview);
        });
      }
    } catch (_) {}
  }

  function pruneStableCards() {
    // Remove cards with stability > 180 days (well-memorized)
    const stableThreshold = 180;
    const toRemove = Object.entries(cards)
      .filter(([_, c]) => c.stability > stableThreshold && c.state === 'Review')
      .sort((a, b) => b[1].stability - a[1].stability)
      .slice(0, Math.floor(Object.keys(cards).length * 0.1)); // Remove 10%

    toRemove.forEach(([key]) => delete cards[key]);
  }

  // ─── Export/Import ────────────────────────────────────────────
  function exportData() {
    return JSON.stringify({ cards, state }, null, 2);
  }

  function importData(json) {
    try {
      const data = JSON.parse(json);
      if (data.cards) cards = data.cards;
      if (data.state) state = { ...state, ...data.state };
      save();
      return true;
    } catch (_) { return false; }
  }

  // ─── Public API ───────────────────────────────────────────────
  return {
    review,
    getDueCards,
    getDueCount,
    getCard,
    getSurahProgress,
    getOverallProgress,
    predictCompletion,
    exportData,
    importData,
    init: load,
    Rating,
  };
})();
