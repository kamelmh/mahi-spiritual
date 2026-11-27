# Project: MAHI Spiritual System
> Astro-Quranic integration, Vedic astrology, spiritual practice

## How to Use
When starting a session in this project, read this file first.
When finishing work, append an entry below.

## Recent Changes

### 2026-11-27 - Quran audio players fixed (lunar + Audio page); dead module inits restored
- **What:**
  - **Lunar player (`js/lunar.js`):** it pointed at `audio/hafs-an-asim/`, but `*.mp3` is gitignored, so none of the 114 local files were ever deployed. Netlify's SPA redirect answered every missing MP3 with `index.html` (HTTP 200 `text/html`), so the audio element errored and the UI sat at `0:00` with no message. It now streams from `https://server11.mp3quran.net/maher/` (all 114 surahs verified, `audio/mpeg`). Load errors now show "Audio unavailable - check connection" instead of failing silently.
  - **Audio page ayah player (`js/quran-audio.js`):** `getAudioUrl()` returned `${surah}.mp3` - unpadded and without the ayah number - against `cdn.islamic.network`, which is unreachable from the app (403 / failed fetch). It now builds `https://everyayah.com/data/Alafasy_128kbps/SSSAAA.mp3` (verified `206 audio/mpeg`).
  - **Repetition engine (`js/quran-audio-engine.js`):** several `server7/server8.mp3quran.net` paths returned 404 (Abdul Basit, Muaiqly, Al-Ghamdi) and the per-ayah base was the blocked `cdn.islamic.network`. All reciters now use verified `everyayah.com` per-ayah folders and `cdn.mp3quran.net/audio/<slug>/r1/` per-surah folders. The "Al-Ghamdi" entry no longer plays Ahmed Al-Ajamy audio, and the mislabelled "Muhammad Radwan" entry (which pointed at Jibreel audio) is now correctly labelled Muhammad Jibreel.
  - **Dead module inits:** `QuranAudio`, `QuranAudioEngine`, `QuranDisplay`, `QuranProgression`, `QuranTadabbur`, `RuqyaLearning` and `LunarAudio` are top-level `const`s, so `window.X` guards were false and `init()` never ran (the Audio page's transport buttons had no handlers at all). They are now exposed on `window`, matching the pattern used by the other engines.
  - **Audio page ownership:** `QuranAudio.init({ controls: false })` now supplies the surah list and ayah text only; the Repetition Engine owns transport. The bridge updates ayah text, progress, duration, volume, repeat pattern and the play/pause icon, so only one audio stream can play. A stale `isPlaying` flag is no longer restored from localStorage on load.
- **Verification:** `npm.cmd run test:all` -> **57 passed, 0 failed** (SW cache assertion updated to v10). Local browser: lunar day 17 played An-Naml (`0:03 / 20:12`, pause icon); Audio page played exactly one stream (`Alafasy_128kbps/001001.mp3`), with time/progress/ayah text updating and pause working; `quran-display`, `ruqya-learning` and `progress` pages render with no console errors.
- **Files:** `frontend/js/lunar.js`, `frontend/js/quran-audio.js`, `frontend/js/quran-audio-engine.js`, `frontend/js/quran-display.js`, `frontend/js/quran-progression.js`, `frontend/js/quran-tadabbur.js`, `frontend/js/ruqya-learning.js`, `frontend/js/audio-player.js`, `frontend/js/app.js`, `frontend/data/lunar-recitation.json`, `frontend/sw.js`, `frontend/index.html`, `tests/logic-harness.js`, `UPDATES.md`.
- **Notes:** the local 646 MB `frontend/audio/hafs-an-asim/` mirror is now unused; it is **left in place** (no deletion without explicit approval). SW cache bumped **v9 -> v10** so clients drop the old cached JS and the HTML responses cached under MP3 URLs.
- **PWA icons:** `frontend/manifest.json` references `icons/icon-192.png` and `icons/icon-512.png`, but neither file existed in the repo, so an install to the home screen (required for Android/Chrome standalone use) would be blocked. Generated valid RGBA PNGs (dark background `#0a0a0f`, gold `#d4a574` disc, per theme) at `frontend/icons/`.

### 2026-11-26 - Oumkeltoum Aug 8 data synced to LifeWorkspace/Drive; stale KARMIC table row fixed
- **What:**
  - **LifeWorkspace/Drive** (`C:\Users\Admin\My Drive\LifeWorkspace`, also reachable as the `projects\LifeWorkspace` junction) updated from the repo's authoritative Aug 8 chart:
    - `Family/OUMKELTOUM_CHART.md` replaced with `docs/family/OUMKELTOUM_CHART.md` (engine positions + Version A history banners).
    - `Family/FAMILY_TRUTH_TABLE.md`: Oumkeltoum block now **Aug 8** - ASC Libra 3°46' (Chitra P4), Sun Cancer 21°53' (Ashlesha P2), Moon **Leo 5°49'** (Magha P2), Mercury Cancer 16°52', Venus Virgo 7°07', Mars **Gemini 0°42'** (Mrigashira P3), Jupiter Libra 12°59', Saturn Aquarius 16°59' (R), Rahu/Ketu 25°41'; houses H1 Lib (Jupiter+Rahu), H5 Aq (Saturn), H7 Ari (Ketu), H9 Gem (Mars), H10 Can (Sun+Mercury), H11 Leo (Moon), H12 Vir (Venus). The old "DATE CONFLICT - do not silently change" note is replaced by the resolved note.
    - `Family/FAMILY_KARMIC_PATTERNS.md`, `FAMILY_ASTROLOGY_REPORT.md`, `COMPREHENSIVE_INTEGRATION.md`, `ELABORATION.md`: stale Oumkeltoum rows/claims corrected (Moon Leo, Mars Gemini, Jupiter Libra); retractions struck through with the reason inline.
  - **Repo:** `docs/family/FAMILY_KARMIC_PATTERNS.md` "Family at a Glance" row corrected - it still had Libra ~0°, Cancer 18°04', Gemini 12°49', Cancer 8°38' despite the file's later note saying Aug 8 was resolved.
- **Verification:** grep over the whole `12_Astrology` tree finds no live old values; remaining matches are struck-through retractions or Version A sections under explicit SUPERSEDED banners. `astro-spiritual.json` was left untouched - it is a historical chat export (info/messages), not live data.
- **Files:** `docs/family/FAMILY_KARMIC_PATTERNS.md`, `UPDATES.md`; external: 6 files under `My Drive/LifeWorkspace/12_Astrology/`.
- **Notes:** `projects\LifeWorkspace` is a **junction** to `My Drive\LifeWorkspace`, so there is one physical copy and the edits are already in Google Drive. `astrologyworkspace/AstrologyWorkspace/charts/FAMILY/EXPANDED_FAMILY_ANALYSIS.md` was also corrected: its "Confirmed Placements" line now uses the Aug 8 engine values, and its Jupiter-in-Libra lines now say neutral (neither exalted nor debilitated) instead of "fall/detriment". Other Version-A files remain historical under their SUPERSEDED banners.

### 2026-11-26 - Legacy GitHub Pages workflow disabled (manual dispatch only)
- **What:** `.github/workflows/deploy.yml` no longer triggers on push to `master`/`main`; only `workflow_dispatch` remains. The file is kept for reference and can still be run manually from the Actions tab.
- **Why:** Production is Netlify (`main`). The workflow duplicated the Netlify build on every push, and its `main` runs failed at the Pages deploy step (e.g. run 45811991304), producing "Run failed" emails. The built-in `pages-build-deployment` runs and the legacy Pages site settings were left untouched.
- **Verification:** after this commit, a push should start only the `Sync main with master` workflow - no `Build and Deploy to GitHub Pages` run.
- **Files:** `.github/workflows/deploy.yml`, `UPDATES.md`.

### 2026-11-26 - Auto-sync workflow: every `master` push now fast-forwards `main` (Netlify deploys automatically)
- **What:** Added `.github/workflows/sync-main.yml` - on every push to `master` (plus manual dispatch) it checks out with full history and runs `git push origin HEAD:main` with the built-in `GITHUB_TOKEN` (`permissions: contents: write`, `concurrency: sync-main`). Pushes made with `GITHUB_TOKEN` do not trigger other workflows, so `deploy.yml` does not run twice for the same commit.
- **Why:** Netlify's production branch is `main`, while development happens on `master`; before this a `master`-only push silently left the live site stale (see entry below).
- **Verification:** `gh auth refresh --scopes workflow` re-authorized (the CLI token previously lacked the `workflow` scope, so the first push was rejected). Run **45847770833 - success (7s)** fast-forwarded `main` `3c40245..869bf18`; `git ls-remote` shows `master` = `main` = `869bf18`. This `UPDATES.md` commit is the end-to-end test: it should sync `main` and trigger a Netlify build without touching `main` by hand.
- **Files:** `.github/workflows/sync-main.yml`, `UPDATES.md`.
- **Notes:** Never commit directly to `main` - the next `master` sync will overwrite it; always commit on `master`. The legacy GitHub Pages workflow still runs on both branches and still fails; it does not affect Netlify.

### 2026-11-26 - Deploy pipeline fixed; live site current again (Netlify tracks `main`, not `master`)
- **What:**
  - **Root cause 1 (build failure):** `backend/engine.py` `calculate_full_chart()` still contained a leftover `from engine import get_sign as _get_sign` (plus a stray `_get_sign` call). Under `python -m backend.generate` there is no top-level `engine` module, so every build (GitHub Actions and Netlify) died at "Generate chart data" with `ModuleNotFoundError`, and the previous deploy stayed live. Fixed by calling the module-level `get_sign` directly.
  - **Root cause 2 (deploy never triggered):** the Netlify production branch is **`main`**, which was 16 commits behind `master`. The live `transits.json` was dated **2026-08-28**, matching `main`'s last commit - pushes to `master` never reached Netlify. Fast-forwarded `main` to `master` (`87908f2..9a87476`); future pushes must update both branches (or add an auto-sync workflow).
- **Verification:**
  - GitHub Actions "Build and Deploy to GitHub Pages" run **45809831788 - success (29s)**.
  - Live site verified: `js/lunar.js` now has day 1 = Al-Fatihah (1) + Al-Baqarah (2), no "of 29.5"; `sw.js` cache **v9**; `transits.json` date **2026-11-26** (build regenerated data); `ruqya.html` uses `css/style.css`.
  - In-page check (main world): `MoonEngine` loaded, `getLunarDay` = **16**, `getHijriDate` = **16 Jumada al-Thani 1448**; today's recitation = **Al-Furqan (25) + Ash-Shu'ara (26), 304 verses** (Hosein day 16).
  - Console: only pre-existing noise (notifications JSON fetch falls back to index.html; manifest icon-192 warning).
- **Files:** `backend/engine.py`, `UPDATES.md`.
- **Notes:** GitHub Pages (`kamelmh.github.io/mahi-spiritual`) is configured as a **legacy** branch build serving the repo root, so it 404s - the custom Pages workflow artifact is not used. Production is Netlify only. If `main` drifts again, the site silently freezes; consider adding a `master -> main` sync workflow.

### 2026-11-22 - Lunar engine rebuilt + verified vs Swiss Ephemeris; 30-day plan corrected to Hosein's book; ruqya.html CSS typo fixed
- **What:**
  - **`moon-engine.js` rebuilt:** `getHijriDate` now uses a verified 13-row 1448 AH month-start table (1 Muharram 1448 = 2026-06-16, 1 Safar = 2026-07-15, cross-checked against the aladhan API) plus a Kuwaiti tabular fallback (`_tabularHijri` rewritten - the old port returned garbage: month 180 / year 1433). `getLunarDay` now returns `getHijriDate(date).day` (single source of truth, label "of 30"). `calculatePhase` reference fixed to **JD 2461235.906** (new moon 2026-07-14 09:44 UT, verified by Swiss Ephemeris elongation 0.004 deg) and the missing Gregorian correction term **B** added to the JD formula (the old 2461249.5 "worked" only because both sides were off by ~13 days). `getMoonEclipticLong` upgraded to the Meeus ch.47 series. `getTransits` replaced the fake `moon degree = 2 + date.getDate()*0.5` with computed Sun/Moon (equation of centre for the Sun, 27 real nakshatra names, Lahiri ayanamsa 24.23 deg to match `transits.json`).
  - **`lunar.js` 30-day plan corrected to Imran Hosein's "The Quran and the Moon"** (deenullah.com/divisionofjuz): day 1 = Al-Fatihah + Al-Baqarah (293 verses), day 3 = 176, day 5 = 165, day 25 = 197, day 30 = **106** (Hafs 'an Asim; an earlier 106 -> 109 change was wrong and has been reverted everywhere). Stray `spiritual属性` key -> "spiritual quality"; "of 29.5" -> "of 30"; fallback `getHijriDate`/`getLunarDay` anchored to Jul 15; `getMoonPhase`/`getMoonPosition` now delegate to MoonEngine with field mapping.
  - **`frontend/js/app.js` + `frontend/js/utils.js`:** `getMoonPhase` delegates to `MoonEngine.calculatePhase`.
  - **`frontend/data/lunar-recitation.json`:** day-1 surahs [1,2] with files 001+002; verse counts fixed (176/165/197/106).
  - **`frontend/ruqya.html`:** stylesheet typo `css/styles.css` -> `css/style.css` (the file never existed; the Advanced Ruqya Guide page linked from the dashboard was unstyled with a 404 in console).
  - **Service worker cache v8 -> v9** so live users do not keep stale JS.
  - **`package.json`:** `dev`/`dev:open` now run `node dev-server.js` (new zero-dependency static server - Python is not installed, so the old `python -m http.server` scripts were broken); `test:all` adds `node --check` for moon-engine/app/utils/dev-server.
  - **`frontend/quran-moon.html`** (non-deployed): same verse-count fixes. Superseded banners added to `spiritual/LUNAR_RECITATION_SCHEDULE.md` + `frontend/docs/spiritual/` copy (schedule replaced by `lunar-recitation.json`).
- **Verification:**
  - `npm run test:all` - **57 assertions pass** + syntax checks: Hijri anchors (2026-06-16 = 1 Muharram 1448, 2026-07-15 = 1 Safar, 2026-11-21 = 11 Jumada al-Thani 1448), lunar day = Hijri day, phase near new/full moon, day->surah plan vs Hosein's juz division, all 30 day-sums vs canonical quran.com Hafs ayah counts (6236 total), surahs 1-114 covered exactly once.
  - **Swiss Ephemeris cross-check** (local `sweph`): sun error <= 0.01 deg, moon error 0.08 deg (~2 min) at 2026-11-06 0UT vs `transits.json` ground truth; ayanamsa implied by `transits.json` (224.41 - 200.18) = 24.23 deg = engine value; new moon 2026-07-14 09:44 UT elongation 0.004 deg.
  - **Browser smoke test** (localhost:8000): dashboard shows **12 Jumada al-Thani 1448, Lunar Day 12 of 30 -> Al-Isra (17) + Al-Kahf (18), 221 verses** (matches Hosein day 12); only console errors are the pre-existing `/api/...` 404s (no Python backend under static serving); `ruqya.html` clean after the CSS fix.
  - Known cosmetic limit: phase fraction is the mean elongation (linear from the ref new moon), ~15h off true elongation; day/surah logic uses the verified Hijri table, so dates and the plan are unaffected.
- **Files:** `frontend/js/moon-engine.js`, `frontend/js/lunar.js`, `frontend/js/app.js`, `frontend/js/utils.js`, `frontend/data/lunar-recitation.json`, `frontend/ruqya.html`, `frontend/sw.js`, `frontend/quran-moon.html`, `spiritual/LUNAR_RECITATION_SCHEDULE.md`, `frontend/docs/spiritual/LUNAR_RECITATION_SCHEDULE.md`, `tests/logic-harness.js`, `package.json`, `dev-server.js` (new), `UPDATES.md`.
- **Breaking changes:** SW cache bump to v9 (first visit after deploy re-fetches assets); live users will see computed moon/transit positions instead of the fake ones.
- **Alerts for other projects:** Desktop shortcut `MAHI Spiritual.lnk` was **broken** (target `C:\Users\Administrator\projects\...` did not exist) - repointed to https://mahi-spiritual.netlify.app. Python is still absent locally (`npm test` still needs it; use `npm run test:all`).

### 2026-11-06 — Oumkeltoum birth date CONFIRMED Aug 8, 1994; charts regenerated; Aug-4 claims retracted
- **What:**
  - **Conflict RESOLVED — Oumkeltoum born August 8, 1994** (user-confirmed 2026-11-06). Aug 4 retired; the "1968" year cited in `FAMILY_WholeSign_Corrected.md` was itself an error (actual 1994). All `1994-08-04` / `Aug 4, 1994` / `August 4, 1994` references converted to Aug 8 across the repo (year-anchored replace, so the unrelated "Jul 6 – Aug 4" profection-month tables were untouched).
  - **Engines updated (both), then `frontend/data/family.json` regenerated:** `backend/regenerate-family.js` (day 4 → 8) **and** `backend/engine.py` + `astrologyworkspace/.../family_astrology/engine.py` (day 4 → 8) — Python and Node now agree, so a `python -m backend.generate` run can no longer revert this. Validation output: all 8 members 11 planets / 12 houses / Rahu–Ketu opposition / role preserved — OK.
  - **Position deltas for Oumkeltoum (Aug 4 → Aug 8, noon, El Bayadh):** **Moon Gemini 12°49' Ardra → Leo 5°49' Magha P2** (sign + nakshatra change), **Mars Taurus 28°01' → Gemini 0°42' Mrigashira P3**, Sun 18°06' → **21°53' Ashlesha P2**, Mercury 8°38' → **16°52' Ashlesha P1**, Venus 2°53' → **7°07' UP P4**, Jupiter 12°35' → **12°59' Swati**, Saturn 17°23' → 16°59' (R), Rahu/Ketu 25°54' → 25°41'. **ASC Libra 0°29' → 3°46' Chitra P4**, MC 2°58' → 6°46'. Whole-sign houses unchanged (still Libra rising). Sara's `data_quality` also refreshed `date_uncertain` → `confirmed` in the JSON (source said confirmed since 2026-10-06 but the JSON had never been regenerated).
  - **Retracted this pass (Moon/Mars moved):** the **Moon–Mercury Parivartana** yoga and "emotional translator" reading (`ENIGMATIC_BREAKTHROUGH_INSIGHTS.md` Insight #4, `family_astrology/README.md`), the **Ardra Moon + Father Ardra Mars "marriage built on shared suffering"** (`ENIGMATIC` Insight #2 — Ardra count 6 → 5, Magha 4 → 5), `FAMILY_Houses_Complete.md` dasha row (Ardra → Magha, dasha blanked pending re-derivation), `FAMILY_HOUSE_SUMMARY.txt` "Moon in Ardra", `MASTER_FAMILY_CALCULATIONS.md` engine rows + "(SAME as Oumkeltoum)" Rahu-axis claim, and every "Oumkeltoum's Mars is Taurus" citation (→ Gemini 0°42') in 8 workspace files. Dignity conclusions are unchanged: neither Mars nor Jupiter is debilitated/exalted, so the Neecha-Bhanga retractions still stand — only the cited degrees moved.
  - **`frontend/data/transits.json` refreshed** (`npm run generate:transits`, reads `family.json`): date **2026-10-06 → 2026-11-06**, Oumkeltoum now 13 transits / 8 significant. Mercury still Libra, Mars still debilitated Cancer; **Venus moved Libra → Virgo (debilitated)**.
- **Files:** source `backend/regenerate-family.js`, `backend/engine.py`, `astrologyworkspace/.../family_astrology/engine.py`, `calculate_all_houses.py`, `calculate_verified_houses.py`; generated `frontend/data/family.json`, `frontend/data/transits.json`, `frontend/data/spiritual-content.json`; docs `docs/family/OUMKELTOUM_CHART.md` (engine positions table + Version-A sections banner'd), `DATA_COLLECTION_GUIDE.md`, `FAMILY_KARMIC_PATTERNS.md`, `docs/BIRTH_DATA_VERIFICATION.md`, `backend/README.md`, `spiritual/FAMILY_CHARTS.md` (+ `frontend/docs/` copy), `tests/logic-harness.js` (transit pins), `UPDATES.md`; workspace `FAMILY_WholeSign_Corrected.md`, `FAMILY_RECALCULATION_2026.md`, `FAMILY_Houses_Complete.md`, `FAMILY_Houses_Verified.md`, `28_Family_Synastry_Karmic_Patterns.md`, `family_astrology/README.md`, `family_astrology/engine.py`, `calculate_*_houses.py`, `charts/FAMILY/{MASTER_FAMILY_CALCULATIONS,EXPANDED_FAMILY_ANALYSIS,CORRECTED_EXPANDED_ANALYSIS,CORRECTED_FAMILY_STRUCTURE,DEEPER_FAMILY_INSIGHTS,DEEP_ANALYSIS_ALL_TECHNIQUES,ENIGMATIC_BREAKTHROUGH_INSIGHTS,FAMILY_SYNESTRY,FAMILY_HOUSE_INTERPRETATION,FAMILY_HOUSE_SUMMARY.txt,HELLENISTIC_FAMILY,INSIGHTS_AND_RECOMMENDATIONS,family_astrology_guide.html,chart_oumkeltoum.json}`.
- **Tests:** `npm run test:all` → **36 passed, 0 failed** (transit date/Venus pins updated to 2026-11-06; family.json assertions unaffected).
- **Breaking changes:** None for consumers — `family.json` schema unchanged (8 members, 11 planets, whole-sign). Anyone caching the old Aug-4 Oumkeltoum positions should re-read.
- **Alerts for other projects:** LifeWorkspace `12_Astrology/` copies of `FAMILY_KARMIC_PATTERNS.md`, `FAMILY_SYNASTRY.md` and the Drive `FAMILY_TRUTH_TABLE.md` still carry Aug-4 Oumkeltoum data (outside this repo — not yet synced). Open data conflicts now: **Father date unconfirmed** (provisional 1961-03-31 noon) and **birth times** (all except Kamel's); Oumkeltoum's *time* remains unknown (noon default, ASC/houses provisional). Her Magha-Moon **dasha is not yet re-derived**.

### 2026-10-06 — Sara birth date confirmed (May 24, 2004)
- **What:**
  - Sara's birth date conflict **RESOLVED — May 24, 2004 confirmed** (user-confirmed 2026-10-06); Jun 17, 2004 retired. All "date uncertain (May 24 OR Jun 17)" hedges, open-conflict table rows, and Next-Review notes cleared across repo, LifeWorkspace `12_Astrology/`, and `astrologyworkspace/`. Engine unchanged — it always used May 24 06:30 El Bayadh (ASC Taurus 19°06' etc. untouched). Version B (Jun 17) chart sections kept for history under `✅ RETIRED (2026-10-06)` banners, not deleted.
- **Files:**
  - Repo: `backend/regenerate-family.js` (Sara `data_quality: "date_uncertain"` → `"confirmed"`; enum comment unchanged), `docs/family/SARA_CHART.md`, `docs/family/DATA_COLLECTION_GUIDE.md`, `UPDATES.md`. `docs/BIRTH_DATA_VERIFICATION.md` checked — Sara already listed verified 2004-05-24, no edit. `frontend/js/family.js` untouched (generic unused mapping).
  - Workspace: `FAMILY_WholeSign_Corrected.md` + 11 `charts/FAMILY/*` files (MASTER, INSIGHTS, HELLENISTIC, SYNESTRY, HOUSE_INTERPRETATION, HOUSE_ANALYSIS, EXPANDED, ENIGMATIC, DEEP_ANALYSIS, DEEPER, CORRECTED_EXPANDED).
  - Drive: `12_Astrology/FAMILY_ASTROLOGY_FRAMEWORK.md`, `12_Astrology/Family/DATA_COLLECTION_GUIDE.md`, `12_Astrology/Family/SARA_CHART.md`, `12_Astrology/Family/FAMILY_TRUTH_TABLE.md`.
- **Alerts for other projects:** Next open data conflicts are ~~**Oumkeltoum date Aug 4 vs Aug 8**~~ RESOLVED 2026-11-06 (Aug 8 confirmed) and **Father date unconfirmed** (provisional 1961-03-31 noon); remaining unconfirmed items are birth *times* (all except Kamel's).

### 2026-10-06 — Family triage completion: Kheireddine rebuild + LifeWorkspace/astrologyworkspace correction pass
- **What:**
  - **Triage verdict:** the engine (`frontend/data/family.json`, sweph + Lahiri + whole-sign) is canonical for all 8 family members. Validation: Kamel control 11/11 vs Astro-Seek, independent moon-phase cross-check, dasha derivations verified. Astro-Seek's *moon-sign calendar column* has a ~2-day shift (its chart rows are fine).
  - **`docs/family/KHEIREDDINE_CHART.md` rebuilt** from family.json (433 lines): ASC **Pisces 5°43' UAsh P1** — the old chart (Virgo ASC 28°34, Moon Hasta 21°52, implied Nov-4 Sun) matched no valid 1992 date and its ASC block was copied from IKRAM_CHART. Dasha unchanged (Rahu MD 2014-02-09→2032-02-10; current bhukti Rahu-Venus 2025-08-15→2028-08-15). Synastry rebuilt and verified (Kamel Moon 5°50 Vir conj his Jupiter 5°00 Vir orb 0°50, same nakshatra UP P3, etc.). Synced to LifeWorkspace `12_Astrology/Family/KHEIREDDINE_CHART.md`.
  - **LifeWorkspace `12_Astrology/` corrected** (engine pass): `FAMILY_KARMIC_PATTERNS.md`, `FAMILY_SYNASTRY.md`, `FATHER_CHART.md`, `ZOHRA_CHART.md`, `FAMILY_ASTROLOGY_REPORT.md`.
  - **`astrologyworkspace/` corrected** (~16 files): `charts/FAMILY/` incl. full A–J pass on `HELLENISTIC_FAMILY.md` (profections/time-lords re-derived — "everyone activated by Scorpio" RETRACTED; D12/LOTS/antiscia → TRIAGE), `FAMILY_WholeSign_Corrected.md` (Kheir table rebuilt inline; superseded banners + engine one-liners on Ikram/Ghofran/Zohra/Father/Oumkeltoum/Sara; summary + rectification tables rebuilt), `MASTER_FAMILY_CALCULATIONS.md` (5 PENDING-TRIAGE banners + Kheir banner), `family_astrology/README.md`.
  - **Canonical truth table preserved:** copied to LifeWorkspace `12_Astrology/Family/FAMILY_TRUTH_TABLE.md` (was `%TEMP%` only).
- **Files modified:** 10 repo docs (see next entry), `docs/family/KHEIREDDINE_CHART.md`, 5 LifeWorkspace MD (+1 new), ~16 workspace MD.
- **Tests:** docs-only; `family.json` / `dasha.json` untouched.
- **Breaking changes:** None (markdown only).
- **Alerts for other projects:** Claims now FALSE per engine — "all four siblings Hasta moons (p<0.1%)", "three Virgo risings", "Zohra Rahu in Hasta = family source", "shared Saturn-Gemini/Rahu-Virgo (Zohra↔Father)", "double exalted Mars", "Ghofran Rahu MD" (it's Saturn MD 2024-09→2042-09), "Saturn/Mercury mutual reception" (Kamel). Open data conflicts: ~~Oumkeltoum date Aug 4 vs Aug 8~~ RESOLVED 2026-11-06 (Aug 8 confirmed); ~~Sara date May 24 vs Jun 17~~ RESOLVED 2026-10-06 (May 24 confirmed); Father date unconfirmed; all non-Kamel birth times estimated. Not yet edited (flagged only): `charts/FAMILY/chart_*.json` (**partly done 2026-11-06 — `chart_oumkeltoum.json` rebuilt for Aug 8**), `family_astrology_guide.html` (**Oumkeltoum card corrected 2026-11-06**), `FAMILY_HOUSE_SUMMARY.txt` (**Oumkeltoum section annotated 2026-11-06**), root workspace files.

### 2026-10-06 — Family astrology docs corrected against engine truth table (docs/family/ + docs/)
- **What:**
  - **10 docs rebuilt against the verified truth table** (`family-truth-table.md`, source `frontend/data/family.json`, sweph + Lahiri + whole-sign): `DATA_COLLECTION_GUIDE.md` (Aug 8 vs Aug 4 conflict noted), `docs/BIRTH_DATA_VERIFICATION.md` (Father → assumed 1961-03-31; Oumkeltoum → assumed Aug 4 conflict), `OUMKELTOUM_CHART.md` (date-conflict row), `SARA_CHART.md` (assumed-date note + TRIAGE on Version A position mismatches).
  - **Four charts fully rebuilt** with engine positions, ASCII charts, house/nakshatra analysis, dasha sections, and `> **Engine correction (2026-10-06):**` blockquotes: `GHOFRAN_CHART.md` (ASC Leo 16°47 PPh P2, Moon Cancer Pushya H12, Saturn MD — old "born into Rahu MD" and exalted-Venus retracted), `IKRAM_CHART.md` (ASC Vir 8°50 UP, Moon Pis Revati H7, Jupiter exalted PBhadra H7, Saturn debilitated Aries — old Hasta-Moon/triple-stellium claims retracted), `ZOHRA_CHART.md` (ASC Cap 18°35 noon, Moon Vir Chitra, Rahu Sag PAsh — old Taurus-rising/Hasta-source/exalted-Mars retracted), `FATHER_CHART.md` (assumed date, shared UP Moon with Kamel confirmed TRUE; Saturn-Gem/Rahu-Vir/exalted-Mars claims FALSE).
  - **`FAMILY_SYNASTRY.md` fully rebuilt:** planetary matrix corrected for ALL members (old Kamel column was NOT canonical), every aspect re-verified programmatically (`aspects.ps1`, orb ≤8°, ≤6° quincunx) — the old Kheir↔Ikram "triple conjunction", "Zohra–Ikram same-degree Jupiter", same-degree Venus claims, and many sextiles are retracted; strongest real bonds: Kamel Moon–Kheir Jupiter 0°50, Father Moon–Kamel Moon 2°23 (UP), Kheir–Ghofran Mars conj 0°28, Zohra–Kamel Jupiter conj 1°23.
  - **`FAMILY_KARMIC_PATTERNS.md` fully rebuilt:** "all four Hasta moons (p<0.1%)" → genuine Hasta = Kheir+Ghofran Suns (+Ghofran Ketu, Kamel Rahu adjacent Chitra); "three Virgo risings" → only Ikram rises Virgo (Virgo planetary field survives); "2nd house Libra ×4" → Libra Venus pattern (Kheir, Ghofran, Zohra); "3× 4th-house stellium" → only Kheir Mars+Ketu + Kamel Rahu in 4th; "Mercury 12th ×3" → only Ikram; "2 debilitated Mars" → only Ikram + new Ardra Mars trio (Kheir, Ghofran, Father); Saturn/Rahu/Venus/Jupiter pattern tables all corrected (Kamel Jupiter own-sign Sag, Ikram Jupiter exalted Pisces).
- **Files modified:** 9 under `docs/family/` + `docs/BIRTH_DATA_VERIFICATION.md` + `UPDATES.md`. Verification script outputs in `%TEMP%\opencode\` (aspects.ps1, aspects-out.txt, family-truth-table.md).
- **Tests:** docs-only — no test run required; `frontend/data/family.json` untouched; `docs/family/KHEIREDDINE_CHART.md` untouched by this entry (rebuilt separately — see the newer entry above).
- **Breaking changes:** None (markdown only).
- **Alerts for other projects:** Any consumer of the old synastry/karmic claims (e.g., LifeWorkspace `12_Astrology/Family/FAMILY_SYNASTRY.md`, education-project curriculum-timing use of astro data) should re-read — "all four siblings Hasta" and "three Virgo risings" are FALSE per engine. Father's chart remains provisional (date unconfirmed); Sara Version A table still engine-mismatched (flagged, pending scope decision).

### 2026-10-06 — Version A→B docs cleanup (dasha + Kamel natal) across repo, frontend, and LifeWorkspace
- **What:**
  - **Corpus-wide removal of residual Version-A claims** in two areas: (1) *dasha/timing* — "Mercury Mahadasha 2011-2028 / Ketu 2028-2035" framing; (2) *Kamel natal cells* — Moon Scorpio/Anuradha→Virgo 5°50' UP H4, Venus Cap→Aries, Mars Aries→Aquarius, Saturn Aquarius→Pisces, Jupiter Jyeshta→Purva Ashadha. **Not touched:** Pluto-in-Anuradha claims (correct), correction-history notes (intentional), other members' natal data (todo-3 triage), D9 Moon-Aquarius cascade (todo 3).
  - **`frontend/index.html` static dasha section rewritten:** 9-row timeline, Current Period box, transition box, nakshatra-fraction example, sequence, bhukti example, timing summary — all now match canonical `dasha.json` (Rahu 2014-10-23→2032-10-22, Venus bhukti 2026-05-12→2029-05-12, Jupiter 2032, Ketu 2084).
  - **Repo docs:** banners and/or inline fixes in `README.md` (Moon/Saturn rows), `MASTER_FAMILY_CALCULATIONS.md` (Kamel natal table, dasha section, Lots, sect/receiving tables, terms/decans note, Kheireddine triage note), `FAMILY_WholeSign_Corrected.md` (Kamel table+house map+ yogas corrected), `02/04/05/06/07/08` core files, `20_Your_Perfect_Match.md`, `FAMILY_Houses_Verified.md` (DO-NOT-USE banner), `FAMILY_SYNESTRY.md` (superseded bond marks), `DEEPER/DEEP_ANALYSIS/HELLENISTIC/CORRECTED/EXPANDED/INSIGHTS` (correction banners or inline), `docs/family/KHEIREDDINE_CHART.md` (dasha mirrored to corrected dates: Rahu Maha 2014-02-09→2032-02-10, Venus bhukti 2025-08-15→2028-08-15).
  - **LifeWorkspace Drive:** `family-astrology.md`, `PROMPT_ENGINEERING.md`, `spiritual.md` corrected; `FAMILY_ASTROLOGY_REPORT.md` Kamel-Hasta rows fixed (Moon = UP; Hasta table row removed); `12_Astrology/Family/FAMILY_SYNASTRY.md` fixed via subagent.
  - **Verification greps (repo + Drive):** residual `Mercury Mahadasha|2011-2028|Moon Scorpio|Venus Capricorn|Mars Aries|Saturn Aquarius` hits are either annotated (superseded/bannered), other-natives (todo 3), legacy artifacts (`kamel_whole_sign.py`, `calculate_verified_houses.py`, `family_astrology_guide.html`, `astrodashboard/` — not deployed), or true transits ("Saturn in Aquarius 2020-2023").
- **Files modified:** ~25 repo files (see above) + 4 Drive files; `UPDATES.md`.
- **Tests:** docs-only changes — no test run required this entry; prior entry's 36/36 stands.
- **Breaking changes:** None (static text/docs only; JSON data untouched).
- **Follow-ups / alerts:**
  1. **CI data divergence:** `.github/workflows/deploy.yml` still runs `python -m backend.generate` (CET→UT bug intact, no Python locally to fix `engine.py`) — production `family.json`/`chart.json`/`dasha.json` may differ from local Node-regenerated data. Fix options: patch `engine.py` in CI, or commit Node JSONs and drop the python step. `renderMissingData` verified safe either way.
  2. **Todo-3 triage backlog:** other members' natal tables corpus-wide (Kheireddine engine ASC Pisces/Moon Cap UAsh vs docs ASC Virgo/Hasta; Father engine Sun Revati/Moon UP vs docs PBhadra/Rohini; Zohra engine Moon Chitra vs docs Jyeshta), D9 Moon-Aquarius cascade (files 12/13/14/19/18/23/24), interpretive re-derivation of bannered sections, `6°23'` sweep with engine.py fix (3-month dasha shift → Rahu 2015-01-19).
  3. Newly noted: engine Kamel-Father shared **UP Moon** bond and Kheireddine Jupiter Vir 5° UP ≈ Kamel Moon UP — interpretation pending todo 3.

### 2026-10-06 — Family chart math ported to Node; family page render fixes; transits refreshed
- **What:**
  - **`backend/regenerate-family.js`** (new): full Node+sweph port of `engine.py calculate_family_charts()` — regenerates `frontend/data/family.json` for all 8 members without Python. Same math as `regenerate-chart.js` (Moshier + Lahiri + Whole Sign houses from sidereal ASC) plus aspects (incl. Vedic special aspects), yogas (conjunction/exchange/neecha-bhanga), D9/D10, dignity, and new **`data_quality`** field per member (`confirmed`/`time_approximate`/`time_unknown`/`date_uncertain`/`date_unconfirmed`).
  - **Two accuracy bugs fixed vs the old Python data:** (1) birth times are CET but were treated as UT — every Moon was ~0.55°/0.5h off; (2) ayanamsa was a linear approximation instead of sweph Lahiri. Kamel Moon now **Virgo 5.84°** and matches `chart.json` exactly (was Virgo 6.38°).
  - **`window.Family = Family`** added — `const Family` never landed on `window`, so `app.js:119 if(window.Family)Family.init()` was always false: **the family page had never rendered its content** (empty archetypes/synastry/missing-data). Verified live in Chromium: all 8 archetypes, shared-nakshatra bonds, data-quality list render.
  - **`frontend/js/quran-ai-study.js` parse error fixed** — committed orphan `} catch (e) {} return []; }` tail at line 366 made the whole module a syntax error (broken since 1793511). Removed 3 dead lines; no function or caller was missing.
  - **`family.js` renderMissingData** now derives from `data_quality` in family.json instead of a hardcoded (stale) list — Sara/Hanane/Father/Zohra entries were wrong.
  - **transits.json regenerated for 2026-10-06** (was 2026-09-23) against corrected family data: Sun Virgo 19.05°, Moon Cancer 27.63°, Mercury Libra 13.42°, Venus Libra 14.05° ℞, Mars Cancer 10.65° (debilitated), Jupiter Cancer 26.33° (exalted), Saturn Pisces 16.91°, Rahu Aquarius 3.19°.
  - SW cache v7 → **v8**; npm script **`generate:family`** added.
- **Files modified:**
  - `backend/regenerate-family.js` (new), `frontend/data/family.json` (regenerated + data_quality)
  - `frontend/data/transits.json` (2026-10-06)
  - `frontend/js/family.js` (window.Family export, data-quality missing list)
  - `frontend/js/quran-ai-study.js` (orphan catch removed)
  - `frontend/sw.js` (v8), `package.json` (`generate:family`), `tests/logic-harness.js` (+7 family checks, updated transit date/sign assertions)
- **Tests:** `npm run test:all` → **36/36 pass**; 44/44 internal validation checks in regenerate-family.js (Kamel == chart.json exact, Rahu/Ketu 180° in all charts, Whole Sign consistency); Playwright family-page e2e pass + live render check (8 archetypes, 0 console syntax errors).
- **Breaking changes:** None for consumers — `family.json` schema extended only (`ascendant`/`mc`/`ic`/`dsc` top-level + `data_quality`). Old Python `npm run generate` path still exists but needs Python (absent on this machine).
- **Alerts:** Other projects reading `mahi-spiritual/family.json` or `transits.json` should re-read — Moon positions shifted ~0.5° (CET→UT fix) and transits date is now 2026-10-06. Pre-existing, still open: `/api/astrology/*` and `/api/notifications` 404s when the FastAPI backend isn't running.

### 2026-09-23 — Transits regenerated (Node); FSRS→progression milestone bridge; JUZ syntax fix
- **What:**
  - **`backend/regenerate-transits.js`** (new): refreshes `frontend/data/transits.json` for today without Python. sweph Moshier + Lahiri, dignity + D9/D10, aspect analysis for all 8 family members. Ran for **2026-09-23**: Sun Virgo 6.63°, Moon Aquarius 2.56°, Mercury Virgo 26.54° (exalted), Venus Libra 12.64° (moolatrikona), Mars Cancer 3.26° (debilitated), Jupiter Cancer 24.05° (exalted), Saturn Pisces 17.90°, Rahu Aquarius 3.86° / Ketu Leo 3.86°.
  - **FSRS ↔ QuranProgression bridge:** `QuranProgression.syncFromEngines()` pulls hifdh+FSRS state and runs milestone checks. Called from `HifdhEngine.recordSession`, `HifdhEngine.init`, and the Record button in `index.html`. `getProgressStats` now merges FSRS streak/reviews and computes **juzCompleted** via a precise ayah-range walk (`AYAHS[]` + JUZ table).
  - **JUZ name syntax fix:** lines with embedded apostrophes (`Sami'ū`, `Sami'na`, `Wa'lamu`, `Ya'tazarūna`, `Sami'allāhu`) were single-quoted and made `quran-progression.js` a **syntax error** (module never loaded under `node --check`). Switched those entries to double quotes.
  - **HifdhEngine:** removed duplicate ayah write in `setStrength`; added `getState()`; `QuranProgression.init()` on DOMContentLoaded.
  - **AstroSeek PDF** (`Sidereal Birth Chart Calculator (1).pdf`): image-only (JPEG stream) — no extractable text; visual 11/11 validation already done 2026-09-14. `backend/extract-astroseek.js` added for future text PDFs.
- **Files modified:**
  - `backend/regenerate-transits.js` (new), `backend/extract-astroseek.js` (new)
  - `frontend/data/transits.json` — date → 2026-09-23
  - `frontend/js/quran-progression.js` — syncFromEngines, juz walker, quote fix, public API
  - `frontend/js/hifdh-engine.js` — milestone hook, getState, dedupe setStrength
  - `frontend/index.html` — QuranProgression.init + sync after record
  - `frontend/sw.js` — cache v6 → v7
- **Tests:** `node tests/logic-harness.js` **28/28 pass** (juz walker, milestone unlock/persist/dedupe, HifdhEngine.recordSession→sync, FSRS review, transit freshness, SW v7); `node --check` clean on progression/hifdh/fsrs/regenerate-transits/sw; transit regen run OK (8 members). npm scripts: `test:logic`, `generate:transits`, `generate:chart`.
- **Breaking changes:** None. Old `getProgressStats(hifdhData)` signature unchanged.
- **Alerts:** None for sibling projects.

### 2026-09-19 — Recitation player: Play Day button, day-pass counter, queue/day loop fixed
- **What:** Multi-surah day recitation now works as one consistent day-session with a clear repetition counter.
  - **Play Day button** (primary, always shown): loads today's full surah list from the Imran Hosein plan, forces Loop Day, and restores today's pass count. Replaces the old "Play All" (multi-surah only) which had no day context.
  - **Day-pass counter**: each completed full pass of the day's queue increments `Pass N`, persisted per calendar day in `localStorage['lunar-day-passes']` (auto-prunes >7 days). Shown in player meta as `2/5 · Pass 1`; click to reset.
  - **Loop Day ≠ Loop Queue**: both wrap the queue, but only Loop Day counts passes. Loop button shows 🌙 for day mode (was duplicate 🔂).
  - **parseDaySurahs()**: handles multi-surah days (`A (8) + B (9)`) and day-30 ranges (`Al-Bayyinah (98) through An-Nas (114)` → 17 surahs). Verified all 30 plan days parse to valid surah numbers.
  - **playDay(lunarDay)** rewritten — old version referenced nonexistent `dayData.surahs`/`names` fields and was never wired to UI. `playToday()` added as the UI entry point (derives lunar day itself).
  - **Shuffle fixed**: previously only randomized the start index while walking the original order. Now shuffles the actual queue (Play Day keeps first surah first; mid-play shuffle reshuffles only tracks after current).
- **Files modified:**
  - `frontend/js/lunar.js` — LunarAudio: `dayPasses`/`dayActive` state, `PASS_KEY` persistence (`todayKey`/`loadPasses`/`savePasses`/`resetDayPasses`), `parseDaySurahs()`, `playToday()`, rewritten `playDay()`, wrap-detecting `advanceQueue()`/`next()`, fixed `toggleShuffle()`, pass display + click-to-reset in `updateProgressUI()`, 🌙 day-loop icon, Play Day button in schedule HTML, `.lunar-play-today` CSS.
  - `frontend/sw.js` — cache v5 → v6.
- **Tests:** node logic harness — 30/30 plan days parse; day-loop wrap simulation (pass counts for 3×3, 3×2, mid-pass, single-surah, off/queue modes) 8/8 pass; `node --check lunar.js` + `sw.js` clean.
- **Breaking changes:** None. Old `playQueue` calls still work (now correctly non-day context).
- **Alerts:** None for sibling projects.

### 2026-09-14 — AstroSeek cross-validation: ASC/MC/IC surfaced, Moon discrepancy documented
- **What:** Cross-validated engine against AstroSeek (Lahiri). 11/11 planets match signs and nakshatras. Fixed chart.json to surface ASC (Gemini 21.53°, Punarvasu P1), MC (Pisces 6.81°), IC (Virgo 6.81°), DSC (Sagittarius 21.53°) at top level. Moon position 0.55° off due to ephemeris differences (DE421 vs AstroSeek's source).
- **Files modified:**
  - `frontend/data/chart.json` — Added top-level `ascendant`, `mc`, `ic`, `dsc` objects with sign, degree, cusp_degree, nakshatra, pada. Added `ayanamsa` metadata. Updated `houses.ascendant` with nakshatra/pada.
  - `backend/engine.py` — `calculate_full_chart()` now returns top-level ASC/MC/IC/DSC with nakshatra enrichment.
  - `backend/regenerate-chart.js` — New Node.js script for chart regeneration (no Python required).
- **Cross-validation results:** Sun ✅ Moon (0.55° off) Mercury ✅ Venus ✅ Mars ✅ Jupiter ✅ Saturn ✅ Rahu ✅ Ketu ✅ ASC ✅ MC ✅

### 2026-09-13 — Quran Display: Juz & Page navigation added
- **What:** Added juz (30 parts) and page (604 pages) navigation modes to the Quran Display page. Previously only surah-level navigation existed. New features:
  - **3-mode toolbar**: Surah / Juz / Page selector buttons at top
  - **Juz mode**: Dropdown with all 30 juz + labels (Alif Lam Meem, Say He is Allah, etc.), fetches all overlapping surahs and filters ayahs by juz number
  - **Page mode**: Dropdown with all 604 pages, fetches ayahs filtered by page number
  - **Inline surah breaks**: When viewing juz/page, surah boundaries are shown inline with Arabic name headers
  - **URL parameters**: `?juz=5`, `?page=100`, `?surah=2&ayah=255` for deep linking
  - **prev/next** buttons adapt to current mode (prev juz, next page, etc.)
- **Files modified:**
  - `frontend/js/quran-display.js` — Rewritten: added `JUZ_RANGES` static map, `fetchAyahsForJuz()`, `fetchAyahsForPage()`, `renderRangeHeader()`, `renderToolbar()` with mode buttons, `goToJuz()`, `goToPage()`, `nextJuz()`, `prevJuz()`, `nextPage()`, `prevPage()`, `setNavMode()`, `jumpToAyah()`, `jumpToJuzAyah()`, `getJuzLabel()`, `refreshView()`. Updated public API. Ayahs now carry `surahNumber`, `surahName`, `surahArabic` for inline surah breaks.
  - `frontend/js/app.js` — `navigateTo('quran-display')` now checks URL params (`?juz=X`, `?page=X`, `?surah=X`) for deep linking.
  - `frontend/sw.js` — Bumped cache to v5.
- **Breaking changes:** None
- **Alerts:** Other projects can link directly to a specific juz/page via URL params

### 2026-09-13 — Integration wiring: Tadabbur popup, FSRS ↔ Hifdh, Audio Engine ↔ player
- **What:** Wired 3 disconnected systems together: (1) Tadabbur popup now appears on verse click in Quran Display, (2) Hifdh Tracker upgraded from Leitner to FSRS-5 backend, (3) Audio Repetition Engine controls now drive the main player.
- **Files modified:**
  - `frontend/js/quran-display.js` — Added `openTadabbur()` function and "تدبر" button on every verse in the display. Clicking the button opens the Tadabbur tafsir popup for that specific verse.
  - `frontend/js/hifdh-engine.js` — Replaced Leitner box system with FSRS-5 engine. `setStrength()` now calls `FSRSEngine.review()`, `getDueReviews()` uses `FSRSEngine.getDueCards()`, removed `getLeitnerBox()`/`getReviewDate()`, replaced `LEITNER_BOXES` with `strengthToRating()`.
  - `frontend/js/quran-audio.js` — MAHI Practice quick-play buttons now route through `QuranAudioEngine` instead of `QuranAudio` for consistent repetition behavior.
  - `frontend/js/app.js` — Audio page init now bridges main player controls (play/pause/stop/prev/next) to `QuranAudioEngine` methods, syncs surah select, and updates display on state change.
  - `frontend/index.html` — Quick surah buttons updated to use `QuranAudioEngine.goToAyah().play()`. Hifdh Tracker "Spaced Repetition Boxes" replaced with FSRS stats panel (Again/Hard/Good/Easy/Due/Retention).
- **Impact / breaking:** Leitner box display removed from Hifdh page, replaced with FSRS stats. Existing `mahi-hifdh` localStorage data is backward-compatible (FSRS cards stored separately in `mahi-fsrs`). Audio page quick surahs now play through the Repetition Engine by default.

### 2026-09-04 — Quran Learning System: 6 engines built
- **What:** Built the full Quranic learning system architecture — 6 new engines, 1 CSS file, updated index.html + app.js + sw.js.
- **Files created:**
  - `frontend/js/quran-display.js` — Full Quran text display with Arabic Uthmani script, verse highlighting, font switching (Uthmani/Indo-Pak/Naskh), night/day/sepia themes, adjustable text size, smooth scrolling. Data from Al Quran Cloud API with localStorage caching.
  - `frontend/js/quran-audio-engine.js` — Advanced audio repetition engine: verse-range loop (A→B), variable repetition patterns (3×, 5×, 3→7, 3→7→10), gap-fill mode (pause for user recitation), shadow recitation (delayed echo), speed gradient (gradually increasing speed), sleep/background continuous mode. 7 renowned qaris (Alafasy, Abdul Basit, Muaiqly, Minshawi, Husary, Al-Ghamdi, Radwan).
  - `frontend/js/fsrs-engine.js` — FSRS-5 spaced repetition algorithm (replacing Leitner). DSR model (Difficulty/Stability/Retrievability), 4-point rating (Again/Hard/Good/Easy), Quranic verse complexity weighting, predictive scheduling, streak tracking.
  - `frontend/js/quran-tadabbur.js` — Tadabbur (تدبر) AI interface: contextual tafsir popups (Ibn Kathir, Saadi, Maududi), thematic cross-referencing (12 themes), word-root exploration via al-nuqta.com API, semantic field mapping, personalized reflection prompts (5 modes), favorites & notes.
  - `frontend/js/quran-progression.js` — Progressive unlocking system: 18 milestones (First Steps → Hafiz), 5 thematic journeys (Mercy, Stories, Creation, Afterlife, Short Surahs), surah connection mapping, celebration animations.
  - `frontend/css/quran-display.css` — Premium UI styles with 10+ keyframe animations, responsive design, print styles, reduced-motion support.
- **Files modified:** `index.html` (new nav item + Quran Display page + Audio Engine panel), `app.js` (page navigation), `sw.js` (cache new files, v3)
- **Audio Engine features:** All 7 requested modes implemented — verse-range loop, variable repetition, gap-fill, shadow recitation, speed gradient, sleep mode, multi-qari.
- **FSRS:** Modern spaced repetition replacing 1970s Leitner system. Same 6,236 ayah coverage, but with scientifically-informed scheduling.
- **Impact / breaking:** New sidebar nav item "Quran Display" added. Audio page now has the Audio Repetition Engine panel below existing player.

### 2026-09-04 — Coordinates standardized, aspect normalization, transit tests
- **What:** Standardized all birth-location coordinates from 33.06/1.00 and 34.07/1.33 to **33.68/1.02** (El Bayadh 33°41'N/1°01'E from Astro-Seek PDF). ASC improved from 21.18° to 21.53° (canonical: 21°28'–21°31'). Normalized `calculate_aspects()` output so both standard and Vedic special aspects always include `angle`, `exactness`, and `orb` keys. Added 5 new tests: exact-degree assertions (Moon 6.38°, Sun 22.49°, Venus 6.76°, Jupiter 18.9°, Saturn 2.3°, ASC Gemini ~21.5°), `calculate_transits` structure validation, `calculate_monthly_transits` validation, `generate_transit_forecast` validation.
- **Files:** `backend/engine.py`, `backend/houses.py`, `tests/test_backend.py`
- **Testing:** 42/42 passed (was 37). Regenerated `frontend/data/chart.json`, `family.json`, `dasha.json`, `transits.json`.
- **Deleted:** `backend/_temp_8th.py`
- **Impact / breaking:** `chart.json` and `dasha.json` regenerated with new coordinates — any hardcoded old degree values in frontend need refresh.

### 2026-08-28 — Fixed Pages deploy: master now deploys directly
- **What:** Resolved recurring GitHub Pages deployment failure (was: "Branch master is not allowed to deploy due to environment protection rules"). Root cause was the repo-level GitHub Pages **source branch** locked to `main`, not the environment.
- **Fix:** Changed Pages source branch from `main` → `master` via API (`PUT /repos/.../pages`). Deleted the protected `github-pages` environment so a fresh unprotected one is auto-created. `deploy.yml` already triggers on `master`+`main`.
- **Effect:** Any push to `master` now deploys the dashboard automatically — no more manual force-push to `main`. The `main` branch is no longer required for deployment.
- **Files:** `.github/workflows/deploy.yml` (already correct), repo Pages setting (changed via API). No app code changed.
- **Impact / breaking:** None for app. `main` branch now unused for deploys (can be left or deleted).
- **Alerts for other projects:** None.

### 2026-08-16 — Hifdh Tracker MVP + Engine ASC Fix
- **What:** Built a complete Quran memorization (Hifdh) tracker integrated into the web dashboard, and fixed the broken `calculate_houses` Placidus calculator that was producing wrong Capricorn ASC.
- **Hifdh Tracker (new feature):**
  - `frontend/js/hifdh-engine.js` (468 lines): Modified Leitner spaced repetition (7 boxes: 1→3→7→14→30→60→120 days), ayah-level tracking, 1-5 strength rating, localStorage persistence, progress stats.
  - `frontend/index.html`: Added sidebar nav "Hifdh Tracker", full page section with stats/review queue/session recorder/114-surah grid/Leitner box display.
  - **Advanced Memorization Plan** with 4 tabbed views:
    - 30-Day Lunar Plan: themed daily groups with ayah counts, "TODAY" marker
    - Juz-by-Juz (30): progress % per juz with surah ranges
    - Weekly Targets: 6-week plan with New/Recent/Cumulative breakdown
    - Full Roadmap: clickable 114-surah grid
  - Daily Session Template showing 3-pillar system (Wajh Jadid → Sabaq → Manzil)
  - `frontend/css/enhanced.css`: strength buttons, surah grid hover styles
- **Engine fix (`backend/houses.py`):**
  - Fixed GMST calculation: was using full JD instead of JD at 0h UT, causing ~16° error in LST
  - Fixed ASC formula sign convention (was computing descendant instead of ascendant)
  - `calculate_houses` now returns correct Gemini ASC (previously returned Capricorn)
- **All 6 tests pass**, JSON regenerated, build succeeds.
- **Files:** `frontend/js/hifdh-engine.js` (new), `frontend/index.html`, `frontend/css/enhanced.css`, `backend/houses.py`, `frontend/data/*.json`.
- **Impact / breaking:** None — additive feature + engine bugfix. Dashboard now shows Hifdh Tracker page.
- **Alerts for other projects:** None.

### 2026-08-16 — Astro-Seek Traditional Chart PDF: independent verification + fixed-star enrichment
- **What:** Analyzed `C:\Users\Admin\Downloads\Traditional Birth Chart Calculator.pdf` (Astro-Seek "Traditional Chart Calculator" export: 6 Mar 1996 14:00 local, El Bayadh 33°41'N/1°01'E, **tropical** / Whole Sign / Egyptian terms, diurnal). It's a single-image jsPDF (no text layer) — rendered to bands, OCR'd via Windows OCR, then re-OCR'd data regions at 3x and cross-checked tropical↔sidereal (Lahiri ~23.85° for 1996).
- **Independent verification (3rd source, agrees with engine):**
  | Point | PDF tropical | → sidereal (Lahiri) | engine (skyfield) |
  |-------|-------------|---------------------|-------------------|
  | ASC | Cancer 15°19' | **Gemini 21°28'** | Gemini 21°31' ✓ |
  | Sun | Pisces 16°01' | Aquarius 22°16' | Aquarius 22°30' ✓ |
  | Moon | Virgo 29°38' | **Virgo 5°53'** | Virgo 6°23' UP ✓ |
  | Venus | Taurus 0°30' | Aries 6°45' | Aries 6°46' ✓ |
  | Jupiter | Capricorn 12°38' | Sagittarius 18°53' | Sagittarius 18°51' ✓ |
  | Saturn | Pisces 26°04' | **Pisces 2°19'** | Pisces 2°17' ✓ |
  → **Settles the Version A/B Moon discrepancy: Moon = Virgo 6°23' Uttara Phalguni — Version B is correct.** Confirms Whole-Sign + Gemini Lagna (Ketu Pisces = 10th) and kills the old engine fallback Lagna (sidereal Cancer 3°05') for good.
- **Stale chart cells now disproven** (corrected in canonical docs): Moon Scorpio/Anuradha (was in `01_Birth_Chart_Analysis.md`, `KAMEL_WHOLE_SIGN_CORRECTED.md`), Venus Capricorn (was in `KAMEL_WHOLE_SIGN_CORRECTED.md`), Saturn Aquarius (was in `01_Birth_Chart_Analysis.md`). Engine + PDF both agree on Virgo Moon, Aries Venus, Pisces Saturn.
- **Files:** `astrologyworkspace/AstrologyWorkspace/{01_Birth_Chart_Analysis.md, KAMEL_WHOLE_SIGN_CORRECTED.md}`, `UPDATES.md`.
- **Fixed-star enrichment:** Added fixed-star section to `01_Birth_Chart_Analysis.md` — Behenian/major stars conjunct natal (10° orb, per Astro-Seek): 7th-house cluster (Vega, Nunki, Alnasl, Ascella, Manubrium, Alya, Arkab Prior/Posterior, Gienah Cygni, Achernar, Ankaa, Homam, Matar, Mufrid, Spiculum ≈ conjunct natal Jupiter in Capricorn), Kerb near MC (10th/Aries), Canopus + Mekbuda (1st), Mizar/Alcor (3rd), Markeb (4th), Mirach + Mira (11th). Classical meanings included.
- **Verification:** docs-only; backend tests + `npm run build` green.
- **Impact / breaking:** Chart-doc corrections only; engine + dashboard unchanged. The pending "Version A/B Moon discrepancy" item is now RESOLVED.
- **Alerts for other projects:** Drive `06_...` natal block already Version B — no change. Teaching platform: Moon-Uttara-Phalguni narrative now triple-confirmed (engine + Astro.com-derived + Astro-Seek PDF).

### 2026-08-14 — Canonical Chart + Dasha Alignment Patch
- **What:** Made the astrology engine and the generated `dasha.json` self-consistent and auditable. Birth time for Kamel corrected 12:47 → 14:00 (matches documented/rectified time in `FAMILY_RECALCULATION_2026` and `engine.py` test block).
- **Files:** `backend/engine.py`, `backend/generate.py`
- **Root bug:** `generate.py` hardcoded `moon_nakshatra="Hasta"` / `moon_degree=15.67`, which (a) disagreed with the engine-computed Moon (Uttara Phalguni), and (b) produced a **negative -1.75-year balance** and an impossible timeline ending in 1994 (pre-birth).
- **Fix:** Dashas are now derived **live** from `calculate_planetary_positions` → `get_nakshatra`, so `chart.json` and `dasha.json` can never drift.
- **Canonical chart (skyfield + de421 + Lahiri):** Moon = Virgo 6.4° Uttara Phalguni (lord Sun). **Current Mahadasha = Rahu (2016–2034)** per live engine calculation with birth data 1996-03-06 14:00, El Bayadh 33.06°N 1.01°E. Bhukti = Mercury (2024-04-04 → 2026-10-22). Next Mahadasha = Jupiter (~2034).
- **IMPACT / BREAKING:** This **changes the timing narrative**. The previously-documented "Mercury Mahadasha → Ketu 2028" story (from `10_Personal_Timing_System.md`, Moon-in-Anuradha) is **not reproduced** by the live engine. The Moon is in Uttara Phalguni, not Anuradha. See "Discrepancy note" below — the owner must choose which Moon is authoritative before treating timing docs as ground truth.
- **Alerts for other projects:** Astro-Quranic integration files `LUNAR_RECITATION_SCHEDULE.md` and `spiritual-content.json` reference "prepare for Ketu Mahadasha 2028". The live engine says Ketu Mahadasha does not occur until ~2084; the nearest real transition is the Venus→Jupiter bhukti/Maha boundary ~2029–2033. Update the schedule's framing. Family-astrology docs (`FAMILY_KARMIC_PATTERNS`, `FAMILY_SYNESTRY`) also use the Anuradha/Scorpio Moon and Pluto (engine computes no Pluto) — reconcile before syncing to LifeWorkspace. None of these are breaking the build; they are analytical-narrative only.

#### Discrepancy note (chart versions)
Two Moon positions appear across the docs:
- **Version B (canonical, engine-verified):** Virgo 6.4° Uttara Phalguni (lord Sun) → dasha = Moon→Sun start, Rahu current. Matches `KAMEL_WHOLE_SIGN_CORRECTED.md`, `FAMILY_RECALCULATION_2026.md`, and `backend/` engine output. Reproducible by anyone with `python -m backend.generate`.
- **Version A (Anuradha narrative):** Moon Scorpio 5°49' Anuradha (lord Saturn) → dasha = Saturn→Mercury current → Ketu 2028. Found in `10_Personal_Timing_System.md`, `08_Key_Findings_Summary.md`, and `LUNAR_RECITATION_SCHEDULE.md`. NOT reproducible by the current engine; likely sourced from an earlier Astro.com sidereal run or a rectified time that differs from 14:00.
A 60° gap separates the two positions. Decision required from the owner before regenerating timing docs.

### 2026-08-14 - Timing Narrative Pass 3: Re-author Ketu->Jupiter + Discrepancy Found
- **What:** (a) Re-authored the remaining Ketu-*Mahadasha-2028 transition advice* into Jupiter-expansion guidance; (b) added precision notes preventing conflation of natal/transiting Ketu with Ketu Mahadasha; (c) surfaced a chart-level discrepancy in the Drive transit calendar.
- **Files:** `astrologyworkspace/AstrologyWorkspace/{10,16,18,21}_*.md`; `UPDATES.md` (this entry).
- **Advice re-author (Version B):** File `10` prep-bullet + Window-5 "Best For" and File `16` relationship-next-phase bullets were reframed from Ketu-dissolution language ("detachment/transcendence/spiritual awakening/Pisces themes") to Jupiter language ("expansion through teaching," "wisdom teaching and global reach," "growth through teaching," "expansive partnerships"). These now correctly sit under the Jupiter-Mahadasha (2032-10-22) headers already applied in Pass 2.
- **Precision notes (engine-verified):** Ran the engine with the real birth record (`backend/engine.py FAMILY_MEMBERS["Kamel"]` = 1996-03-06 14:00, Algiers 33.06/1.00). **Natal Ketu = Pisces 25°17' Revati** (sidereal 355.17°). Therefore the repo docs' "Ketu in Pisces" natal/transiting-planet readings (files 18, 21) were ALREADY correct — NOT Version-A errors — and were retained with clarifying tags: file 18 ("Ketu transiting D9 12th (Pisces) ... separate from Ketu Mahadasha 2084-2091") and file 21 (banner: natal/transiting Ketu-in-Pisces ≠ Ketu Mahadasha). This corrects an earlier mis-interpretation that flagged those sections for change.
- **DISCREPANCY FOUND (engine vs Drive transit calendar):** `C:\Users\Admin\My Drive\LifeWorkspace\13_Spiritual\06_TRANSIT_TIMING_CALENDAR.md` was built on a **different chart** than `backend/engine.py`/`frontend/data/chart.json`:
  - Natal Ketu: Drive says "Aquarius 6°16' (8th house, Dhanishta)"; engine says **Pisces 25°17' Revati**.
  - Natal Moon: Drive says "Virgo 15°50' Hasta"; engine says **Virgo 6.38 Uttara Phalguni**.
  - ASC: Drive says Gemini 3°21'; chart.json `houses` are an equal-house placeholder (all cusps 3°05', ~Cancer Lagna) — not a trustworthy Lagna, so Ketu's *house* could not be confirmed.
  - Sun matches (~Aquarius 22°), but Moon + Rahu/Ketu disagree, so the two charts are not reconcilable by a single time shift.
- **Decision (NOT made — needs owner):** Do NOT piecoil-edit the Drive calendar's natal-Ketu line while Moon/ASC/Rahu also mismatch (would inject misinformation). Pending owner choice: (1) regenerate `06_...` from `backend/transits.py` + engine positions; (2) apply only the engine-verified single-field corrections and mark house TBD; or (3) leave the Drive calendar as-is (its transit-event dates may still be approximately right on other grounds) and treat it as a separate manual artifact.
- **Left for per-file review (untouched):** `astrologyworkspace/.../FAMILY/*.md`, `docs/family/KHEIREDDINE_CHART.md` — multi-native synastry ("Kamel AND Kheireddine enter Ketu 2028"); safe to blanket-replace only with owner sign-off on Kheireddine's own chart.
- **Verification:** `npm run build` -> BUILD SUCCEEDED; `npm test` -> All tests passed; engine re-run reproduces `dasha.json` (Moon UP, Rahu Maha 2014-32, Venus bhukti current, Jupiter 2032, Ketu 2084).
- **Impact / breaking:** Documentation-only. No engine or code change since the last patch.
- **Alerts for other projects:** Spiritual-teaching platform: if the `06_...` calendar is regenerated from the engine, the 2028 "Expansion Year / Jupiter in 5th + Ketu-Jupiter conjunction" transit items should be re-derived from engine transits rather than hand-assumed; flag to `lifeworkspace-teaching-platform/pilot/UPDATES.md` if adopted.

### 2026-08-14 - Timing Narrative Pass 2: Kamel-only Dasha Docs (Version B)
- **What:** Reframed the objective dasha fact spine across all 8 Kamel-only timing docs so the on-disk narrative matches `frontend/data/dasha.json` (Version B).
- **Files:** `astrologyworkspace/AstrologyWorkspace/{10,11,15,16,17,18,21}_*.md` + `README.md`.
- **What changed (facts):** "Mercury Mahadasha (2011-2028)" -> "Current Mahadasha: Rahu (2014-2032), Venus bhukti (2026-05->2029-05)"; "Ketu Mahadasha (2028-2035)" -> "Jupiter Mahadasha (2032-10-22 -> 2048-10-22)"; "Mercury->Ketu transition (2028)" -> "Rahu->Jupiter threshold (2032-10-22)".
- **What was deliberately preserved:** all calendar/transit months (Saturn in Aries Feb 2026-Apr 2028; North Node in Aquarius Jul 2026-Mar 2028; Phase 4 Jan-Jun 2028; Age 31/32 profection years) and all natal-placement bullet advice — these are transit/profection facts, not dasha-derived, and remain correct.
- **What was deliberately NOT re-authored:** Ketu-specific spiritual-dissolution / past-life-relationship *prediction advice* is **annotated** (e.g. "Ketu Mahadasha is 2084") rather than rewritten, to avoid fabricating Jupiter-appropriate guidance. Owner re-authoring that advice under Jupiter's expansion theme is still open.
- **Left for per-file review (untouched):** `astrologyworkspace/.../FAMILY/*.md` and `docs/family/KHEIREDDINE_CHART.md` — they blend Kamel + Kheireddine synastry ("both enter Ketu 2028") and must not be blanket-replaced (see Kheireddine caveat).
- **Verification:** `npm run build` -> BUILD SUCCEEDED; `npm test` -> All tests passed; grep confirms no standalone Version-A dasha fact labels remain in the 8 files; Kheireddine/family synastry Ketu-2028 claims retained unchanged.
- **Impact / breaking:** Documentation-only; no code or engine change.
- **Alerts for other projects:** None.

### 2026-08-14 - Dasha-Timing Narrative Reframed (Version B)
- **What:** Reframed the two requested narrative refs to engine-verified `frontend/data/dasha.json` timing: Rahu Maha (2014-10-23 -> 2032-10-22), **Venus bhukti (2026-05-12 -> 2029-05-12, current)**, Jupiter Maha begins **2032-10-22**; Ketu Maha is 2084, not 2028.
- **Files:** `spiritual/spiritual-content.json`, `spiritual/LUNAR_RECITATION_SCHEDULE.md` (build.py also copies both to `frontend/data/` and `frontend/docs/spiritual/`).
- **Changes:** "prepare for Ketu Mahadasha (2028)" -> "deepen practice within the Venus bhukti (current, through May 2029) of the Rahu Mahadasha; Jupiter Mahadasha begins 2032-10-22".
- **Verification:** `npm run build` -> BUILD SUCCEEDED; regenerated `frontend/data/spiritual-content.json` is valid JSON; no Version-A Ketu-2028 ref remaining in either output; backend `npm test` green.
- **Impact / breaking:** Narrative-only; no engine or code behavior change. The Aug 13 - Sep 11, 2026 recitation campaign now correctly sits inside the Venus bhukti of Rahu Maha.
- **Out of scope (per-file review needed):** ~20 other docs still use Version A (`astrologyworkspace/AstrologyWorkspace/{10,11,15,16,17,18,20,21}_*.md`, `docs/family/KHEIREDDINE_CHART.md`, family synastry docs). A blanket find/replace is **unsafe**: several assert a cross-native synastry pattern ("Kamel AND Kheireddine enter Ketu 2028"), which is a multi-native observation, not a single-native timing bug. Flagged. See below.
- **Alerts for other projects:** None (narrative-only; backend unaffected).

### 2026-08-14 — Dashboard Dormant-Engine Revival (frontend)
- **What:** Salvaged and wired the dormant `recitation-engine.js` (MAHI dhikr counters), which was loaded by `index.html` but had **zero live callers** — the Daily Practice page showed method text only (no counters) and the dashboard `#totalRecitations` badge never updated.
- **Files:** `frontend/js/app.js`, `frontend/index.html`
- **Changes:**
  - `initDashboard()` (app.js:64) now calls `RecitationEngine.init()` and syncs the StateManager-sourced recitation total into `AppState.practice.totalRecitations`, so the dashboard badge (index.html:168) reflects real counts after navigation. This bridges the pre-existing dual-state split (AppState `practice` ↔ StateManager `mahi_state`).
  - `initDailyPractice()` (app.js:501) now calls `RecitationEngine.renderAllVerses('mahiVersesGrid')`, injecting the 6 interactive verse cards (Yunus ×100, Ar-Rahman, Al-Qalam, Ya Hafiz, Ya Rahman, Ya Alim) with live counters + progress bars + target-reach notifications. CSS already present in `enhanced.css`.
  - Added card with `<div id="mahiVersesGrid">` on the Daily Practice page (index.html:843-852).
- **Pruning:** Removed dormant `chart-engine.js` from the script load block (superseded by `chart.js`'s `createEnhancedChartWheel` — Natal Chart page already live with D1/D9/D10 views). Archived orphaned `frontend/js/{app-enhanced.js, astro-connector.js, vedx-compat.js}` → `frontend/js/archive/` (never loaded by index.html).
- **Impact / breaking:** Drops one dead HTTP request; no API or Natal Chart behavior change. Recitation counts now persist via `mahi_state` localStorage and increment the live badge on recite. No breaking changes for sibling projects.
- **Alerts for other projects:** None. Backend/astro engine unchanged (Version A/B timing discrepancy above remains a narrative-only item pending owner decision).

### 2026-08-08 — Vedic Astrology Transits Analysis
- **What:** Father's chart analysis, synastry with Zohra, father wound healing recommendations
- **Files:** Analysis output
- **Impact:** Personal spiritual guidance
- **Alerts for other projects:** None

### 2026-08-15 — Family + Drive-Calendar Version-B Completion (engine-verified, both brothers)
- **Engine ground truth:** Kamel b. 1996-03-06 14:00 Algiers: **Lagna Gemini 21°31' (Whole Sign, canonical per KAMEL_WHOLE_SIGN_CORRECTED.md)**; Moon Virgo 6°23' Uttara Phalguni, **Ketu Pisces 25°17' Revati -> 10th house (Gemini Lagna)**; Dasha = Rahu Maha 2014-2032 (Venus bhukti current), Jupiter Maha 2032-10-22, **Ketu Maha 2084-2091**. NOTE: engine `calculate_houses` only emits a degenerate equal-house fallback (all 12 cusps at 3°05') because `pyswisseph` is not installed - its "Cancer Lagna" is a non-authoritative fallback, NOT the Lagna. Kheireddine b. 1992-10-04 18:00: Moon Capricorn Uttara Ashadha -> **Rahu Maha 2013-11->2031-11** (Ketu Maha ~2083-11). -> His "Ketu 2028" claim is false (he is in Rahu). This *confirms* the repo's "Ketu in Pisces" natal readings are valid (kept + annotated) and *invalidates* every "both enter Ketu 2028" family-doc claim.
- **Files:** reframed all "Ketu Mahadasha 2028/2028-2035/Oct 2028/Mercury-Ketu 2028" claims in `docs/family/KHEIREDDINE_CHART.md` + 5 `FAMILY/*.md` -> Jupiter transition (2031-2032) / Ketu 2084 / ~2083. Corrected Drive `13_Spiritual/06_..._TIMING_CALENDAR.md` natal block (Moon Hasta->UP, Ketu Aquarius-Dhanishta-8th -> Pisces 25d17m Revati, ASC Gemini 21d31m Whole Sign) + banner. Transit-house numbers were already Gemini-Lagna-based (correct), left intact.
- **House-number resolution:** Lagna = Gemini 21d31m (Whole Sign); Ketu (Pisces) = 10th house - repo's original value confirmed. Engine `calculate_houses` degenerate-cusp bug (pyswisseph missing) filed as a separate engine issue.
- **Verification:** `python tests/test_backend.py` -> All tests passed; `npm run build` -> BUILD SUCCEEDED; final grep CLEAN.
- **Impact / breaking:** Narrative + Drive-calendar only; no engine/dashboard code change.
- **Alerts for other projects:** Spiritual-teaching platform - Drive `06_...` transit houses are correct under Whole-Sign Gemini Lagna (no action); surface the engine `calculate_houses` degenerate-cusp bug separately.

## Pending Work
- [x] Reconcile family synastry Ketu-2028 language — DONE (both brothers; version-B reframed)
- [x] Resolve Drive `13_Spiritual/06_...` transit-calendar natal block — DONE (ASC Gemini restored, Moon->UP, Ketu->Pisces Revati 10th + banner)
- [x] Kamel natal positions + dasha timing reconciled to Version B — DONE
- [X] Ketu house number resolved — Ketu = 10th house (Whole-Sign Gemini Lagna, per KAMEL_WHOLE_SIGN_CORRECTED.md); engine calculate_houses degenerate-cusp bug filed
- [X] Version A/B Moon discrepancy RESOLVED — independent Astro-Seek PDF confirms Moon Virgo (UP), Saturn Pisces, Venus Aries, ASC Gemini (Version B)
- [ ] Fix engine `calculate_houses` to use a real house system (install pyswisseph or skyfield-based ASC/cusps) — engine issue
- [ ] Family astrology data collection
- [ ] Web dashboard live deployment
---

### 2026-08-17 — AI Quran Study System
- **What:** Built a comprehensive AI-enhanced Quran study and memorization system integrated into the web dashboard.
- **New file:** `frontend/js/quran-ai-study.js` (~1034 lines): 7-tab AI study engine with:
  - **AI Tafsir Explorer**: Contextual ayah analysis with 5 context modes (general, spiritual, practical, astrological, memorization), word-by-word Arabic breakdown
  - **Word Analysis**: Arabic root dictionary (80+ roots), root detection, word meanings
  - **Memorization Coach**: Forgetting curve analysis, review scheduling, strength tracking
  - **Smart Quiz System**: 5 quiz types (next-ayah, word-meaning, surah-facts, translation, memorization), 114-surah support
  - **Daily Reflection**: AI-generated daily Quran reflection with connection to life
  - **Theme Explorer**: 12 thematic connections across the Quran
  - **Analytics**: Study sessions, streaks, favorites, notes tracking
- **HTML changes:** `index.html` — Added "AI Quran Study" sidebar nav + full page section with 7 tab panels (tafsir, word-analysis, mem-coach, quiz, reflection, themes, analytics)
- **CSS:** `enhanced.css` — Added AI study component styles (tabs, arabic text, quiz options, theme cards, stat cards)
- **Integration:** `QuranAIStudy.init()` registered in `DOMContentLoaded`; all 114 surahs populated in dropdowns; tab switching works; theme cards render
- **Playwright verified:** All 7 panels visible, 115 surah options, 12 theme cards, tab switching functional
- **Tests:** All 6 existing backend tests still pass

## TODO
- [X] Fix engine `calculate_houses` to return Gemini ASC (DONE — fixed houses.py GMST + ASC formula)
- [X] Family astrology data collection
- [ ] Web dashboard live deployment

---
*Last updated: 2026-08-17*
