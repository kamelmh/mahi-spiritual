/**
 * Regenerate transits.json using Swiss Ephemeris (Moshier) + Lahiri ayanamsa.
 * Node replacement for backend/generate.py's transit path (no Python required).
 * Run: node backend/regenerate-transits.js
 */

const fs = require('fs');
const path = require('path');
const sweph = require('sweph');

const c = sweph.constants;

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

const NAKSHATRAS = [
  { name: "Ashwini", lord: "Ketu", start: 0, end: 13.333 },
  { name: "Bharani", lord: "Venus", start: 13.333, end: 26.667 },
  { name: "Krittika", lord: "Sun", start: 26.667, end: 40.0 },
  { name: "Rohini", lord: "Moon", start: 40.0, end: 53.333 },
  { name: "Mrigashira", lord: "Mars", start: 53.333, end: 66.667 },
  { name: "Ardra", lord: "Rahu", start: 66.667, end: 80.0 },
  { name: "Punarvasu", lord: "Jupiter", start: 80.0, end: 93.333 },
  { name: "Pushya", lord: "Saturn", start: 93.333, end: 106.667 },
  { name: "Ashlesha", lord: "Mercury", start: 106.667, end: 120.0 },
  { name: "Magha", lord: "Ketu", start: 120.0, end: 133.333 },
  { name: "Purva Phalguni", lord: "Venus", start: 133.333, end: 146.667 },
  { name: "Uttara Phalguni", lord: "Sun", start: 146.667, end: 160.0 },
  { name: "Hasta", lord: "Moon", start: 160.0, end: 173.333 },
  { name: "Chitra", lord: "Mars", start: 173.333, end: 186.667 },
  { name: "Swati", lord: "Rahu", start: 186.667, end: 200.0 },
  { name: "Vishakha", lord: "Jupiter", start: 200.0, end: 213.333 },
  { name: "Anuradha", lord: "Saturn", start: 213.333, end: 226.667 },
  { name: "Jyeshtha", lord: "Mercury", start: 226.667, end: 240.0 },
  { name: "Mula", lord: "Ketu", start: 240.0, end: 253.333 },
  { name: "Purva Ashadha", lord: "Venus", start: 253.333, end: 266.667 },
  { name: "Uttara Ashadha", lord: "Sun", start: 266.667, end: 280.0 },
  { name: "Shravana", lord: "Moon", start: 280.0, end: 293.333 },
  { name: "Dhanishta", lord: "Mars", start: 293.333, end: 306.667 },
  { name: "Shatabhisha", lord: "Rahu", start: 306.667, end: 320.0 },
  { name: "Purva Bhadra", lord: "Jupiter", start: 320.0, end: 333.333 },
  { name: "Uttara Bhadra", lord: "Saturn", start: 333.333, end: 346.667 },
  { name: "Revati", lord: "Mercury", start: 346.667, end: 360.0 },
];

const DIGNITY = {
  Aries: { Mars: "own_sign", Sun: "friend", Moon: "enemy", Mercury: "friend", Jupiter: "enemy", Venus: "enemy", Saturn: "enemy" },
  Taurus: { Venus: "own_sign", Moon: "friend", Mercury: "friend", Saturn: "friend", Sun: "enemy", Mars: "enemy", Jupiter: "enemy" },
  Gemini: { Mercury: "own_sign", Sun: "friend", Venus: "friend", Saturn: "friend", Moon: "enemy", Mars: "enemy", Jupiter: "enemy" },
  Cancer: { Moon: "own_sign", Mars: "friend", Jupiter: "friend", Mercury: "enemy", Venus: "enemy", Sun: "enemy", Saturn: "enemy" },
  Leo: { Sun: "own_sign", Mars: "friend", Jupiter: "friend", Mercury: "friend", Venus: "enemy", Saturn: "enemy", Moon: "enemy" },
  Virgo: { Mercury: "own_sign", Venus: "friend", Saturn: "friend", Sun: "enemy", Moon: "enemy", Mars: "enemy", Jupiter: "enemy" },
  Libra: { Venus: "own_sign", Saturn: "friend", Mercury: "friend", Moon: "enemy", Mars: "enemy", Jupiter: "enemy", Sun: "enemy" },
  Scorpio: { Mars: "own_sign", Moon: "friend", Sun: "friend", Jupiter: "friend", Mercury: "enemy", Venus: "enemy", Saturn: "enemy" },
  Sagittarius: { Jupiter: "own_sign", Sun: "friend", Mars: "friend", Moon: "enemy", Mercury: "enemy", Venus: "enemy", Saturn: "enemy" },
  Capricorn: { Saturn: "own_sign", Mercury: "friend", Venus: "friend", Jupiter: "enemy", Moon: "enemy", Mars: "friend", Sun: "enemy" },
  Aquarius: { Saturn: "own_sign", Mercury: "friend", Venus: "friend", Jupiter: "enemy", Moon: "enemy", Mars: "friend", Sun: "enemy" },
  Pisces: { Jupiter: "own_sign", Moon: "friend", Mars: "friend", Sun: "enemy", Mercury: "enemy", Venus: "friend", Saturn: "enemy" },
};

const EXALT = { Sun: "Aries", Moon: "Taurus", Mars: "Capricorn", Mercury: "Virgo", Jupiter: "Cancer", Venus: "Pisces", Saturn: "Libra" };
const DEBIL = { Sun: "Libra", Moon: "Scorpio", Mars: "Cancer", Mercury: "Pisces", Jupiter: "Capricorn", Venus: "Virgo", Saturn: "Aries" };
const MOOLATRIKONA = { Sun: "Leo1-20", Moon: "Taurus4-30", Mars: "Aries0-12", Mercury: "Virgo16-20", Jupiter: "Sagittarius0-10", Venus: "Libra0-15", Saturn: "Aquarius0-20" };

function getSign(lon) {
  lon = ((lon % 360) + 360) % 360;
  const idx = Math.floor(lon / 30);
  return { sign: SIGNS[idx], degree: lon - idx * 30, lon };
}

function getNakshatra(lon) {
  lon = ((lon % 360) + 360) % 360;
  for (const nak of NAKSHATRAS) {
    if (lon >= nak.start && lon < nak.end) {
      const segment = lon - nak.start;
      const padaSize = (nak.end - nak.start) / 4;
      const pada = Math.floor(segment / padaSize) + 1;
      return { name: nak.name, lord: nak.lord, pada };
    }
  }
  return { name: "Revati", lord: "Mercury", pada: 4 };
}

function dignityOf(name, sign, degree) {
  if (DEBIL[name] === sign) return "debilitated";
  if (EXALT[name] === sign) return "exalted";
  const mt = MOOLATRIKONA[name];
  if (mt) {
    const [ms, range] = mt.split(/(?<=\d)(?=[A-Za-z])/);
    const mSign = mt.match(/^([A-Za-z]+)(\d+)-(\d+)$/);
    if (mSign && mSign[1] === sign) {
      const lo = parseInt(mSign[2], 10), hi = parseInt(mSign[3], 10);
      if (degree >= lo && degree < hi) return "moolatrikona";
    }
  }
  const rel = (DIGNITY[sign] || {})[name];
  if (rel === "own_sign") return "own_sign";
  if (rel === "friend") return "friend";
  if (rel === "enemy") return "enemy";
  return "neutral";
}

function calculateD9(signName, degInSign) {
  const signIdx = SIGNS.indexOf(signName);
  const nav = 30.0 / 9;
  const navIdx = Math.floor(degInSign / nav);
  const clampedIdx = Math.min(navIdx, 8);
  const modality = signIdx % 3;
  let startIdx;
  if (modality === 0) startIdx = signIdx;
  else if (modality === 1) startIdx = (signIdx + 8) % 12;
  else startIdx = (signIdx + 4) % 12;
  const d9SignIdx = (startIdx + clampedIdx) % 12;
  const d9Degree = (degInSign % nav) * 9;
  return { sign: SIGNS[d9SignIdx], degree: d9Degree };
}

function calculateD10(signName, degInSign) {
  const signIdx = SIGNS.indexOf(signName);
  const nav = 30.0 / 10;
  const navIdx = Math.floor(degInSign / nav);
  const clampedIdx = Math.min(navIdx, 9);
  const modality = signIdx % 3;
  let startIdx;
  if (modality === 0) startIdx = signIdx;
  else if (modality === 1) startIdx = (signIdx + 4) % 12;
  else startIdx = (signIdx + 8) % 12;
  const d10SignIdx = (startIdx + clampedIdx) % 12;
  const d10Degree = (degInSign % nav) * 10;
  return { sign: SIGNS[d10SignIdx], degree: d10Degree };
}

sweph.set_sid_mode(c.SE_SIDM_LAHIRI, 0, 0);
const FLAGS = c.SEFLG_SWIEPH | c.SEFLG_SPEED | c.SEFLG_SIDEREAL;

const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const day = now.getDate();
const hour = now.getHours() + now.getMinutes() / 60;

const jd = sweph.julday(year, month, day, hour, 1);
const ayanamsa = sweph.get_ayanamsa_ut(jd);

console.log(`Transits for ${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')} (local)`);
console.log(`Ayanamsa (Lahiri): ${ayanamsa.toFixed(4)}°  JD: ${jd}`);

const SWEPH_BODIES = {
  Sun: c.SE_SUN, Moon: c.SE_MOON, Mercury: c.SE_MERCURY,
  Venus: c.SE_VENUS, Mars: c.SE_MARS, Jupiter: c.SE_JUPITER,
  Saturn: c.SE_SATURN, Uranus: c.SE_URANUS, Neptune: c.SE_NEPTUNE,
};

const currentTransits = {};

for (const [name, seId] of Object.entries(SWEPH_BODIES)) {
  const r = sweph.calc_ut(jd, seId, FLAGS);
  if (r.flag === c.ERR || !r.data) {
    console.error(`  ${name}: ERROR ${r.error}`);
    continue;
  }
  const siderealLon = ((r.data[0] % 360) + 360) % 360;
  const tropicalLon = ((siderealLon + ayanamsa) % 360 + 360) % 360;
  const s = getSign(siderealLon);
  const nak = getNakshatra(siderealLon);
  const speed = r.data[3] || 0;
  const d9 = calculateD9(s.sign, s.degree);
  const d10 = calculateD10(s.sign, s.degree);

  currentTransits[name] = {
    tropical: Math.round(tropicalLon * 100) / 100,
    sidereal: Math.round(siderealLon * 100) / 100,
    sign: s.sign,
    degree: Math.round(s.degree * 100) / 100,
    minute: Math.floor((s.degree % 1) * 60),
    nakshatra: nak.name,
    nakshatra_lord: nak.lord,
    pada: nak.pada,
    dignity: dignityOf(name, s.sign, s.degree),
    d9: { sign: d9.sign, degree: Math.round(d9.degree * 100) / 100 },
    d10: { sign: d10.sign, degree: Math.round(d10.degree * 100) / 100 },
  };
  console.log(`  ${name.padEnd(10)} ${s.sign.padEnd(12)} ${s.degree.toFixed(2)}° ${nak.name} P${nak.pada}  [${currentTransits[name].dignity}]`);
}

// Rahu (Mean Node) + Ketu
const rahuR = sweph.calc_ut(jd, c.SE_MEAN_NODE, FLAGS);
const rahuLon = ((rahuR.data[0] % 360) + 360) % 360;
const ketuLon = (rahuLon + 180) % 360;
const rahuTropical = ((rahuLon + ayanamsa) % 360 + 360) % 360;
const ketuTropical = ((ketuLon + ayanamsa) % 360 + 360) % 360;

for (const [name, lon, trop] of [["Rahu", rahuLon, rahuTropical], ["Ketu", ketuLon, ketuTropical]]) {
  const s = getSign(lon);
  const nak = getNakshatra(lon);
  const d9 = calculateD9(s.sign, s.degree);
  const d10 = calculateD10(s.sign, s.degree);
  currentTransits[name] = {
    tropical: Math.round(trop * 100) / 100,
    sidereal: Math.round(lon * 100) / 100,
    sign: s.sign,
    degree: Math.round(s.degree * 100) / 100,
    minute: Math.floor((s.degree % 1) * 60),
    nakshatra: nak.name,
    nakshatra_lord: nak.lord,
    pada: nak.pada,
    dignity: "neutral",
    d9: { sign: d9.sign, degree: Math.round(d9.degree * 100) / 100 },
    d10: { sign: d10.sign, degree: Math.round(d10.degree * 100) / 100 },
  };
  console.log(`  ${name.padEnd(10)} ${s.sign.padEnd(12)} ${s.degree.toFixed(2)}° ${nak.name} P${nak.pada}`);
}

// ─── Aspect analysis for each family member ──────────────────────
const familyPath = path.join(__dirname, '..', 'frontend', 'data', 'family.json');
const family = JSON.parse(fs.readFileSync(familyPath, 'utf8'));

const ASPECT_TYPES = [
  { name: "conjunction", angle: 0, orb: 5, intensity: "strong" },
  { name: "opposition", angle: 180, orb: 5, intensity: "strong" },
  { name: "trine", angle: 120, orb: 5, intensity: "mild" },
  { name: "square", angle: 90, orb: 5, intensity: "moderate" },
];

const THEME_MAP = {
  "Saturn|square": { theme: "Saturn square — obstacles and growth through challenge", advice: "Work through obstacles, build discipline, avoid shortcuts" },
  "Saturn|opposition": { theme: "Saturn opposition — testing of relationships and partnerships", advice: "Review partnerships, accept limits, build maturity" },
  "Saturn|conjunction": { theme: "Saturn Return or Saturn transit — major life restructuring", advice: "Accept responsibility, build structures, be patient" },
  "Saturn|trine": { theme: "Saturn trine — disciplined support", advice: "Build steadily; harvest structured gains" },
  "Jupiter|conjunction": { theme: "Jupiter transit — expansion and growth", advice: "Embrace opportunities, expand horizons, be generous" },
  "Jupiter|opposition": { theme: "Jupiter opposition — awareness of excess", advice: "Balance expansion with responsibility" },
  "Jupiter|square": { theme: "Jupiter square — growth through friction", advice: "Avoid overcommitment; choose one path" },
  "Jupiter|trine": { theme: "Jupiter trine — blessings and ease", advice: "Say yes to mentorship and study" },
  "Rahu|conjunction": { theme: "Rahu transit — karmic lesson, obsession", advice: "Face fears, embrace growth, avoid obsession" },
  "Rahu|opposition": { theme: "Rahu opposition — foreign pull across the axis", advice: "Balance natal gift with transit hunger" },
  "Rahu|square": { theme: "Rahu square — unconventional pressure", advice: "Channel curiosity; avoid shortcuts" },
  "Rahu|trine": { theme: "Rahu trine — unconventional opportunity", advice: "Test new methods carefully" },
  "Ketu|conjunction": { theme: "Ketu transit — detachment and release", advice: "Let go of what no longer serves" },
  "Ketu|opposition": { theme: "Ketu opposition — release across the axis", advice: "Simplify; trust the emptying" },
  "Ketu|square": { theme: "Ketu square — spiritual friction", advice: "Withdraw briefly; reassess attachments" },
  "Ketu|trine": { theme: "Ketu trine — quiet clarity", advice: "Meditate; follow the subtle signal" },
  "Mars|conjunction": { theme: "Mars transit — energy surge, action needed", advice: "Direct energy positively, avoid conflict" },
  "Mars|square": { theme: "Mars square — frustration, need for patience", advice: "Channel energy carefully, avoid impulsive action" },
  "Mars|opposition": { theme: "Mars opposition — competitive tension", advice: "Negotiate; don't force" },
  "Mars|trine": { theme: "Mars trine — confident action", advice: "Move decisively on the right battle" },
  "Sun|conjunction": { theme: "Solar return — personal new year, identity focus", advice: "Focus on self-expression, vitality" },
  "Sun|opposition": { theme: "Sun opposition — self vs other spotlight", advice: "Collaborate; don't dominate" },
  "Sun|square": { theme: "Sun square — ego friction", advice: "Lower the temperature; pick your battles" },
  "Sun|trine": { theme: "Sun trine — vitality support", advice: "Lead gently; visibility is favored" },
  "Moon|conjunction": { theme: "Monthly lunar return — emotional refresh", advice: "Check in with emotions, set monthly intentions" },
  "Moon|square": { theme: "Moon square — emotional friction", advice: "Name the feeling; don't react mid-storm" },
  "Moon|opposition": { theme: "Moon opposition — push-pull of needs", advice: "Balance self-care with others' demands" },
  "Moon|trine": { theme: "Moon trine — emotional ease", advice: "Nurture; connect with home/base" },
  "Venus|conjunction": { theme: "Venus transit — love and values activate", advice: "Invest in beauty, bonds, and worth" },
  "Venus|opposition": { theme: "Venus opposition — relational mirror", advice: "Meet halfway; review give/take" },
  "Venus|square": { theme: "Venus square — values tension", advice: "Clarify wants vs shoulds" },
  "Venus|trine": { theme: "Venus trine — harmony and charm", advice: "Socialize; create; enjoy" },
  "Mercury|conjunction": { theme: "Mercury transit — mind on fire", advice: "Write, negotiate, document; watch overthinking" },
  "Mercury|opposition": { theme: "Mercury opposition — dialogue across the axis", advice: "Listen as much as you speak" },
  "Mercury|square": { theme: "Mercury square — mental friction", advice: "Double-check details and messages" },
  "Mercury|trine": { theme: "Mercury trine — clear communication", advice: "Teach, pitch, publish" },
};

function analyzeMember(name, natalPlanets) {
  const transits = [];
  const significant = [];

  for (const [tp, td] of Object.entries(currentTransits)) {
    if (["Uranus", "Neptune"].includes(tp)) continue;
    for (const [np, nd] of Object.entries(natalPlanets || {})) {
      if (["Uranus", "Neptune", "Pluto"].includes(np)) continue;
      if (nd.error) continue;

      let diff = Math.abs(td.sidereal - nd.sidereal);
      if (diff > 180) diff = 360 - diff;

      for (const asp of ASPECT_TYPES) {
        if (Math.abs(diff - asp.angle) <= asp.orb) {
          const info = {
            transit_planet: tp,
            transit_sign: td.sign,
            natal_planet: np,
            natal_sign: nd.sign,
            aspect: asp.name,
            intensity: asp.intensity,
            degrees_orb: Math.round(Math.abs(diff - asp.angle) * 10) / 10,
          };
          transits.push(info);
          if (asp.intensity === "strong" || asp.intensity === "moderate") {
            significant.push(info);
          }
        }
      }
    }
  }

  const predictions = [];
  const seen = new Set();
  for (const t of significant) {
    const key = `${t.transit_planet}|${t.aspect}`;
    const mapped = THEME_MAP[key];
    if (mapped && !seen.has(key + t.natal_planet)) {
      seen.add(key + t.natal_planet);
      predictions.push({
        planet: t.transit_planet,
        aspect: t.aspect,
        natal_planet: t.natal_planet,
        theme: mapped.theme,
        advice: mapped.advice,
      });
    }
  }

  return {
    member: name,
    transit_count: transits.length,
    significant_count: significant.length,
    significant_transits: significant,
    predictions,
  };
}

const memberAnalyses = {};
// family.json structure: either { Kamel: {...}, ... } or { members: [...] }
const members = family.members || family;
if (Array.isArray(members)) {
  for (const m of members) {
    memberAnalyses[m.name || m.member] = analyzeMember(m.name || m.member, m.planets);
  }
} else if (typeof members === "object") {
  for (const [key, m] of Object.entries(members)) {
    if (m && typeof m === "object" && m.planets) {
      memberAnalyses[m.name || key] = analyzeMember(m.name || key, m.planets);
    }
  }
}

const familyThemes = [
  "Saturn is transiting — family-wide themes of responsibility and structure",
  "Jupiter is transiting — family-wide themes of expansion and growth",
  "Rahu is transiting — family-wide themes of karmic lessons and obsession",
];

const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
const output = {
  date: dateStr,
  current_transits: currentTransits,
  member_analyses: memberAnalyses,
  family_themes: familyThemes,
};

const outPath = path.join(__dirname, '..', 'frontend', 'data', 'transits.json');
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');
console.log(`\ntransits.json updated (${dateStr}): ${outPath}`);
console.log(`Members analyzed: ${Object.keys(memberAnalyses).join(', ')}`);
