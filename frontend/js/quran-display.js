/**
 * Quran Display Engine
 * Full Quran text interface with Arabic Uthmani script, verse highlighting,
 * customizable fonts, night/day modes, adjustable text size, smooth scrolling.
 * Supports surah, juz, and page navigation modes.
 * 
 * Data source: Al Quran Cloud API (free, no auth) with localStorage caching.
 */
const QuranDisplay = (() => {
  'use strict';

  const API_BASE = 'https://api.alquran.cloud/v1';
  const CACHE_PREFIX = 'quran-cache-';
  const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days
  const SETTINGS_KEY = 'quran-display-settings';

  // Juz → surah ranges (startSurah, startAyah, endSurah, endAyah)
  const JUZ_RANGES = [
    null,
    { start: [1, 1], end: [2, 141] },   // Juz 1
    { start: [2, 142], end: [2, 252] },  // Juz 2
    { start: [2, 253], end: [3, 92] },   // Juz 3
    { start: [3, 93], end: [4, 23] },    // Juz 4
    { start: [4, 24], end: [4, 147] },   // Juz 5
    { start: [4, 148], end: [5, 81] },   // Juz 6
    { start: [5, 82], end: [6, 110] },   // Juz 7
    { start: [6, 111], end: [7, 87] },   // Juz 8
    { start: [7, 88], end: [8, 75] },    // Juz 9
    { start: [9, 1], end: [9, 92] },     // Juz 10
    { start: [9, 93], end: [11, 5] },    // Juz 11
    { start: [11, 6], end: [12, 52] },   // Juz 12
    { start: [12, 53], end: [15, 16] },  // Juz 13
    { start: [15, 17], end: [16, 128] }, // Juz 14
    { start: [17, 1], end: [18, 74] },   // Juz 15
    { start: [18, 75], end: [20, 135] }, // Juz 16
    { start: [21, 1], end: [22, 78] },   // Juz 17
    { start: [23, 1], end: [25, 20] },   // Juz 18
    { start: [25, 21], end: [27, 55] },  // Juz 19
    { start: [27, 56], end: [29, 45] },  // Juz 20
    { start: [29, 46], end: [33, 30] },  // Juz 21
    { start: [33, 31], end: [37, 122] }, // Juz 22
    { start: [37, 123], end: [39, 31] }, // Juz 23
    { start: [39, 32], end: [41, 46] },  // Juz 24
    { start: [41, 47], end: [46, 5] },   // Juz 25
    { start: [46, 6], end: [51, 30] },   // Juz 26
    { start: [51, 31], end: [58, 9] },   // Juz 27
    { start: [58, 10], end: [67, 10] },  // Juz 28
    { start: [67, 11], end: [78, 30] },  // Juz 29
    { start: [78, 31], end: [114, 6] },  // Juz 30
  ];

  // Surah name → number lookup (used for range calculations)
  const SURAH_COUNT = 114;

  // Font configurations
  const FONTS = {
    uthmani: {
      name: 'Uthmani (Madani)',
      family: "'UthmanicHafs', 'Scheherazade New', 'Amiri', serif",
      url: 'https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2',
      style: 'naskh',
    },
    indopak: {
      name: 'Indo-Pak (Nastaliq)',
      family: "'IndoPak', 'Noto Nastaliq Urdu', 'Nafees Nastaleeq', serif",
      url: 'https://verses.quran.foundation/fonts/quran/hafs/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2',
      style: 'nastaliq',
    },
    naskh: {
      name: 'Naskh (Clear)',
      family: "'Amiri', 'Traditional Arabic', 'Scheherazade New', serif",
      url: null,
      style: 'naskh',
    },
  };

  // Default settings
  const DEFAULT_SETTINGS = {
    font: 'uthmani',
    textSize: 28,
    theme: 'dark',
    showTransliteration: true,
    showTranslation: true,
    translationLang: 'en.sahih',
    autoScroll: true,
    verseHighlight: true,
    lineSpacing: 2.0,
  };

  // State
  let settings = { ...DEFAULT_SETTINGS };
  let currentSurah = null;
  let currentAyahs = [];
  let highlightedAyah = null;
  let onVerseChange = null;
  let fontLoaded = false;

  // Navigation state
  let navMode = 'surah'; // 'surah' | 'juz' | 'page'
  let currentJuz = 1;
  let currentPage = 1;
  let currentRangeLabel = '';

  // ─── Persistence ──────────────────────────────────────────────
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (_) {}
  }

  // ─── Font Loading ─────────────────────────────────────────────
  async function loadFont(fontKey) {
    const font = FONTS[fontKey];
    if (!font || !font.url) { fontLoaded = true; return; }
    if (document.querySelector(`link[href="${font.url}"]`)) { fontLoaded = true; return; }

    return new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = font.url;
      link.onload = () => { fontLoaded = true; resolve(); };
      link.onerror = () => { fontLoaded = true; resolve(); };
      document.head.appendChild(link);
    });
  }

  // ─── Cache Layer ──────────────────────────────────────────────
  function cacheKey(surah) { return `${CACHE_PREFIX}${surah}`; }

  function getCached(surah) {
    try {
      const raw = localStorage.getItem(cacheKey(surah));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (Date.now() - data.ts > CACHE_TTL) {
        localStorage.removeItem(cacheKey(surah));
        return null;
      }
      return data.payload;
    } catch (_) { return null; }
  }

  function setCache(surah, payload) {
    try {
      localStorage.setItem(cacheKey(surah), JSON.stringify({ ts: Date.now(), payload }));
    } catch (_) {
      clearOldCaches();
      try {
        localStorage.setItem(cacheKey(surah), JSON.stringify({ ts: Date.now(), payload }));
      } catch (_) {}
    }
  }

  function clearOldCaches() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
    }
    const toRemove = Math.max(1, Math.floor(keys.length * 0.2));
    keys.sort((a, b) => {
      const da = JSON.parse(localStorage.getItem(a) || '{}');
      const db = JSON.parse(localStorage.getItem(b) || '{}');
      return (da.ts || 0) - (db.ts || 0);
    });
    keys.slice(0, toRemove).forEach(k => localStorage.removeItem(k));
  }

  // ─── API Fetching ─────────────────────────────────────────────
  async function fetchSurah(surahNum) {
    const cached = getCached(surahNum);
    if (cached) return cached;

    const editions = ['quran-uthmani', 'en.transliteration', settings.translationLang].join(',');
    try {
      const r = await fetch(`${API_BASE}/surah/${surahNum}/editions/${editions}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      const editions_data = data.data;
      if (!editions_data || editions_data.length < 2) throw new Error('Invalid response');

      const arabicEdition = editions_data[0];
      const translitEdition = editions_data[1];
      const transEdition = editions_data[2];

      const result = {
        surahNumber: surahNum,
        surahName: arabicEdition.surah?.englishName || `Surah ${surahNum}`,
        surahArabic: arabicEdition.surah?.name || '',
        surahType: arabicEdition.surah?.revelationType || '',
        numberOfAyahs: arabicEdition.numberOfAyahs || 0,
        ayahs: arabicEdition.ayahs.map((a, i) => ({
          number: a.numberInSurah,
          globalNumber: a.number,
          arabic: a.text,
          transliteration: translitEdition?.ayahs?.[i]?.text || '',
          translation: transEdition?.ayahs?.[i]?.text || '',
          juz: a.juz,
          page: a.page,
          hizbQuarter: a.hizbQuarter,
          sajda: a.sajda || false,
          surahNumber: surahNum,
          surahName: arabicEdition.surah?.englishName || `Surah ${surahNum}`,
          surahArabic: arabicEdition.surah?.name || '',
        })),
      };

      setCache(surahNum, result);
      return result;
    } catch (err) {
      console.error(`Failed to fetch Surah ${surahNum}:`, err);
      return null;
    }
  }

  // Fetch a single surah and return enriched ayahs with surah metadata
  async function fetchSurahAyahs(surahNum) {
    const data = await fetchSurah(surahNum);
    return data ? data.ayahs : [];
  }

  // ─── Juz/Page Fetching ────────────────────────────────────────
  async function fetchAyahsForJuz(juzNum) {
    const range = JUZ_RANGES[juzNum];
    if (!range) return [];

    const [startSurah, startAyah] = range.start;
    const [endSurah, endAyah] = range.end;

    // Fetch all surahs that overlap this juz
    const surahNums = [];
    for (let s = startSurah; s <= endSurah; s++) surahNums.push(s);

    const allAyahs = [];
    for (const s of surahNums) {
      const ayahs = await fetchSurahAyahs(s);
      allAyahs.push(...ayahs);
    }

    // Filter to only ayahs in this juz
    return allAyahs.filter(a => a.juz === juzNum);
  }

  async function fetchAyahsForPage(pageNum) {
    // Fetch surahs that could contain this page (estimate: page ~ 2 per surah on average)
    // We fetch progressively until we find the page
    const allAyahs = [];
    const fetchedSurahs = new Set();

    for (let s = 1; s <= SURAH_COUNT; s++) {
      const ayahs = await fetchSurahAyahs(s);
      const pageAyahs = ayahs.filter(a => a.page === pageNum);
      if (pageAyahs.length > 0) {
        allAyahs.push(...pageAyahs);
      }
      // If we've passed the target page and found ayahs, we're done
      if (ayahs.length > 0 && ayahs[ayahs.length - 1].page > pageNum && allAyahs.length > 0) {
        break;
      }
    }

    return allAyahs;
  }

  async function fetchAyahText(surah, ayah) {
    try {
      const r = await fetch(`${API_BASE}/ayah/${surah}:${ayah}/editions/quran-uthmani,en.transliteration,${settings.translationLang}`);
      if (!r.ok) throw new Error('API error');
      const data = await r.json();
      const editions = data.data;
      return {
        arabic: editions[0]?.text || '',
        transliteration: editions[1]?.text || '',
        translation: editions[2]?.text || '',
        surahName: editions[0]?.surah?.englishName || '',
        surahArabic: editions[0]?.surah?.name || '',
      };
    } catch (_) { return null; }
  }

  // ─── Rendering ────────────────────────────────────────────────
  function getFontFamily() {
    return FONTS[settings.font]?.family || FONTS.uthmani.family;
  }

  function getThemeStyles() {
    switch (settings.theme) {
      case 'light':
        return {
          bg: '#faf8f0', cardBg: '#ffffff', text: '#1a1a1a', subtext: '#555555',
          accent: '#d4a574', border: '#e0d8c8', verseBg: 'transparent',
          highlightBg: 'rgba(212,165,116,0.12)', highlightBorder: '#d4a574',
        };
      case 'sepia':
        return {
          bg: '#f4ecd8', cardBg: '#faf3e3', text: '#3d2b1f', subtext: '#6b5744',
          accent: '#8b5e3c', border: '#d4c4a8', verseBg: 'transparent',
          highlightBg: 'rgba(139,94,60,0.1)', highlightBorder: '#8b5e3c',
        };
      default: // dark
        return {
          bg: '#0a0a0f', cardBg: '#12121a', text: '#e8e0d4', subtext: '#a09080',
          accent: '#d4a574', border: '#2a2520', verseBg: 'transparent',
          highlightBg: 'rgba(212,165,116,0.08)', highlightBorder: '#d4a574',
        };
    }
  }

  function renderSurahHeader(surahData) {
    const t = getThemeStyles();
    return `
      <div class="quran-surah-header" style="
        text-align:center; padding:24px 16px; margin-bottom:16px;
        background:linear-gradient(135deg, ${t.cardBg}, ${t.bg});
        border:1px solid ${t.border}; border-radius:12px;
      ">
        <div style="font-size:16px;color:${t.subtext};margin-bottom:4px">
          ${surahData.surahType} · ${surahData.numberOfAyahs} Ayahs
        </div>
        <div style="
          font-family:${getFontFamily()}; font-size:36px; color:${t.accent};
          direction:rtl; line-height:1.6; margin:8px 0;
        ">${surahData.surahArabic}</div>
        <div style="font-size:18px;font-weight:600;color:${t.text}">
          ${surahData.surahName}
        </div>
        ${surahData.surahNumber !== 1 ? `
        <div style="
          font-family:${getFontFamily()}; font-size:22px; color:${t.subtext};
          direction:rtl; margin-top:8px; line-height:1.8;
        ">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
        ` : ''}
      </div>
    `;
  }

  function renderRangeHeader(label, ayahCount, mode) {
    const t = getThemeStyles();
    const icon = mode === 'juz' ? '📖' : '📄';
    return `
      <div class="quran-range-header" style="
        text-align:center; padding:20px 16px; margin-bottom:16px;
        background:linear-gradient(135deg, ${t.cardBg}, ${t.bg});
        border:1px solid ${t.border}; border-radius:12px;
      ">
        <div style="font-size:28px;margin-bottom:8px">${icon}</div>
        <div style="font-size:20px;font-weight:700;color:${t.accent}">${label}</div>
        <div style="font-size:14px;color:${t.subtext};margin-top:4px">
          ${ayahCount} Ayahs
        </div>
      </div>
    `;
  }

  function renderAyah(ayah, index) {
    const t = getThemeStyles();
    const isHighlighted = highlightedAyah === ayah.number;
    const verseNum = toArabicNumeral(ayah.number);

    // Show surah header inline when in juz/page mode and surah changes
    let surahBreak = '';
    if (navMode !== 'surah' && index > 0) {
      const prevAyah = currentAyahs[index - 1];
      if (prevAyah && prevAyah.surahNumber !== ayah.surahNumber) {
        surahBreak = `
          <div style="
            text-align:center; padding:16px 12px; margin:16px 0 8px;
            background:linear-gradient(135deg, ${t.cardBg}80, ${t.bg}80);
            border:1px solid ${t.border}; border-radius:10px;
          ">
            <div style="font-family:${getFontFamily()};font-size:24px;color:${t.accent};direction:rtl">
              ${ayah.surahArabic}
            </div>
            <div style="font-size:14px;font-weight:600;color:${t.text};margin-top:2px">
              ${ayah.surahName}
            </div>
          </div>
        `;
      }
    }

    return `
      ${surahBreak}
      <div class="quran-ayah" data-ayah="${ayah.number}" data-global="${ayah.globalNumber}" data-surah="${ayah.surahNumber}" data-index="${index}" style="
        padding:16px 12px; margin-bottom:4px; border-radius:8px;
        background:${isHighlighted ? t.highlightBg : t.verseBg};
        border-left:3px solid ${isHighlighted ? t.highlightBorder : 'transparent'};
        transition:all 0.3s ease; cursor:pointer;
      ">
        <div style="
          font-family:${getFontFamily()};
          font-size:${settings.textSize}px;
          line-height:${settings.lineSpacing};
          direction:rtl; text-align:right;
          color:${t.text};
          word-spacing:4px;
          ${isHighlighted ? `text-shadow:0 0 20px ${t.accent}40;` : ''}
        ">${ayah.arabic}</div>

        ${settings.showTransliteration && ayah.transliteration ? `
        <div style="
          font-size:${Math.max(14, settings.textSize - 10)}px;
          color:${t.subtext}; margin-top:6px;
          font-style:italic; line-height:1.5;
        ">${ayah.transliteration}</div>
        ` : ''}

        ${settings.showTranslation && ayah.translation ? `
        <div style="
          font-size:${Math.max(13, settings.textSize - 12)}px;
          color:${t.subtext}; margin-top:4px;
          line-height:1.6;
        ">${ayah.translation}</div>
        ` : ''}

        <div style="
          display:flex; justify-content:space-between; align-items:center;
          margin-top:6px; font-size:11px; color:${t.subtext}40;
        ">
          <span>${ayah.sajda ? '۩ Sajda' : ''}</span>
          <div style="display:flex;gap:6px;align-items:center">
            <button class="tadabbur-trigger" onclick="event.stopPropagation();QuranDisplay.openTadabbur(${ayah.surahNumber},${ayah.number},'${ayah.arabic.replace(/'/g, "\\'")}')" style="
              background:${t.border}; color:${t.subtext};
              padding:2px 8px; border-radius:10px; font-size:10px;
              border:none; cursor:pointer; transition:all 0.2s;
            " title="Tadabbur — Deep Reflection">تدبر</button>
            <span style="
              background:${t.border}; color:${t.subtext};
              padding:2px 8px; border-radius:10px; font-size:10px;
            ">${verseNum}</span>
          </div>
        </div>
      </div>
    `;
  }

  // Arabic numeral conversion
  function toArabicNumeral(num) {
    const arabicDigits = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
    return String(num).split('').map(d => arabicDigits[parseInt(d)] || d).join('');
  }

  // ─── Toolbar ──────────────────────────────────────────────────
  function renderToolbar(currentNum, total) {
    const t = getThemeStyles();

    // Mode selector buttons
    const modeBtn = (mode, label, icon) => `
      <button onclick="QuranDisplay.setNavMode('${mode}')" style="
        padding:5px 10px; border-radius:6px; font-size:12px; border:1px solid ${navMode === mode ? t.accent : t.border};
        background:${navMode === mode ? t.accent + '20' : t.cardBg};
        color:${navMode === mode ? t.accent : t.text}; cursor:pointer;
        transition:all 0.2s;
      ">${icon} ${label}</button>
    `;

    // Navigation dropdown based on mode
    let navSelect = '';
    if (navMode === 'surah') {
      navSelect = `
        <select onchange="QuranDisplay.goToSurah(+this.value)" style="
          padding:6px 8px;background:${t.cardBg};border:1px solid ${t.border};
          border-radius:6px;color:${t.text};font-size:13px;
        " id="quranSurahSelect">
          ${Array.from({length: 114}, (_, i) => `
            <option value="${i+1}" ${i+1 === currentSurah ? 'selected' : ''}>
              ${i+1}. ${getSurahNameLocal(i+1)}
            </option>
          `).join('')}
        </select>
      `;
    } else if (navMode === 'juz') {
      navSelect = `
        <select onchange="QuranDisplay.goToJuz(+this.value)" style="
          padding:6px 8px;background:${t.cardBg};border:1px solid ${t.border};
          border-radius:6px;color:${t.text};font-size:13px;
        " id="quranJuzSelect">
          ${Array.from({length: 30}, (_, i) => `
            <option value="${i+1}" ${i+1 === currentJuz ? 'selected' : ''}>
              Juz ${i+1} — ${getJuzLabel(i+1)}
            </option>
          `).join('')}
        </select>
      `;
    } else if (navMode === 'page') {
      navSelect = `
        <select onchange="QuranDisplay.goToPage(+this.value)" style="
          padding:6px 8px;background:${t.cardBg};border:1px solid ${t.border};
          border-radius:6px;color:${t.text};font-size:13px;
        " id="quranPageSelect">
          ${Array.from({length: 604}, (_, i) => `
            <option value="${i+1}" ${i+1 === currentPage ? 'selected' : ''}>
              Page ${i+1}
            </option>
          `).join('')}
        </select>
      `;
    }

    // Prev/Next label
    const prevLabel = navMode === 'surah' ? '← Prev' : navMode === 'juz' ? '← Prev Juz' : '← Prev Page';
    const nextLabel = navMode === 'surah' ? 'Next →' : navMode === 'juz' ? 'Next Juz →' : 'Next Page →';
    const prevFn = navMode === 'surah' ? 'QuranDisplay.prevSurah()' : navMode === 'juz' ? 'QuranDisplay.prevJuz()' : 'QuranDisplay.prevPage()';
    const nextFn = navMode === 'surah' ? 'QuranDisplay.nextSurah()' : navMode === 'juz' ? 'QuranDisplay.nextJuz()' : 'QuranDisplay.nextPage()';

    return `
      <div class="quran-toolbar" style="
        display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap;
        align-items:center; justify-content:space-between;
      ">
        <!-- Left: Navigation -->
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${modeBtn('surah', 'Surah', '📖')}
          ${modeBtn('juz', 'Juz', '📚')}
          ${modeBtn('page', 'Page', '📄')}
        </div>

        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <button onclick="${prevFn}" class="btn" style="
            padding:6px 12px;background:${t.cardBg};border:1px solid ${t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:13px;
          ">${prevLabel}</button>
          ${navSelect}
          <button onclick="${nextFn}" class="btn" style="
            padding:6px 12px;background:${t.cardBg};border:1px solid ${t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:13px;
          ">${nextLabel}</button>
        </div>

        <!-- Right: Display Controls -->
        <div style="display:flex;gap:6px;align-items:center">
          <button onclick="QuranDisplay.setTextSize(${settings.textSize - 2})" class="btn" style="
            padding:4px 8px;background:${t.cardBg};border:1px solid ${t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:14px;
          " title="Smaller">A-</button>
          <span style="font-size:12px;color:${t.subtext}">${settings.textSize}px</span>
          <button onclick="QuranDisplay.setTextSize(${settings.textSize + 2})" class="btn" style="
            padding:4px 8px;background:${t.cardBg};border:1px solid ${t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:14px;
          " title="Larger">A+</button>
          <button onclick="QuranDisplay.toggleTheme()" class="btn" style="
            padding:4px 8px;background:${t.cardBg};border:1px solid ${t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:13px;
          " title="Toggle theme">${settings.theme === 'dark' ? '☀️' : settings.theme === 'light' ? '🌙' : '📜'}</button>
          <button onclick="QuranDisplay.toggleTransliteration()" class="btn" style="
            padding:4px 8px;background:${settings.showTransliteration ? t.accent + '30' : t.cardBg};
            border:1px solid ${settings.showTransliteration ? t.accent : t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:11px;
          " title="Toggle transliteration">TR</button>
          <button onclick="QuranDisplay.toggleTranslation()" class="btn" style="
            padding:4px 8px;background:${settings.showTranslation ? t.accent + '30' : t.cardBg};
            border:1px solid ${settings.showTranslation ? t.accent : t.border};
            border-radius:6px;color:${t.text};cursor:pointer;font-size:11px;
          " title="Toggle translation">EN</button>
        </div>
      </div>
    `;
  }

  // ─── Main Render ──────────────────────────────────────────────
  async function render(containerId, surahNum) {
    const container = document.getElementById(containerId);
    if (!container) return;

    navMode = 'surah';
    currentSurah = surahNum || 1;
    currentJuz = 1;
    currentPage = 1;

    await renderContent(container);
  }

  async function renderContent(container) {
    const t = getThemeStyles();

    // Show loading
    container.innerHTML = `
      <div style="text-align:center;padding:48px;color:var(--text-secondary)">
        <div style="font-size:32px;margin-bottom:12px;animation:pulse 1.5s infinite">﷽</div>
        <div>Loading...</div>
      </div>
    `;

    await loadFont(settings.font);

    let ayahs = [];
    let headerHtml = '';

    if (navMode === 'surah') {
      const surahData = await fetchSurah(currentSurah);
      if (!surahData) {
        container.innerHTML = `<div style="text-align:center;padding:48px;color:#e74c3c">Failed to load. Check your connection.</div>`;
        return;
      }
      currentAyahs = surahData.ayahs;
      ayahs = surahData.ayahs;
      headerHtml = renderSurahHeader(surahData);
    } else if (navMode === 'juz') {
      const juzAyahs = await fetchAyahsForJuz(currentJuz);
      if (juzAyahs.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:48px;color:#e74c3c">Failed to load Juz ${currentJuz}.</div>`;
        return;
      }
      currentAyahs = juzAyahs;
      ayahs = juzAyahs;
      const label = `Juz ${currentJuz} — ${getJuzLabel(currentJuz)}`;
      headerHtml = renderRangeHeader(label, ayahs.length, 'juz');
    } else if (navMode === 'page') {
      const pageAyahs = await fetchAyahsForPage(currentPage);
      if (pageAyahs.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:48px;color:#e74c3c">Failed to load Page ${currentPage}.</div>`;
        return;
      }
      currentAyahs = pageAyahs;
      ayahs = pageAyahs;
      const label = `Page ${currentPage} of 604`;
      headerHtml = renderRangeHeader(label, ayahs.length, 'page');
    }

    // Build HTML
    let html = `
      <div class="quran-display" style="
        max-width:800px; margin:0 auto; padding:16px;
        font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif;
      ">
        ${renderToolbar(currentSurah, ayahs.length)}
        ${headerHtml}
        <div class="quran-ayahs" id="quranAyahs">
    `;

    ayahs.forEach((ayah, i) => {
      html += renderAyah(ayah, i);
    });

    html += `
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Setup verse click handlers
    container.querySelectorAll('.quran-ayah').forEach(el => {
      el.addEventListener('click', () => {
        const ayahNum = parseInt(el.dataset.ayah);
        const surahNum = parseInt(el.dataset.surah);
        highlightAyah(ayahNum);
        if (onVerseChange) onVerseChange(surahNum, ayahNum);
      });
    });
  }

  // ─── Juz Labels ───────────────────────────────────────────────
  function getJuzLabel(juz) {
    const labels = [
      '', 'Alif Lam Meem', 'Say He is Allah', 'Those Who Refuse', 'Lawan Natfih',
      'Warn Your Kin', 'Not Equal', 'Allah Forgives', 'Allah Defeats',
      'Return', 'Creation of Angels', 'Seek Help', 'Commands Revealed',
      'Indeed He', 'The Brotherhood', 'The Qiblah', 'Treatment of Orphans',
      'Speak Kindly', 'Resurrection', 'Prophets Sent', 'The Pilgrimage',
      'The Thunder', 'Signs of Allah', 'The Servants', 'The One',
      'Mountains Vanish', 'From the Night', 'Stories Told', 'Descend',
      'The Fray', 'Show Gratitude',
    ];
    return labels[juz] || '';
  }

  // ─── Local Surah Names ────────────────────────────────────────
  function getSurahNameLocal(num) {
    const names = [
      'Al-Fatiha','Al-Baqarah','Ali Imran','An-Nisa','Al-Ma\'idah',
      'Al-An\'am','Al-A\'raf','Al-Anfal','At-Tawbah','Yunus',
      'Hud','Yusuf','Ar-Ra\'d','Ibrahim','Al-Hijr',
      'An-Nahl','Al-Isra','Al-Kahf','Maryam','Taha',
      'Al-Anbiya','Al-Hajj','Al-Mu\'minun','An-Nur','Al-Furqan',
      'Ash-Shu\'ara','An-Naml','Al-Qasas','Al-Ankabut','Ar-Rum',
      'Luqman','As-Sajdah','Al-Ahzab','Saba\'','Fatir',
      'Ya-Sin','As-Saffat','Sad','Az-Zumar','Ghafir',
      'Fussilat','Ash-Shura','Az-Zukhruf','Ad-Dukhan','Al-Jathiyah',
      'Al-Ahqaf','Muhammad','Al-Fath','Al-Hujurat','Qaf',
      'Adh-Dhariyat','At-Tur','An-Najm','Al-Qamar','Ar-Rahman',
      'Al-Waqi\'ah','Al-Hadid','Al-Mujadilah','Al-Hashr','Al-Mumtahanah',
      'As-Saff','Al-Jumu\'ah','Al-Munafiqun','At-Taghabun','At-Talaq',
      'At-Tahrim','Al-Mulk','Al-Qalam','Al-Haqqah','Al-Ma\'arij',
      'Nuh','Al-Jinn','Al-Muzzammil','Al-Muddaththir','Al-Qiyamah',
      'Al-Insan','Al-Mursalat','An-Naba','An-Nazi\'at','Abasa',
      'At-Takwir','Al-Infitar','Al-Mutaffifin','Al-Inshiqaq','Al-Buruj',
      'At-Tariq','Al-A\'la','Al-Ghashiyah','Al-Fajr','Al-Balad',
      'Ash-Shams','Al-Layl','Ad-Duha','Ash-Sharh','At-Tin',
      'Al-Alaq','Al-Qadr','Al-Bayyinah','Az-Zalzalah','Al-Adiyat',
      'Al-Qari\'ah','At-Takathur','Al-Asr','Al-Humazah','Al-Fil',
      'Quraysh','Al-Ma\'un','Al-Kawthar','Al-Kafirun','An-Nasr',
      'Al-Masad','Al-Ikhlas','Al-Falaq','An-Nas',
    ];
    return names[num - 1] || `Surah ${num}`;
  }

  // ─── Navigation ───────────────────────────────────────────────
  function goToSurah(num) {
    if (num < 1 || num > 114) return;
    navMode = 'surah';
    currentSurah = num;
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container) renderContent(container);
  }

  function nextSurah() { goToSurah((currentSurah || 1) + 1); }
  function prevSurah() { goToSurah((currentSurah || 1) - 1); }

  function goToJuz(num) {
    if (num < 1 || num > 30) return;
    navMode = 'juz';
    currentJuz = num;
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container) renderContent(container);
  }

  function nextJuz() { goToJuz(currentJuz + 1); }
  function prevJuz() { goToJuz(currentJuz - 1); }

  function goToPage(num) {
    if (num < 1 || num > 604) return;
    navMode = 'page';
    currentPage = num;
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container) renderContent(container);
  }

  function nextPage() { goToPage(currentPage + 1); }
  function prevPage() { goToPage(currentPage - 1); }

  function setNavMode(mode) {
    if (mode === navMode) return;
    navMode = mode;
    // Re-render with current mode
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container) renderContent(container);
  }

  // ─── Verse Highlighting ───────────────────────────────────────
  function highlightAyah(ayahNum) {
    highlightedAyah = ayahNum;

    document.querySelectorAll('.quran-ayah').forEach(el => {
      el.style.background = '';
      el.style.borderLeftColor = 'transparent';
    });

    const target = document.querySelector(`.quran-ayah[data-ayah="${ayahNum}"]`);
    if (target) {
      const t = getThemeStyles();
      target.style.background = t.highlightBg;
      target.style.borderLeftColor = t.highlightBorder;

      if (settings.autoScroll) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    if (onVerseChange) onVerseChange(currentSurah, ayahNum);
  }

  // ─── Settings Controls ────────────────────────────────────────
  function setTextSize(size) {
    settings.textSize = Math.max(16, Math.min(48, size));
    saveSettings();
    refreshView();
  }

  function setFont(fontKey) {
    if (!FONTS[fontKey]) return;
    settings.font = fontKey;
    saveSettings();
    refreshView();
  }

  function setTheme(theme) {
    settings.theme = theme;
    saveSettings();
    refreshView();
  }

  function toggleTheme() {
    const themes = ['dark', 'light', 'sepia'];
    const idx = themes.indexOf(settings.theme);
    setTheme(themes[(idx + 1) % themes.length]);
  }

  function toggleTransliteration() {
    settings.showTransliteration = !settings.showTransliteration;
    saveSettings();
    refreshView();
  }

  function toggleTranslation() {
    settings.showTranslation = !settings.showTranslation;
    saveSettings();
    refreshView();
  }

  function refreshView() {
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container && currentAyahs.length > 0) {
      renderContent(container);
    }
  }

  // ─── Tadabbur Popup ────────────────────────────────────────────
  function openTadabbur(surah, ayah, arabicText) {
    if (typeof QuranTadabbur === 'undefined') {
      console.warn('QuranTadabbur not loaded');
      return;
    }
    document.querySelectorAll('.tadabbur-popup,.tadabbur-overlay').forEach(el => el.remove());
    const html = QuranTadabbur.renderTafsirPopup(surah, ayah, arabicText);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    document.body.appendChild(wrapper.firstElementChild);
    if (wrapper.firstElementSibling) document.body.appendChild(wrapper.firstElementSibling);
  }

  // ─── Jump to specific ayah (global number) ────────────────────
  async function jumpToAyah(surahNum, ayahNum) {
    navMode = 'surah';
    currentSurah = surahNum;
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container) {
      await renderContent(container);
      // Highlight after render
      setTimeout(() => highlightAyah(ayahNum), 300);
    }
  }

  // ─── Jump to juz and highlight ayah ───────────────────────────
  async function jumpToJuzAyah(juzNum, surahNum, ayahNum) {
    navMode = 'juz';
    currentJuz = juzNum;
    const container = document.getElementById('quran-display-container')
      || document.getElementById('quranDisplay');
    if (container) {
      await renderContent(container);
      setTimeout(() => highlightAyah(ayahNum), 300);
    }
  }

  // ─── Public API ───────────────────────────────────────────────
  loadSettings();

  return {
    render,
    goToSurah,
    nextSurah,
    prevSurah,
    goToJuz,
    nextJuz,
    prevJuz,
    goToPage,
    nextPage,
    prevPage,
    setNavMode,
    jumpToAyah,
    jumpToJuzAyah,
    highlightAyah,
    setTextSize,
    setFont,
    setTheme,
    toggleTheme,
    toggleTransliteration,
    toggleTranslation,
    fetchSurah,
    fetchAyahText,
    openTadabbur,
    getSettings: () => ({ ...settings }),
    setOnVerseChange: (fn) => { onVerseChange = fn; },
    getCurrentSurah: () => currentSurah,
    getCurrentAyahs: () => [...currentAyahs],
    getNavMode: () => navMode,
    getCurrentJuz: () => currentJuz,
    getCurrentPage: () => currentPage,
    FONTS,
    toArabicNumeral,
    getSurahNameLocal,
    JUZ_RANGES,
  };
})();

window.QuranDisplay = QuranDisplay;
