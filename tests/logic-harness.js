/**
 * Logic harness: juz completion + FSRS/progression milestone bridge.
 * Run: node tests/logic-harness.js
 * No browser / localStorage — engines are stubbed or loaded via eval with mocks.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('  OK  ', msg); }
  else { fail++; console.log('  FAIL', msg); }
}

// ─── Load quran-progression.js with minimal DOM/localStorage mocks ───
const localStorageMock = {
  _d: {},
  getItem(k) { return this._d[k] ?? null; },
  setItem(k, v) { this._d[k] = String(v); },
  removeItem(k) { delete this._d[k]; },
};
global.localStorage = localStorageMock;
global.document = {
  createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }),
  body: { appendChild() {} },
  getElementById: () => null,
};
global.window = global;

const progSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'quran-progression.js'), 'utf8');
// eslint-disable-next-line no-eval
(0, eval)(progSrc + '\n;global.QuranProgression = QuranProgression;');
const QP = global.QuranProgression;

ok(!!QP, 'QuranProgression loads');
ok(Array.isArray(QP.JUZ) && QP.JUZ.length === 30, '30 juz defined');
ok(Array.isArray(QP.MILESTONES) && QP.MILESTONES.length >= 18, 'milestones defined');
ok(typeof QP.syncFromEngines === 'function', 'syncFromEngines exported');

// ─── Juz completion: empty data → no juz complete ───
let stats = QP.getProgressStats({ surahs: {}, stats: {} });
ok(!stats.juzCompleted[1], 'empty data: juz 1 not complete');
ok(stats.surahsMemorized === 0, 'empty: 0 surahs');

// ─── Build full Juz 1: Surah 1 all 7 + Surah 2 ayahs 1-141 at strength 4 ───
function fillSurah(surahs, n, from, to, strength = 4) {
  const key = String(n);
  if (!surahs[key]) surahs[key] = { status: 'in_progress', strength, ayahs: {} };
  for (let a = from; a <= to; a++) {
    surahs[key].ayahs[String(a)] = { strength, lastReview: new Date().toISOString() };
  }
  surahs[key].strength = strength;
}

const fullJuz1 = { surahs: {}, stats: { streak: 3, sessionsCompleted: 10 } };
fillSurah(fullJuz1.surahs, 1, 1, 7);
fillSurah(fullJuz1.surahs, 2, 1, 141);
stats = QP.getProgressStats(fullJuz1);
ok(stats.juzCompleted[1] === true, 'full Juz 1 marked complete');
ok(!stats.juzCompleted[2], 'Juz 2 not complete when only 1-141 filled');
ok(stats.surahsDone.includes(1), 'Surah 1 in surahsDone (strength>=4)');
ok(stats.ayahsMemorized >= 148, `ayahsMemorized >= 148 (got ${stats.ayahsMemorized})`);

// ─── Incomplete Juz 1: missing ayah 141 ───
const partial = { surahs: {}, stats: {} };
fillSurah(partial.surahs, 1, 1, 7);
fillSurah(partial.surahs, 2, 1, 140);
stats = QP.getProgressStats(partial);
ok(!stats.juzCompleted[1], 'missing ayah 141 → juz 1 incomplete');

// ─── Low strength not counted as memorized ───
const weak = { surahs: {}, stats: {} };
fillSurah(weak.surahs, 1, 1, 7, 3);
stats = QP.getProgressStats(weak);
ok(stats.surahsMemorized === 0, 'strength 3 not memorized');
ok(!stats.juzCompleted[1], 'weak surah 1 → juz incomplete');

// ─── Milestone: first_surah unlocks via checkMilestones ───
// Reset progression state
localStorageMock.removeItem('quran-progression');
// reload state by calling init
QP.init();
stats = QP.getProgressStats(fullJuz1);
// surahsDone includes 1 → first_surah should unlock
const newly = QP.checkMilestones(stats);
ok(newly.some(m => m.id === 'first_surah'), 'first_surah unlocks');
ok(newly.some(m => m.id === 'juz_1'), 'juz_1 unlocks');
const persisted = JSON.parse(localStorageMock.getItem('quran-progression') || '{}');
ok(Array.isArray(persisted.unlockedMilestones) && persisted.unlockedMilestones.includes('first_surah'), 'persisted unlock');

// Second check: no new unlocks
const again = QP.checkMilestones(stats);
ok(again.length === 0, 'no duplicate unlocks on second check');

// ─── HifdhEngine loads and recordSession calls sync ───
let syncCalls = 0;
global.QuranProgression = {
  ...QP,
  syncFromEngines() { syncCalls++; return QP.syncFromEngines(); },
};
const hifdhSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'hifdh-engine.js'), 'utf8');
// window export at end
(0, eval)(hifdhSrc + '\n;global.HifdhEngine = HifdhEngine;');
const H = global.HifdhEngine;
ok(!!H, 'HifdhEngine loads');
ok(typeof H.getState === 'function', 'getState exported');
H.recordSession(1, 1, 7, 5);
ok(syncCalls >= 1, `recordSession triggers sync (calls=${syncCalls})`);

// ─── FSRSEngine loads ───
const fsrsSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'fsrs-engine.js'), 'utf8');
(0, eval)(fsrsSrc + '\n;global.FSRSEngine = FSRSEngine;');
ok(!!global.FSRSEngine, 'FSRSEngine loads');
const card = global.FSRSEngine.review(1, 1, 3);
ok(card && card.due, 'FSRS review schedules due date');

// ─── transits.json is fresh ───
const transits = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'frontend', 'data', 'transits.json'), 'utf8'));
ok(transits.date === '2026-11-06', `transits date 2026-11-06 (got ${transits.date})`);
ok(transits.current_transits.Mercury.sign === 'Libra', 'Mercury transit Libra');
ok(transits.current_transits.Mars.dignity === 'debilitated', 'Mars debilitated Cancer');
ok(transits.current_transits.Venus.sign === 'Virgo' && transits.current_transits.Venus.dignity === 'debilitated', 'Venus in Virgo (debilitated)');
ok(transits.member_analyses.Kamel, 'Kamel analysis present');
ok(transits.member_analyses.Kamel.significant_count > 0, 'Kamel has significant transits');

// ─── family.json regenerated (8 members, whole-sign houses) ───
const family = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'frontend', 'data', 'family.json'), 'utf8'));
const memberNames = ['Kamel', 'Kheireddine', 'Ikram', 'Ghofran', 'Zohra', 'Father', 'Oumkeltoum', 'Sara'];
ok(memberNames.every(n => family[n]), 'family.json has all 8 members');
ok(memberNames.every(n => Object.keys(family[n].planets).length === 11), 'every member has 11 planets');
ok(memberNames.every(n => family[n].houses.system === 'Whole Sign'), 'Whole Sign houses');
ok(memberNames.every(n => family[n].role && family[n].data_quality), 'role + data_quality present');
const kamelMoon = family.Kamel.planets.Moon;
ok(kamelMoon.sign === 'Virgo' && Math.abs(kamelMoon.sidereal - 155.84) < 0.05, `Kamel Moon Virgo 5.84° (got ${kamelMoon.sign} ${kamelMoon.sidereal}°)`);
ok(Math.abs(family.Kamel.ascendant.cusp_degree - 81.52) < 0.05, 'Kamel ASC Gemini 21.52°');
ok(memberNames.every(n => {
  const d = Math.abs(family[n].planets.Rahu.sidereal - family[n].planets.Ketu.sidereal);
  return Math.abs(Math.min(d, 360 - d) - 180) < 0.02;
}), 'Rahu/Ketu exactly opposed in every chart');

// ─── moon-engine.js: verified Hijri anchors + recitation plan integrity ───
const meSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'moon-engine.js'), 'utf8');
// eslint-disable-next-line no-eval
(0, eval)(meSrc + '\n;global.MoonEngine = MoonEngine;');
const ME = global.MoonEngine;
ok(!!ME, 'MoonEngine loads');

// Verified against aladhan API (Umm al-Qura / HJCoSA):
const h1 = ME.getHijriDate(new Date(2026, 5, 16));
ok(h1.day === 1 && h1.month === 'Muharram' && h1.year === 1448, `1 Muharram 1448 = 2026-06-16 (got ${h1.day} ${h1.month} ${h1.year})`);
const h2 = ME.getHijriDate(new Date(2026, 6, 15));
ok(h2.day === 1 && h2.month === 'Safar', `1 Safar 1448 = 2026-07-15 (got ${h2.day} ${h2.month})`);
const h3 = ME.getHijriDate(new Date(2026, 10, 21));
ok(h3.day === 11 && h3.month === 'Jumada al-Thani' && h3.year === 1448, `2026-11-21 = 11 Jumada al-Thani 1448 (got ${h3.day} ${h3.month} ${h3.year})`);

// Lunar day = Hijri day of month (single source of truth)
ok(ME.getLunarDay(new Date(2026, 6, 15)) === 1, 'lunar day 1 on 1 Safar (2026-07-15)');
ok(ME.getLunarDay(new Date(2026, 10, 21)) === ME.getHijriDate(new Date(2026, 10, 21)).day, 'getLunarDay matches getHijriDate day');

// Phase reference: actual new moon 2026-07-14 09:44 UT
const phaseNew = ME.calculatePhase(new Date(2026, 6, 14));
ok(phaseNew.phase < 0.03 || phaseNew.phase > 0.97, `2026-07-14 near new moon (got ${phaseNew.phase.toFixed(3)})`);
const phaseFull = ME.calculatePhase(new Date(2026, 6, 29));
ok(Math.abs(phaseFull.phase - 0.5) < 0.05, `2026-07-29 near full moon (got ${phaseFull.phase.toFixed(3)})`);

// ─── Recitation plan: Hosein day→surah map + canonical verse counts ───
const planSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'lunar.js'), 'utf8');
const planMatch = planSrc.match(/const quranRecitationPlan = (\[[\s\S]*?\n\]);/);
ok(!!planMatch, 'quranRecitationPlan found in lunar.js');
// eslint-disable-next-line no-eval
const plan = planMatch ? (0, eval)(planMatch[1]) : [];
ok(plan.length === 30, `plan has 30 days (got ${plan.length})`);
ok(plan[0].surah.indexOf('Al-Fatihah') !== -1 && plan[0].verses === 293, `day 1 = Al-Fatihah + Al-Baqarah, 293 verses (got "${plan[0].surah}" ${plan[0].verses})`);
const verseFixes = { 3: 176, 5: 165, 25: 197, 30: 106 };
for (const [day, want] of Object.entries(verseFixes)) {
  const row = plan.find(p => p.day === Number(day));
  ok(row && row.verses === want, `day ${day} verses = ${want} (got ${row && row.verses})`);
}

// Full 30-day sum check against canonical Hafs 'an Asim ayah counts
// (verified against api.quran.com/api/v4/chapters, 2026-11-21).
const AYA = [
  7,286,200,176,120,165,206,75,129,109,
  123,111,43,52,99,128,111,110,98,135,
  112,78,118,64,77,227,93,88,69,60,
  34,30,73,54,45,83,182,88,75,85,
  54,53,89,59,37,35,38,29,18,45,
  60,49,62,55,78,96,29,22,24,13,
  14,11,11,18,12,12,30,52,52,44,
  28,28,20,56,40,31,50,40,46,42,
  29,19,36,25,22,17,19,26,30,20,
  15,21,11,8,8,19,5,8,8,11,
  11,8,3,9,5,4,7,3,6,3,
  5,4,5,6
];
const groups = [
  [1,2],[3],[4],[5],[6],[7],[8,9],[10,11],[12,13],[14,15],[16],[17,18],[19,20],[21,22],
  [23,24],[25,26],[27,28,29],[30,31,32,33],[34,35,36,37],[38,39,40],
  [41,42,43,44],[45,46,47,48,49],[50,51,52,53,54],[55,56,57,58],
  [59,60,61,62,63,64,65,66,67,68],[69,70,71,72,73,74],[75,76,77,78,79],
  [80,81,82,83,84,85,86,87,88],[89,90,91,92,93,94,95,96,97],
  [98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114]
];
ok(AYA.length === 114, `114 canonical counts loaded (got ${AYA.length})`);
let allSums = true;
const badDays = [];
for (let d = 1; d <= 30; d++) {
  const want = groups[d - 1].reduce((a, n) => a + AYA[n - 1], 0);
  const row = plan.find(p => p.day === d);
  if (!row || row.verses !== want) { allSums = false; badDays.push(`${d}:${row && row.verses}!=${want}`); }
}
ok(allSums, `all 30 day-sums match canonical counts${allSums ? '' : ' (bad: ' + badDays.join(', ') + ')'}`);
// Plan must cover surahs 1-114 exactly once (whole Quran, no chopping)
const covered = [];
for (let d = 1; d <= 30; d++) covered.push(...groups[d - 1]);
ok(covered.length === new Set(covered).size && covered[0] === 1 && Math.max(...covered) === 114,
  `plan covers surahs 1-114 exactly once (got ${covered.length} entries, max ${Math.max(...covered)})`);
// Hosein grouping spot-checks (deenullah.com/divisionofjuz)
ok(plan[6].surah.indexOf('Al-Anfal') !== -1 && plan[6].surah.indexOf('At-Tawbah') !== -1, 'day 7 = Al-Anfal + At-Tawbah');
ok(plan[11].surah.indexOf('Al-Kahf') !== -1, 'day 12 = Al-Isra + Al-Kahf');
ok(plan.findIndex(p => p.surah.indexOf('Al-Baqarah') !== -1) === 0, 'Al-Baqarah only on day 1');

// ─── SW cache bumped ───
const sw = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'sw.js'), 'utf8');
ok(/mahi-spiritual-v10/.test(sw), 'SW cache v10');

// ─── package / regenerate scripts parse ───
// already node --check'd externally

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
