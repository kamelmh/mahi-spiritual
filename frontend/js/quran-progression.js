/**
 * Quran Progression System
 * Progressive revelation experience with:
 * - Unlocking connections between surahs
 * - Thematic journeys through the text
 * - Milestone celebrations
 * - Completion motivation
 * - Adaptive learning paths
 */
const QuranProgression = (() => {
  'use strict';

  const STORAGE_KEY = 'quran-progression';

  // ─── Juz (Para) Data ──────────────────────────────────────────
  const JUZ = [
    { num: 1, name: 'Alif Lam Meem', startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141 },
    { num: 2, name: 'Sayakuluna', startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252 },
    { num: 3, name: 'Tilka Rusulu', startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92 },
    { num: 4, name: 'Lan Tanaalu', startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23 },
    { num: 5, name: 'Wal Mohsanatu', startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147 },
    { num: 6, name: 'La Yuhibbullah', startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81 },
    { num: 7, name: "Wa Iza Sami'ū", startSurah: 5, startAyah: 82, endSurah: 5, endAyah: 120 },
    { num: 8, name: 'Wa Lā Tulbisu', startSurah: 6, startAyah: 1, endSurah: 6, endAyah: 110 },
    { num: 9, name: "Qalu Qad Sami'na", startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87 },
    { num: 10, name: "Wa'lamu", startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40 },
    { num: 11, name: "Ya'tazarūna", startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92 },
    { num: 12, name: 'Wa Mā Min Dābbatin', startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5 },
    { num: 13, name: 'Wa Mā Ubarriru', startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52 },
    { num: 14, name: 'Rubamā', startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128 },
    { num: 15, name: 'Subhanallathee', startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74 },
    { num: 16, name: 'Qal Alam', startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135 },
    { num: 17, name: 'Iqtaraba', startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78 },
    { num: 18, name: 'Qad Aflaha', startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20 },
    { num: 19, name: 'Wa Qalallatheena', startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55 },
    { num: 20, name: 'At-Tūr', startSurah: 27, startAyah: 56, endSurah: 28, endAyah: 88 },
    { num: 21, name: 'Utlu Ma Ūhiya', startSurah: 29, startAyah: 1, endSurah: 33, endAyah: 30 },
    { num: 22, name: 'Wa Maliya', startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27 },
    { num: 23, name: 'Wa Maliya', startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 75 },
    { num: 24, name: 'Fa Man Aẓlamu', startSurah: 40, startAyah: 1, endSurah: 42, endAyah: 53 },
    { num: 25, name: 'Ilaihi Yuraddu', startSurah: 42, startAyah: 54, endSurah: 45, endAyah: 37 },
    { num: 26, name: 'Ḥā Mīm', startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30 },
    { num: 27, name: 'QaddarAllāhu', startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29 },
    { num: 28, name: "Qad Sami'allāhu", startSurah: 58, startAyah: 1, endSurah: 67, endAyah: 30 },
    { num: 29, name: 'Tabārakalladhee', startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50 },
    { num: 30, name: 'Amma', startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6 },
  ];

  // ─── Milestones ──────────────────────────────────────────────
  const MILESTONES = [
    { id: 'first_surah', name: 'First Steps', desc: 'Memorize your first surah', icon: '🌱', condition: (p) => p.surahsMemorized >= 1 },
    { id: 'juz_1', name: 'Foundation', desc: 'Complete Juz 1', icon: '📖', condition: (p) => p.juzCompleted[1] },
    { id: 'five_surahs', name: 'Growing Strong', desc: 'Memorize 5 surahs', icon: '🌿', condition: (p) => p.surahsMemorized >= 5 },
    { id: 'al_kahf', name: 'Cave Companion', desc: 'Memorize Surah Al-Kahf', icon: '🏔️', condition: (p) => p.surahsDone.includes(18) },
    { id: 'yaseen', name: 'Heart of the Quran', desc: 'Memorize Ya-Sin', icon: '💓', condition: (p) => p.surahsDone.includes(36) },
    { id: 'ar_rahman', name: 'Mercy Embodied', desc: 'Memorize Ar-Rahman', icon: '🌊', condition: (p) => p.surahsDone.includes(55) },
    { id: 'mulk', name: 'Protection', desc: 'Memorize Surah Al-Mulk', icon: '🛡️', condition: (p) => p.surahsDone.includes(67) },
    { id: 'short_surahs', name: 'Last Light', desc: 'Memorize the last 10 surahs', icon: '✨', condition: (p) => [113,114,112,111,110,109,108,107,106,105].every(s => p.surahsDone.includes(s)) },
    { id: 'thirty_ayahs', name: 'Devoted', desc: 'Memorize 30 ayahs total', icon: '🎯', condition: (p) => p.ayahsMemorized >= 30 },
    { id: 'hundred_ayahs', name: 'Centurion', desc: 'Memorize 100 ayahs', icon: '💯', condition: (p) => p.ayahsMemorized >= 100 },
    { id: 'five_hundred', name: 'Halfway to Mastery', desc: 'Memorize 500 ayahs', icon: '🏆', condition: (p) => p.ayahsMemorized >= 500 },
    { id: 'thousand', name: 'The Thousand Club', desc: 'Memorize 1,000 ayahs', icon: '👑', condition: (p) => p.ayahsMemorized >= 1000 },
    { id: 'half_quran', name: 'Half the Book', desc: 'Memorize 3,118 ayahs (half)', icon: '📖', condition: (p) => p.ayahsMemorized >= 3118 },
    { id: 'full_quran', name: 'Hafiz', desc: 'Complete Quran memorization', icon: '🌟', condition: (p) => p.ayahsMemorized >= 6236 },
    { id: 'week_streak', name: 'Consistent', desc: '7-day review streak', icon: '🔥', condition: (p) => p.streak >= 7 },
    { id: 'month_streak', name: 'Unstoppable', desc: '30-day review streak', icon: '💎', condition: (p) => p.streak >= 30 },
    { id: 'first_review', name: 'Revisiting', desc: 'Complete first review session', icon: '🔄', condition: (p) => p.reviewsCompleted >= 1 },
    { id: 'ten_reviews', name: 'Dedicated Reviewer', desc: 'Complete 10 review sessions', icon: '📋', condition: (p) => p.reviewsCompleted >= 10 },
  ];

  // ─── Thematic Journeys ────────────────────────────────────────
  const JOURNEYS = [
    {
      id: 'mercy',
      name: 'The Ocean of Mercy',
      description: 'Trace Allah\'s mercy through the Quran',
      icon: '🌊',
      surahs: [1, 7, 21, 27, 55, 67],
      color: '#4a90d9',
    },
    {
      id: 'stories',
      name: 'Stories of the Prophets',
      description: 'Journey through the prophetic narratives',
      icon: '📜',
      surahs: [7, 10, 11, 12, 18, 19, 21, 26, 27, 28, 38, 40],
      color: '#d4a574',
    },
    {
      id: 'creation',
      name: 'Signs in Creation',
      description: 'Reflect on the heavens, earth, and life',
      icon: '🌍',
      surahs: [3, 6, 10, 13, 16, 21, 22, 24, 41, 50, 51, 88],
      color: '#4caf50',
    },
    {
      id: 'hereafter',
      name: 'The Day Returns',
      description: 'Understanding the afterlife through Quran',
      icon: '🌅',
      surahs: [22, 56, 75, 78, 79, 80, 81, 82, 83, 84, 99, 101, 102],
      color: '#f44336',
    },
    {
      id: 'short_powerful',
      name: 'Short but Mighty',
      description: 'Master the last 20 surahs — the daily essentials',
      icon: '⚡',
      surahs: [95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114],
      color: '#9c27b0',
    },
  ];

  // ─── State ────────────────────────────────────────────────────
  let state = {
    unlockedMilestones: [],
    activeJourney: null,
    journeyProgress: {},
    surahConnections: {},
    viewHistory: [],
  };

  // ─── Persistence ──────────────────────────────────────────────
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state = { ...state, ...JSON.parse(raw) };
    } catch (_) {}
  }

  // ─── Milestone Checking ──────────────────────────────────────
  function checkMilestones(progress) {
    const newlyUnlocked = [];

    MILESTONES.forEach(m => {
      if (!state.unlockedMilestones.includes(m.id) && m.condition(progress)) {
        state.unlockedMilestones.push(m.id);
        newlyUnlocked.push(m);
      }
    });

    if (newlyUnlocked.length > 0) {
      save();
      showMilestoneCelebration(newlyUnlocked);
    }

    return newlyUnlocked;
  }

  function showMilestoneCelebration(milestones) {
    milestones.forEach((m, i) => {
      setTimeout(() => {
        // Create celebration overlay
        const overlay = document.createElement('div');
        overlay.style.cssText = `
          position:fixed; inset:0; z-index:10000;
          display:flex; align-items:center; justify-content:center;
          background:rgba(0,0,0,0.8);
          animation: fadeIn 0.3s ease;
        `;

        overlay.innerHTML = `
          <div style="
            text-align:center; padding:40px; max-width:400px;
            background:var(--bg-secondary); border-radius:16px;
            border:2px solid var(--accent-gold);
            box-shadow:0 0 60px var(--accent-gold)40;
            animation: scaleIn 0.5s ease;
          ">
            <div style="font-size:64px;margin-bottom:16px;animation:bounce 0.6s ease">${m.icon}</div>
            <div style="font-size:24px;font-weight:700;color:var(--accent-gold);margin-bottom:8px">
              ${m.name}
            </div>
            <div style="font-size:14px;color:var(--text-secondary);margin-bottom:20px">
              ${m.desc}
            </div>
            <button onclick="this.closest('div[style*=fixed]').remove()" style="
              padding:10px 24px; background:var(--accent-gold);
              border:none; border-radius:8px; color:var(--bg-primary);
              font-weight:600; cursor:pointer; font-size:14px;
            ">Masha'Allah!</button>
          </div>
        `;

        document.body.appendChild(overlay);
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) overlay.remove();
        });

        // Auto-remove after 5 seconds
        setTimeout(() => overlay.remove(), 5000);
      }, i * 600);
    });
  }

  // ─── Journey Progress ─────────────────────────────────────────
  function startJourney(journeyId) {
    state.activeJourney = journeyId;
    if (!state.journeyProgress[journeyId]) {
      state.journeyProgress[journeyId] = { started: new Date().toISOString(), completedSurahs: [] };
    }
    save();
  }

  function getJourneyProgress(journeyId) {
    const journey = JOURNEYS.find(j => j.id === journeyId);
    if (!journey) return null;

    const progress = state.journeyProgress[journeyId] || { completedSurahs: [] };
    return {
      ...journey,
      completedCount: progress.completedSurahs.length,
      totalCount: journey.surahs.length,
      percent: Math.round((progress.completedSurahs.length / journey.surahs.length) * 100),
      completedSurahs: progress.completedSurahs,
    };
  }

  function getAllJourneys() {
    return JOURNEYS.map(j => ({
      ...j,
      progress: state.journeyProgress[j.id],
      isActive: state.activeJourney === j.id,
    }));
  }

  // ─── Surah Connections ────────────────────────────────────────
  function getSurahConnections(surah) {
    // Find thematic connections between surahs
    const connections = [];

    JOURNEYS.forEach(j => {
      const idx = j.surahs.indexOf(surah);
      if (idx >= 0) {
        const nearby = j.surahs.filter(s => Math.abs(j.surahs.indexOf(s) - idx) <= 2 && s !== surah);
        connections.push({
          journey: j.name,
          color: j.color,
          relatedSurahs: nearby,
        });
      }
    });

    return connections;
  }

  // ─── Stats ────────────────────────────────────────────────────
  // Full ayah counts (index = surah-1) for precise juz walks
  const AYAHS = [
    7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
    112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,
    35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,
    28,20,56,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,
    8,3,9,5,4,7,3,6,3,5,4,5,3,6,3,10,4,4,3,6,5,6,3,5,4,5,5,8,8,3,5,3,10,4,4,3,
    13,14,11,11,12,11,11,11,8,11,11,6,3,7,3,6,3,5,4,5,3,4,3,10,4,3,7,3,3,3,9,5,
  ];

  function computeJuzCompleted(hifdhData) {
    const juzCompleted = {};
    if (!hifdhData || !hifdhData.surahs) return juzCompleted;

    for (const juz of JUZ) {
      let complete = true;
      let checked = 0;
      let s = juz.startSurah;
      let a = juz.startAyah;
      let guard = 0;

      while (guard < 3500) {
        if (s > juz.endSurah || (s === juz.endSurah && a > juz.endAyah)) break;
        const surahData = hifdhData.surahs[String(s)];
        const ayahData = surahData && surahData.ayahs ? surahData.ayahs[String(a)] : null;
        if (!ayahData || ayahData.strength < 4) {
          complete = false;
          break;
        }
        checked++;
        guard++;
        a++;
        const surahLen = AYAHS[s - 1] || 7;
        if (a > surahLen) {
          s++;
          a = 1;
        }
      }
      if (complete && checked > 0) juzCompleted[juz.num] = true;
    }
    return juzCompleted;
  }

  function getProgressStats(hifdhData) {
    const surahsDone = [];
    let ayahsMemorized = 0;
    let surahsMemorized = 0;

    if (hifdhData && hifdhData.surahs) {
      Object.entries(hifdhData.surahs).forEach(([num, data]) => {
        if (data.strength >= 4 || data.status === 'memorized') {
          surahsDone.push(parseInt(num));
          surahsMemorized++;
          ayahsMemorized += Object.keys(data.ayahs || {}).length;
        } else if (data.ayahs) {
          Object.values(data.ayahs).forEach(a => {
            if (a.strength >= 4) ayahsMemorized++;
          });
        }
      });
    }

    // Prefer live FSRS ayah count when available
    if (typeof FSRSEngine !== 'undefined') {
      try {
        const fsrs = FSRSEngine.getOverallProgress();
        if (fsrs && fsrs.memorized > ayahsMemorized) ayahsMemorized = fsrs.memorized;
        if (fsrs && typeof fsrs.streak === 'number' && fsrs.streak > 0) {
          // keep hifdh streak if larger; else use fsrs
        }
      } catch (_) {}
    }

    const juzCompleted = computeJuzCompleted(hifdhData);

    return {
      surahsMemorized,
      surahsDone,
      ayahsMemorized,
      juzCompleted,
      streak: Math.max(
        hifdhData?.stats?.streak || 0,
        (typeof FSRSEngine !== 'undefined' && FSRSEngine.getOverallProgress()?.streak) || 0
      ),
      reviewsCompleted: Math.max(
        hifdhData?.stats?.sessionsCompleted || 0,
        (typeof FSRSEngine !== 'undefined' && FSRSEngine.getOverallProgress()?.totalReviewed) || 0
      ),
      milestonesUnlocked: state.unlockedMilestones.length,
      totalMilestones: MILESTONES.length,
      activeJourney: state.activeJourney ? getJourneyProgress(state.activeJourney) : null,
    };
  }

  /** Pull hifdh+FSRS state and check milestones. Safe if engines missing. */
  function syncFromEngines() {
    let hifdhData = null;
    if (typeof HifdhEngine !== 'undefined' && HifdhEngine.exportData) {
      try { hifdhData = JSON.parse(HifdhEngine.exportData()); } catch (_) {}
    }
    if (!hifdhData) {
      try {
        const raw = localStorage.getItem('mahi-hifdh');
        if (raw) hifdhData = JSON.parse(raw);
      } catch (_) {}
    }
    const progress = getProgressStats(hifdhData);
    const newly = checkMilestones(progress);
    return { progress, newly };
  }

  // ─── UI Rendering ─────────────────────────────────────────────
  function renderMilestoneGrid() {
    let html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px">';

    MILESTONES.forEach(m => {
      const unlocked = state.unlockedMilestones.includes(m.id);
      html += `
        <div style="
          text-align:center; padding:16px 8px;
          background:${unlocked ? 'var(--accent-gold)10' : 'var(--bg-tertiary)'};
          border:1px solid ${unlocked ? 'var(--accent-gold)' : 'var(--border-color)'};
          border-radius:10px; opacity:${unlocked ? 1 : 0.5};
          transition:all 0.3s ease;
        ">
          <div style="font-size:28px;margin-bottom:6px">${m.icon}</div>
          <div style="font-size:12px;font-weight:600;color:${unlocked ? 'var(--accent-gold)' : 'var(--text-secondary)'}">${m.name}</div>
          <div style="font-size:10px;color:var(--text-secondary);margin-top:2px">${m.desc}</div>
        </div>
      `;
    });

    html += '</div>';
    return html;
  }

  function renderJourneyCards() {
    let html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px">';

    JOURNEYS.forEach(j => {
      const progress = state.journeyProgress[j.id];
      const isActive = state.activeJourney === j.id;

      html += `
        <div onclick="QuranProgression.startJourney('${j.id}')" style="
          padding:20px; cursor:pointer;
          background:${isActive ? j.color + '15' : 'var(--bg-tertiary)'};
          border:2px solid ${isActive ? j.color : 'var(--border-color)'};
          border-radius:12px; transition:all 0.3s ease;
        ">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <span style="font-size:28px">${j.icon}</span>
            <div>
              <div style="font-size:14px;font-weight:600;color:var(--text-primary)">${j.name}</div>
              <div style="font-size:11px;color:var(--text-secondary)">${j.description}</div>
            </div>
          </div>
          <div style="
            height:4px; background:var(--bg-primary); border-radius:2px; overflow:hidden;
          ">
            <div style="
              height:100%; width:${progress ? Math.round((progress.completedSurahs.length / j.surahs.length) * 100) : 0}%;
              background:${j.color}; border-radius:2px; transition:width 0.5s ease;
            "></div>
          </div>
          <div style="font-size:11px;color:var(--text-secondary);margin-top:6px">
            ${progress ? progress.completedSurahs.length : 0}/${j.surahs.length} surahs
          </div>
        </div>
      `;
    });

    html += '</div>';
    return html;
  }

  // ─── Public API ───────────────────────────────────────────────
  return {
    checkMilestones,
    syncFromEngines,
    startJourney,
    getJourneyProgress,
    getAllJourneys,
    getSurahConnections,
    getProgressStats,
    renderMilestoneGrid,
    renderJourneyCards,
    MILESTONES,
    JOURNEYS,
    JUZ,
    init: load,
  };
})();

window.QuranProgression = QuranProgression;
