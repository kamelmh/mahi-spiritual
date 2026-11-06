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

// ─── SW cache bumped ───
const sw = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'sw.js'), 'utf8');
ok(/mahi-spiritual-v8/.test(sw), 'SW cache v8');

// ─── package / regenerate scripts parse ───
// already node --check'd externally

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
