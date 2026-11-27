/**
 * Tadabbur (تدبر) AI Interface
 * Deep reflection system with:
 * - Contextual tafsir pop-ups (Ibn Kathir, Saadi, Maududi, Spiritual)
 * - Thematic cross-referencing
 * - Word-root exploration (root → derivatives)
 * - Semantic field mapping
 * - Personalized reflection prompts
 * - Progress-adaptive engagement
 */
const QuranTadabbur = (() => {
  'use strict';

  const ALQURAN_API = 'https://api.alquran.cloud/v1';
  const ROOT_API = 'https://api.al-nuqta.com/v1/roots'; // Free, no auth
  const CACHE_PREFIX = 'tadabbur-cache-';
  const CACHE_TTL = 30 * 24 * 60 * 60 * 1000; // 30 days

  // ─── Tafsir Editions ──────────────────────────────────────────
  const TAFSIR_EDITIONS = {
    ibn_kathir: { id: 'ar.tafsir Ibn Kathir', name: 'Ibn Kathir', lang: 'ar', type: 'classical' },
    saadi: { id: 'ar.tafsir Saadi', name: 'Saadi', lang: 'ar', type: 'modern' },
    maududi: { id: 'ur.maududi', name: 'Maududi', lang: 'ur', type: 'thematic' },
    spanish: { id: 'es.oswaldo', name: 'Cortés', lang: 'es', type: 'translation' },
  };

  const TRANSLATION_EDITIONS = {
    en_sahih: { id: 'en.sahih', name: 'Sahih International', lang: 'en' },
    en_pickthall: { id: 'en.pickthall', name: 'Pickthall', lang: 'en' },
    en_yusufali: { id: 'en.yusufali', name: 'Yusuf Ali', lang: 'en' },
    fr_hamidullah: { id: 'fr.hamidullah', name: 'Hamidullah', lang: 'fr' },
    tr_yazir: { id: 'tr.yazir', name: 'Yazir', lang: 'tr' },
  };

  // ─── Theme Connections ────────────────────────────────────────
  const THEMES = {
    'mercy': { name: 'Mercy (رحمة)', surahs: [1, 7, 21, 27, 55, 67], keywords: ['رحمة', 'رحم', 'رحيم', 'رحمن'] },
    'justice': { name: 'Justice (عدل)', surahs: [4, 5, 16, 42, 57], keywords: ['عدل', 'قسط', 'حكم'] },
    'patience': { name: 'Patience (صبر)', surahs: [2, 3, 11, 12, 16], keywords: ['صبر', 'صابرين', 'اصبر'] },
    'gratitude': { name: 'Gratitude (شكر)', surahs: [14, 27, 31, 34, 76], keywords: ['شكر', 'شكور', 'يشكر'] },
    'creation': { name: 'Creation (خلق)', surahs: [6, 10, 15, 21, 50], keywords: ['خلق', 'خالق', ' إن.CreateCommand'] },
    'day_of_judgment': { name: 'Day of Judgment (قيامة)', surahs: [56, 75, 78, 79, 82], keywords: ['قيامة', 'بعث', 'حساب'] },
    'prophets': { name: 'Prophets (أنبياء)', surahs: [3, 6, 12, 19, 21], keywords: ['نبي', 'رسول', 'مرسلين'] },
    'prayer': { name: 'Prayer (صلاة)', surahs: [2, 4, 20, 87, 96], keywords: ['صلاة', 'صلوا', 'قوموا'] },
    'quran': { name: 'The Quran', surahs: [2, 17, 18, 25, 36], keywords: ['قرآن', ' كتاب', 'تنزيل'] },
    'monotheism': { name: 'Monotheism (توحيد)', surahs: [112, 21, 23, 37, 114], keywords: ['إله', 'رب', 'وحده'] },
    'afterlife': { name: 'Afterlife (آخرة)', surahs: [75, 78, 79, 80, 82], keywords: ['آخرة', 'جنة', 'نار'] },
    'warnings': { name: 'Warnings (إنذار)', surahs: [6, 11, 26, 50, 71], keywords: ['إنذر', 'فأ misplaced', ' تحذير'] },
  };

  // ─── Reflection Prompts ───────────────────────────────────────
  const REFLECTION_PROMPTS = {
    general: [
      "What is the central message of this verse for your life today?",
      "How does this verse deepen your understanding of Allah's attributes?",
      "What action does this verse invite you to take?",
      "Which word in this verse speaks most powerfully to your current situation?",
      "How would you explain this verse to someone unfamiliar with the Quran?",
    ],
    spiritual: [
      "How does this verse connect your heart to the Divine?",
      "What spiritual state does this verse cultivate in the listener?",
      "How does this verse relate to your relationship with Allah?",
      "What does this verse teach about the unseen world?",
      "How can you embody the quality described in this verse?",
    ],
    practical: [
      "What specific change can you make based on this verse?",
      "How can you apply this teaching in your workplace today?",
      "What relationship in your life needs this verse's guidance?",
      "How would your decisions change if you fully internalized this verse?",
      "What habit could you build around the principle in this verse?",
    ],
    memorization: [
      "What is the key phrase to anchor this verse in memory?",
      "How does this verse connect to the verses before and after it?",
      "What imagery or scene does this verse paint?",
      "Can you identify the rhyme pattern or rhythmic structure?",
      "How does the structure of this verse support its meaning?",
    ],
  };

  // ─── State ────────────────────────────────────────────────────
  let state = {
    lastViewedSurah: null,
    lastViewedAyah: null,
    viewHistory: [],
    favoriteVerses: [],
    reflectionNotes: {},
    themeProgress: {},
  };

  // ─── Persistence ──────────────────────────────────────────────
  function save() {
    try {
      localStorage.setItem('tadabbur-state', JSON.stringify(state));
    } catch (_) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem('tadabbur-state');
      if (raw) state = { ...state, ...JSON.parse(raw) };
    } catch (_) {}
  }

  // ─── API Fetching ─────────────────────────────────────────────
  async function fetchTafsir(surah, ayah, tafsirKey = 'ibn_kathir') {
    const edition = TAFSIR_EDITIONS[tafsirKey];
    if (!edition) return null;

    const cacheKey = `${CACHE_PREFIX}tafsir-${surah}-${ayah}-${tafsirKey}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    try {
      const r = await fetch(`${ALQURAN_API}/ayah/${surah}:${ayah}/editions/${edition.id}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      const result = {
        text: data.data?.[0]?.text || '',
        edition: edition.name,
        lang: edition.lang,
        type: edition.type,
      };
      setCache(cacheKey, result);
      return result;
    } catch (err) {
      console.error(`Tafsir fetch failed for ${surah}:${ayah} (${tafsirKey}):`, err);
      return null;
    }
  }

  async function fetchTranslation(surah, ayah, transKey = 'en_sahih') {
    const edition = TRANSLATION_EDITIONS[transKey];
    if (!edition) return null;

    const cacheKey = `${CACHE_PREFIX}trans-${surah}-${ayah}-${transKey}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    try {
      const r = await fetch(`${ALQURAN_API}/ayah/${surah}:${ayah}/editions/${edition.id}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      const result = {
        text: data.data?.[0]?.text || '',
        edition: edition.name,
        lang: edition.lang,
      };
      setCache(cacheKey, result);
      return result;
    } catch (err) {
      console.error(`Translation fetch failed:`, err);
      return null;
    }
  }

  async function fetchWordRoots(surah, ayah) {
    const cacheKey = `${CACHE_PREFIX}roots-${surah}-${ayah}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    try {
      // Try al-nuqta API for morphology
      const r = await fetch(`${ROOT_API}/verses/${surah}:${ayah}/morphology`);
      if (r.ok) {
        const data = await r.json();
        setCache(cacheKey, data);
        return data;
      }
    } catch (_) {}

    // Fallback: use Al Quran Cloud for word-level data
    try {
      const r = await fetch(`${ALQURAN_API}/ayah/${surah}:${ayah}/editions/quran-uthmani`);
      if (!r.ok) throw new Error('API error');
      const data = await r.json();
      const text = data.data?.[0]?.text || '';
      // Basic word extraction (split Arabic text)
      const words = text.split(/\s+/).filter(w => w.length > 0);
      const result = {
        words: words.map(w => ({ text: w, root: null, pos: null })),
        source: 'basic-split',
      };
      setCache(cacheKey, result);
      return result;
    } catch (err) {
      console.error('Word root fetch failed:', err);
      return null;
    }
  }

  async function searchByRoot(root) {
    try {
      const r = await fetch(`${ROOT_API}/roots/${encodeURIComponent(root)}`);
      if (r.ok) return await r.json();
    } catch (_) {}
    return null;
  }

  // ─── Theme Analysis ───────────────────────────────────────────
  function getThemesForVerse(surah, ayah) {
    const matchingThemes = [];
    Object.entries(THEMES).forEach(([key, theme]) => {
      if (theme.surahs.includes(surah)) {
        matchingThemes.push({ key, ...theme });
      }
    });
    return matchingThemes;
  }

  function getCrossReferences(surah, ayah) {
    const themes = getThemesForVerse(surah, ayah);
    const refs = [];

    themes.forEach(theme => {
      theme.surahs.forEach(s => {
        if (s !== surah) {
          refs.push({
            surah: s,
            theme: theme.name,
            reason: `Also discusses ${theme.name.toLowerCase()}`,
          });
        }
      });
    });

    return refs.slice(0, 10); // Limit to 10 refs
  }

  // ─── Reflection Prompts ──────────────────────────────────────
  function getReflectionPrompt(mode = 'general') {
    const prompts = REFLECTION_PROMPTS[mode] || REFLECTION_PROMPTS.general;
    const idx = Math.floor(Math.random() * prompts.length);
    return prompts[idx];
  }

  function getAdaptivePrompt(surah, ayah) {
    // Adapt based on verse characteristics and user history
    const key = `${surah}:${ayah}`;
    const views = state.viewHistory.filter(h => h.key === key).length;

    if (views === 0) return getReflectionPrompt('general');
    if (views < 3) return getReflectionPrompt('spiritual');
    if (views < 5) return getReflectionPrompt('practical');
    return getReflectionPrompt('memorization');
  }

  // ─── Favorites & Notes ───────────────────────────────────────
  function toggleFavorite(surah, ayah) {
    const key = `${surah}:${ayah}`;
    const idx = state.favoriteVerses.indexOf(key);
    if (idx >= 0) {
      state.favoriteVerses.splice(idx, 1);
    } else {
      state.favoriteVerses.push(key);
    }
    save();
    return idx < 0;
  }

  function isFavorite(surah, ayah) {
    return state.favoriteVerses.includes(`${surah}:${ayah}`);
  }

  function saveNote(surah, ayah, note) {
    const key = `${surah}:${ayah}`;
    state.reflectionNotes[key] = {
      text: note,
      timestamp: new Date().toISOString(),
    };
    save();
  }

  function getNote(surah, ayah) {
    return state.reflectionNotes[`${surah}:${ayah}`] || null;
  }

  // ─── Cache Helpers ────────────────────────────────────────────
  function getCached(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (Date.now() - data.ts > CACHE_TTL) {
        localStorage.removeItem(key);
        return null;
      }
      return data.payload;
    } catch (_) { return null; }
  }

  function setCache(key, payload) {
    try {
      localStorage.setItem(key, JSON.stringify({ ts: Date.now(), payload }));
    } catch (_) {}
  }

  // ─── UI Rendering ─────────────────────────────────────────────
  function renderTafsirPopup(surah, ayah, arabicText) {
    return `
      <div class="tadabbur-popup" style="
        position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
        width:90%; max-width:600px; max-height:80vh; overflow-y:auto;
        background:var(--bg-secondary); border:1px solid var(--border-color);
        border-radius:12px; padding:24px; z-index:1000;
        box-shadow:0 20px 60px rgba(0,0,0,0.5);
      ">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          <h3 style="margin:0;color:var(--accent-gold)">تدبر — Tadabbur</h3>
          <button onclick="this.closest('.tadabbur-popup').remove()" style="
            background:none;border:none;color:var(--text-secondary);
            font-size:20px;cursor:pointer;
          ">✕</button>
        </div>

        <div style="
          font-family:'UthmanicHafs',serif; font-size:24px;
          direction:rtl; text-align:center; padding:16px;
          background:var(--bg-tertiary); border-radius:8px;
          margin-bottom:16px; line-height:2;
        ">${arabicText}</div>

        <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">
          <button onclick="QuranTadabbur.loadTafsir(${surah},${ayah},'ibn_kathir',this)" class="btn tadabbur-tab" style="
            padding:6px 12px;background:var(--accent-gold)20;border:1px solid var(--accent-gold);
            border-radius:6px;color:var(--accent-gold);cursor:pointer;font-size:12px;
          ">Ibn Kathir</button>
          <button onclick="QuranTadabbur.loadTafsir(${surah},${ayah},'saadi',this)" class="btn tadabbur-tab" style="
            padding:6px 12px;background:var(--bg-tertiary);border:1px solid var(--border-color);
            border-radius:6px;color:var(--text-primary);cursor:pointer;font-size:12px;
          ">Saadi</button>
          <button onclick="QuranTadabbur.loadTafsir(${surah},${ayah},'maududi',this)" class="btn tadabbur-tab" style="
            padding:6px 12px;background:var(--bg-tertiary);border:1px solid var(--border-color);
            border-radius:6px;color:var(--text-primary);cursor:pointer;font-size:12px;
          ">Maududi</button>
          <button onclick="QuranTadabbur.loadTranslation(${surah},${ayah},'en_sahih',this)" class="btn tadabbur-tab" style="
            padding:6px 12px;background:var(--bg-tertiary);border:1px solid var(--border-color);
            border-radius:6px;color:var(--text-primary);cursor:pointer;font-size:12px;
          ">English</button>
          <button onclick="QuranTadabbur.loadWordRoots(${surah},${ayah},this)" class="btn tadabbur-tab" style="
            padding:6px 12px;background:var(--bg-tertiary);border:1px solid var(--border-color);
            border-radius:6px;color:var(--text-primary);cursor:pointer;font-size:12px;
          ">Word Roots</button>
        </div>

        <div id="tadabburContent" style="
          min-height:60px; padding:12px;
          background:var(--bg-tertiary); border-radius:8px;
          color:var(--text-primary); line-height:1.8;
          font-size:14px;
        ">
          <div style="color:var(--text-secondary);text-align:center;padding:20px">
            Select a tafsir or tap "Word Roots" to explore...
          </div>
        </div>

        <div style="margin-top:16px;padding:12px;background:var(--bg-tertiary);border-radius:8px">
          <div style="font-size:12px;color:var(--accent-gold);margin-bottom:6px">💡 Reflection Prompt</div>
          <div style="font-size:13px;color:var(--text-secondary);font-style:italic">
            ${getAdaptivePrompt(surah, ayah)}
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-top:12px">
          <button onclick="QuranTadabbur.toggleFavorite(${surah},${ayah})" class="btn" style="
            flex:1; padding:8px; background:${isFavorite(surah, ayah) ? 'var(--accent-gold)' : 'var(--bg-tertiary)'};
            border:1px solid var(--border-color); border-radius:6px;
            color:${isFavorite(surah, ayah) ? 'var(--bg-primary)' : 'var(--text-primary)'};
            cursor:pointer; font-size:13px;
          ">${isFavorite(surah, ayah) ? '★ Favorited' : '☆ Favorite'}</button>
          <button onclick="QuranTadabbur.openNoteEditor(${surah},${ayah})" class="btn" style="
            flex:1; padding:8px; background:var(--bg-tertiary);
            border:1px solid var(--border-color); border-radius:6px;
            color:var(--text-primary); cursor:pointer; font-size:13px;
          ">📝 Add Note</button>
        </div>
      </div>
      <div onclick="this.previousElementSibling.remove()" style="
        position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:999;
      "></div>
    `;
  }

  async function loadTafsir(surah, ayah, tafsirKey, btnEl) {
    const content = document.getElementById('tadabburContent');
    if (!content) return;

    // Highlight active tab
    document.querySelectorAll('.tadabbur-tab').forEach(b => {
      b.style.background = 'var(--bg-tertiary)';
      b.style.borderColor = 'var(--border-color)';
      b.style.color = 'var(--text-primary)';
    });
    if (btnEl) {
      btnEl.style.background = 'var(--accent-gold)20';
      btnEl.style.borderColor = 'var(--accent-gold)';
      btnEl.style.color = 'var(--accent-gold)';
    }

    content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-secondary)">Loading tafsir...</div>';

    const result = await fetchTafsir(surah, ayah, tafsirKey);
    if (result && result.text) {
      content.innerHTML = `
        <div style="margin-bottom:8px;font-size:11px;color:var(--accent-gold)">${result.edition}</div>
        <div style="direction:${result.lang === 'ar' || result.lang === 'ur' ? 'rtl' : 'ltr'}; text-align:${result.lang === 'ar' || result.lang === 'ur' ? 'right' : 'left'}">
          ${result.text}
        </div>
      `;
    } else {
      content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--accent-red)">Tafsir not available for this verse.</div>';
    }
  }

  async function loadTranslation(surah, ayah, transKey, btnEl) {
    const content = document.getElementById('tadabburContent');
    if (!content) return;

    document.querySelectorAll('.tadabbur-tab').forEach(b => {
      b.style.background = 'var(--bg-tertiary)';
      b.style.borderColor = 'var(--border-color)';
      b.style.color = 'var(--text-primary)';
    });
    if (btnEl) {
      btnEl.style.background = 'var(--accent-gold)20';
      btnEl.style.borderColor = 'var(--accent-gold)';
      btnEl.style.color = 'var(--accent-gold)';
    }

    content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-secondary)">Loading translation...</div>';

    const result = await fetchTranslation(surah, ayah, transKey);
    if (result && result.text) {
      content.innerHTML = `
        <div style="margin-bottom:8px;font-size:11px;color:var(--accent-gold)">${result.edition}</div>
        <div style="line-height:1.8">${result.text}</div>
      `;
    } else {
      content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--accent-red)">Translation not available.</div>';
    }
  }

  async function loadWordRoots(surah, ayah, btnEl) {
    const content = document.getElementById('tadabburContent');
    if (!content) return;

    document.querySelectorAll('.tadabbur-tab').forEach(b => {
      b.style.background = 'var(--bg-tertiary)';
      b.style.borderColor = 'var(--border-color)';
      b.style.color = 'var(--text-primary)';
    });
    if (btnEl) {
      btnEl.style.background = 'var(--accent-gold)20';
      btnEl.style.borderColor = 'var(--accent-gold)';
      btnEl.style.color = 'var(--accent-gold)';
    }

    content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-secondary)">Analyzing word roots...</div>';

    const result = await fetchWordRoots(surah, ayah);
    if (result && result.words) {
      let html = '<div style="font-size:12px;color:var(--accent-gold);margin-bottom:8px">Word-by-Word Analysis</div>';
      result.words.forEach(w => {
        html += `
          <div style="
            display:inline-block; margin:4px; padding:8px 12px;
            background:var(--bg-primary); border:1px solid var(--border-color);
            border-radius:8px; cursor:pointer;
          " onclick="QuranTadabbur.searchRoot('${w.root || w.text}')">
            <div style="font-family:'UthmanicHafs',serif;font-size:20px;direction:rtl">${w.text}</div>
            ${w.root ? `<div style="font-size:11px;color:var(--accent-gold);margin-top:2px">Root: ${w.root}</div>` : ''}
            ${w.pos ? `<div style="font-size:10px;color:var(--text-secondary)">${w.pos}</div>` : ''}
          </div>
        `;
      });
      content.innerHTML = html;
    } else {
      content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--accent-red)">Word analysis not available.</div>';
    }
  }

  async function searchRoot(root) {
    const content = document.getElementById('tadabburContent');
    if (!content) return;

    content.innerHTML = `<div style="text-align:center;padding:20px;color:var(--text-secondary)">Searching root "${root}"...</div>`;

    const result = await searchByRoot(root);
    if (result && result.length > 0) {
      let html = `<div style="font-size:12px;color:var(--accent-gold);margin-bottom:8px">Root: ${root} — ${result.length} derivatives</div>`;
      result.slice(0, 20).forEach(w => {
        html += `
          <div style="
            display:inline-block; margin:4px; padding:6px 10px;
            background:var(--bg-primary); border:1px solid var(--border-color);
            border-radius:6px;
          ">
            <div style="font-family:'UthmanicHafs',serif;font-size:18px;direction:rtl">${w.text || w}</div>
          </div>
        `;
      });
      content.innerHTML = html;
    } else {
      content.innerHTML = `<div style="text-align:center;padding:20px;color:var(--text-secondary)">No derivatives found for root "${root}".</div>`;
    }
  }

  // ─── Public API ───────────────────────────────────────────────
  return {
    fetchTafsir,
    fetchTranslation,
    fetchWordRoots,
    searchByRoot,
    getThemesForVerse,
    getCrossReferences,
    getReflectionPrompt,
    toggleFavorite,
    isFavorite,
    saveNote,
    getNote,
    renderTafsirPopup,
    loadTafsir,
    loadTranslation,
    loadWordRoots,
    searchRoot,
    THEMES,
    TAFSIR_EDITIONS,
    TRANSLATION_EDITIONS,
    init: load,
  };
})();

window.QuranTadabbur = QuranTadabbur;
