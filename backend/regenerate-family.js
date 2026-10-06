/**
 * Regenerate frontend/data/family.json — charts for all 8 family members.
 * Node port of backend/engine.py calculate_family_charts() using
 * Swiss Ephemeris (Moshier) + Lahiri ayanamsa (same math as regenerate-chart.js).
 *
 * Fixes inherited from the Python path:
 *  - birth times are CET -> converted to UT (Python treated them as UT: planets were ~1h/0.5° off)
 *  - ayanamsa from sweph (Lahiri) instead of the linear approximation
 *
 * Run: node backend/regenerate-family.js
 */

const fs = require('fs');
const path = require('path');
const sweph = require('sweph');

const c = sweph.constants;

// ─── Constants (port of engine.py) ──────────────────────────────
const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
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

const DIGNITIES = {
  exalted: { Aries: { planet: "Sun", degree: 10 }, Taurus: { planet: "Moon", degree: 3 }, Cancer: { planet: "Jupiter", degree: 5 }, Pisces: { planet: "Venus", degree: 27 }, Libra: { planet: "Saturn", degree: 20 } },
  debilitated: { Libra: { planet: "Sun", degree: 10 }, Scorpio: { planet: "Moon", degree: 3 }, Capricorn: { planet: "Jupiter", degree: 5 }, Virgo: { planet: "Venus", degree: 27 }, Aries: { planet: "Saturn", degree: 20 } },
  own_sign: { Leo: "Sun", Cancer: "Moon", Gemini: "Mercury", Virgo: "Mercury", Sagittarius: "Jupiter", Pisces: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Aries: "Mars", Scorpio: "Mars" },
};

const SIGN_LORDS = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury",
  Cancer: "Moon", Leo: "Sun", Virgo: "Mercury",
  Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

const SWEPH_BODIES = {
  Sun: c.SE_SUN, Moon: c.SE_MOON, Mercury: c.SE_MERCURY,
  Venus: c.SE_VENUS, Mars: c.SE_MARS, Jupiter: c.SE_JUPITER,
  Saturn: c.SE_SATURN, Uranus: c.SE_URANUS, Neptune: c.SE_NEPTUNE,
};

// ─── Family members (port of engine.py FAMILY_MEMBERS) ──────────
// data_quality: confirmed | time_approximate | time_unknown | date_uncertain | date_unconfirmed
const FAMILY_MEMBERS = {
  Kamel:        { birth: { year: 1996, month: 3,  day: 6,  hour: 14,   minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Son (Subject)",            data_quality: "confirmed" },
  Kheireddine:  { birth: { year: 1992, month: 10, day: 4,  hour: 18,   minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Son (Brother)",             data_quality: "time_approximate" },
  Ikram:        { birth: { year: 1998, month: 9,  day: 8,  hour: 8,    minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Daughter (Sister)",         data_quality: "time_approximate" },
  Ghofran:      { birth: { year: 2024, month: 9,  day: 27, hour: 5,    minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Daughter (Father + Oumkeltoum)", data_quality: "time_approximate" },
  Zohra:        { birth: { year: 1972, month: 12, day: 1,  hour: 12,   minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Mother",                    data_quality: "time_unknown" },
  Father:       { birth: { year: 1961, month: 3,  day: 31, hour: 12,   minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Father",                    data_quality: "date_unconfirmed" },
  Oumkeltoum:   { birth: { year: 1994, month: 8,  day: 4,  hour: 12,   minute: 0 },  location: { latitude: 33.68, longitude: 1.02 }, role: "Step-mother",               data_quality: "time_unknown" },
  Sara:         { birth: { year: 2004, month: 5,  day: 24, hour: 6,    minute: 30 }, location: { latitude: 33.68, longitude: 1.02 }, role: "Oumkeltoum's sister",       data_quality: "date_uncertain" },
};

// ─── Setup sweph ────────────────────────────────────────────────
sweph.set_sid_mode(c.SE_SIDM_LAHIRI, 0, 0);
const FLAGS = c.SEFLG_SWIEPH | c.SEFLG_SPEED | c.SEFLG_SIDEREAL;

// ─── Pure helpers (port of engine.py) ───────────────────────────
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
      return { name: nak.name, lord: nak.lord, pada: Math.floor(segment / padaSize) + 1 };
    }
  }
  return { name: "Revati", lord: "Mercury", pada: 4 };
}

function getDignity(planet, sign, degree) {
  if (DIGNITIES.exalted[sign] && DIGNITIES.exalted[sign].planet === planet) return "exalted";
  if (DIGNITIES.debilitated[sign] && DIGNITIES.debilitated[sign].planet === planet) return "debilitated";
  if (DIGNITIES.own_sign[sign] === planet) return "own_sign";
  const moolatrikona = { Sun: "Leo", Moon: "Taurus", Mercury: "Virgo", Venus: "Libra", Mars: "Aries", Jupiter: "Sagittarius", Saturn: "Aquarius" };
  if (moolatrikona[planet] === sign) return "moolatrikona";
  const friends = {
    Sun: ["Aries", "Leo", "Sagittarius", "Pisces", "Scorpio"],
    Moon: ["Taurus", "Cancer", "Pisces", "Scorpio"],
    Mercury: ["Gemini", "Virgo", "Libra", "Aquarius"],
    Venus: ["Taurus", "Libra", "Pisces", "Cancer"],
    Mars: ["Aries", "Scorpio", "Capricorn", "Aquarius"],
    Jupiter: ["Sagittarius", "Pisces", "Cancer", "Leo"],
    Saturn: ["Capricorn", "Aquarius", "Libra", "Taurus"],
  };
  if (friends[planet] && friends[planet].includes(sign)) return "friendly";
  const enemies = {
    Sun: ["Libra", "Aquarius", "Capricorn"],
    Moon: ["Scorpio", "Virgo"],
    Mercury: ["Sagittarius", "Pisces"],
    Venus: ["Virgo", "Scorpio"],
    Mars: ["Cancer", "Libra"],
    Jupiter: ["Gemini", "Virgo", "Capricorn"],
    Saturn: ["Cancer", "Leo", "Aries"],
  };
  if (enemies[planet] && enemies[planet].includes(sign)) return "enemy";
  return "neutral";
}

function calculateD9(signName, degreeInSign) {
  const signIdx = SIGNS.indexOf(signName);
  const nav = 30.0 / 9;
  let navIdx = Math.floor(degreeInSign / nav);
  if (navIdx >= 9) navIdx = 8;
  const modality = signIdx % 3;
  const startIdx = modality === 0 ? signIdx : modality === 1 ? (signIdx + 8) % 12 : (signIdx + 4) % 12;
  return { sign: SIGNS[(startIdx + navIdx) % 12], degree: (degreeInSign % nav) * 9 };
}

function calculateD10(signName, degreeInSign) {
  const signIdx = SIGNS.indexOf(signName);
  let dashIdx = Math.floor(degreeInSign / 3.0);
  if (dashIdx >= 10) dashIdx = 9;
  const startIdx = signIdx % 2 === 0 ? signIdx : (signIdx + 8) % 12;
  return { sign: SIGNS[(startIdx + dashIdx) % 12], degree: (degreeInSign % 3.0) * 10 };
}

const round2 = (x) => Math.round(x * 100) / 100;
const round1 = (x) => Math.round(x * 10) / 10;

// ─── Aspects (port of engine.py calculate_aspects) ──────────────
function calculateAspects(positions) {
  const aspects = [];
  const planetList = Object.keys(positions);
  const aspectTypes = [
    { name: "conjunction", angle: 0, orb: 8, nature: "strong" },
    { name: "opposition", angle: 180, orb: 8, nature: "challenging" },
    { name: "trine", angle: 120, orb: 8, nature: "harmonious" },
    { name: "square", angle: 90, orb: 8, nature: "challenging" },
    { name: "sextile", angle: 60, orb: 6, nature: "harmonious" },
  ];
  const specialAspects = {
    Mars: [4, 8], Jupiter: [5, 9], Saturn: [3, 10], Rahu: [5, 9], Ketu: [5, 9],
  };

  for (let i = 0; i < planetList.length; i++) {
    const p1 = planetList[i];
    if (positions[p1].error) continue;
    for (let j = i + 1; j < planetList.length; j++) {
      const p2 = planetList[j];
      if (positions[p2].error) continue;

      let diff = Math.abs(positions[p1].sidereal - positions[p2].sidereal);
      if (diff > 180) diff = 360 - diff;

      for (const asp of aspectTypes) {
        if (Math.abs(diff - asp.angle) <= asp.orb) {
          aspects.push({
            planet1: p1, planet2: p2, type: asp.name,
            angle: round1(diff), exactness: round1(Math.abs(asp.angle - diff)),
            orb: asp.orb, nature: asp.nature,
          });
        }
      }

      for (const [planet, housesAwayList] of Object.entries(specialAspects)) {
        if (p1 !== planet && p2 !== planet) continue;
        for (const housesAway of housesAwayList) {
          const p1Pos = positions[p1].sidereal;
          const p2Pos = positions[p2].sidereal;
          const houseDist = (p1 === planet ? ((p2Pos - p1Pos) % 360 + 360) % 360 : ((p1Pos - p2Pos) % 360 + 360) % 360) / 30;
          if (Math.abs(houseDist - housesAway) < 0.5) {
            aspects.push({
              planet1: p1, planet2: p2, type: `vedic_${planet.toLowerCase()}_aspect`,
              houses_away: housesAway, angle: round1(diff),
              exactness: round1(Math.abs(housesAway * 30 - diff)), nature: "special",
            });
          }
        }
      }
    }
  }
  return aspects;
}

// ─── Yogas (port of engine.py detect_yogas) ─────────────────────
function detectYogas(positions) {
  const yogas = [];
  const keys = Object.keys(positions);

  for (let i = 0; i < keys.length; i++) {
    const p1 = keys[i];
    if (positions[p1].error) continue;
    for (let j = i + 1; j < keys.length; j++) {
      const p2 = keys[j];
      if (positions[p2].error) continue;

      let diff = Math.abs(positions[p1].sidereal - positions[p2].sidereal);
      if (diff > 180) diff = 360 - diff;
      if (diff < 8) {
        yogas.push({
          type: "conjunction", planets: [p1, p2], sign: positions[p1].sign,
          significance: `${p1} and ${p2} conjoined in ${positions[p1].sign}`,
        });
      }

      const p1Sign = positions[p1].sign;
      const p2Sign = positions[p2].sign;
      if (SIGN_LORDS[p1Sign] === p2 && SIGN_LORDS[p2Sign] === p1) {
        yogas.push({
          type: "exchange", planets: [p1, p2], signs: [p1Sign, p2Sign],
          significance: `${p1} in ${p1Sign} exchanges with ${p2} in ${p2Sign}`,
        });
      }
    }
  }

  for (const [planet, data] of Object.entries(positions)) {
    if (data.error) continue;
    if (data.dignity === "debilitated") {
      const signLord = SIGN_LORDS[data.sign];
      if (signLord && positions[signLord] && positions[signLord].dignity === "exalted") {
        yogas.push({
          type: "neecha_bhanga_raja_yoga", planet, dispositor: signLord,
          significance: `${planet} debilitation cancelled by ${signLord} exalted in ${positions[signLord].sign}`,
        });
      }
    }
  }
  return yogas;
}

// ─── ASC/MC astronomy (same math as regenerate-chart.js) ────────
const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function julianDayCalc(y, m, d, h) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + h / 24 + B - 1524.5;
}

function localSiderealTime(y, m, d, utH, longitude) {
  const jd0 = julianDayCalc(y, m, d, 0);
  const T0 = (jd0 - 2451545) / 36525;
  let gmst0 = 280.46061837 + 360.98564736629 * (jd0 - 2451545) + 0.000387933 * T0 * T0 - T0 * T0 * T0 / 38710000;
  gmst0 = ((gmst0 % 360) + 360) % 360;
  const gmst = (gmst0 + utH * 15.04106864) % 360;
  return ((gmst + longitude) % 360 + 360) % 360;
}

function obliquity(jdVal) {
  const T = (jdVal - 2451545) / 36525;
  return 23.4392911 - 0.0130042 * T - 0.00000164 * T * T + 0.000000503 * T * T * T;
}

function calcAscendant(lst, obl, latitude) {
  const y = Math.cos(lst * DEG);
  const x = -Math.sin(obl * DEG) * Math.tan(latitude * DEG) - Math.cos(obl * DEG) * Math.sin(lst * DEG);
  return ((Math.atan2(y, x) * RAD) % 360 + 360) % 360;
}

function calcMC(lst, obl) {
  return ((Math.atan2(Math.sin(lst * DEG), Math.cos(lst * DEG) * Math.cos(obl * DEG)) * RAD) % 360 + 360) % 360;
}

// ─── Full chart for one member (port of calculate_full_chart) ───
function calculateFullChart(name, data) {
  const { year, month, day, hour, minute } = data.birth;
  const { latitude, longitude } = data.location;

  const utHour = hour + minute / 60 - 1; // CET (Algeria UTC+1) -> UT
  const jd = sweph.julday(year, month, day, utHour, 1);
  const ayanamsa = sweph.get_ayanamsa_ut(jd);

  // Planets
  const positions = {};
  for (const [pName, seId] of Object.entries(SWEPH_BODIES)) {
    const r = sweph.calc_ut(jd, seId, FLAGS);
    if (r.flag === c.ERR || !r.data) {
      positions[pName] = { error: String(r.error || 'calc failed') };
      continue;
    }
    const sidLon = ((r.data[0] % 360) + 360) % 360;
    const tropLon = ((sidLon + ayanamsa) % 360 + 360) % 360;
    const s = getSign(sidLon);
    const nak = getNakshatra(sidLon);
    const speed = r.data[3] || 0;
    positions[pName] = {
      tropical: round2(tropLon),
      sidereal: round2(sidLon),
      sign: s.sign,
      degree: round2(s.degree),
      minute: Math.floor((s.degree % 1) * 60),
      nakshatra: nak.name,
      nakshatra_lord: nak.lord,
      pada: nak.pada,
      dignity: getDignity(pName, s.sign, s.degree),
      speed: Math.round(speed * 10000) / 10000,
      retrograde: speed < 0,
      d9: (() => { const d = calculateD9(s.sign, s.degree); return { sign: d.sign, degree: round2(d.degree) }; })(),
      d10: (() => { const d = calculateD10(s.sign, s.degree); return { sign: d.sign, degree: round2(d.degree) }; })(),
    };
  }

  // Rahu (Mean Node) + Ketu
  const rahuR = sweph.calc_ut(jd, c.SE_MEAN_NODE, FLAGS);
  const rahuLon = ((rahuR.data[0] % 360) + 360) % 360;
  const ketuLon = (rahuLon + 180) % 360;
  for (const [pName, lon, trop] of [["Rahu", rahuLon, ((rahuLon + ayanamsa) % 360 + 360) % 360], ["Ketu", ketuLon, ((ketuLon + ayanamsa) % 360 + 360) % 360]]) {
    const s = getSign(lon);
    const nak = getNakshatra(lon);
    positions[pName] = {
      tropical: round2(trop),
      sidereal: round2(lon),
      sign: s.sign,
      degree: round2(s.degree),
      minute: Math.floor((s.degree % 1) * 60),
      nakshatra: nak.name,
      nakshatra_lord: nak.lord,
      pada: nak.pada,
      dignity: "neutral",
      retrograde: true,
      d9: (() => { const d = calculateD9(s.sign, s.degree); return { sign: d.sign, degree: round2(d.degree) }; })(),
      d10: (() => { const d = calculateD10(s.sign, s.degree); return { sign: d.sign, degree: round2(d.degree) }; })(),
    };
  }

  // Aspects + yogas
  const aspects = calculateAspects(positions);
  const yogas = detectYogas(positions);

  // Whole Sign houses from sidereal ASC
  const lst = localSiderealTime(year, month, day, utHour, longitude);
  const obl = obliquity(jd);
  const tropicalAsc = calcAscendant(lst, obl, latitude);
  const tropicalMc = calcMC(lst, obl);
  const siderealAsc = ((tropicalAsc - ayanamsa) % 360 + 360) % 360;
  const siderealMc = ((tropicalMc - ayanamsa) % 360 + 360) % 360;

  const ascInfo = getSign(siderealAsc);
  const mcInfo = getSign(siderealMc);
  const ascNak = getNakshatra(siderealAsc);
  const ascSignStart = SIGNS.indexOf(ascInfo.sign) * 30;

  const houses = {};
  for (let i = 0; i < 12; i++) {
    const cusp = (ascSignStart + i * 30) % 360;
    const cs = getSign(cusp);
    houses[`house_${i + 1}`] = { cusp_degree: round2(cusp), sign: cs.sign, degree: round2(cs.degree) };
  }
  houses.ascendant = { lagna: ascInfo.sign, sign: ascInfo.sign, degree: round2(ascInfo.degree), cusp_degree: round2(siderealAsc), house: 1 };
  houses.mc = { sign: mcInfo.sign, cusp_degree: round2(siderealMc), degree: round2(mcInfo.degree) };
  houses.system = "Whole Sign";
  houses.lagna = ascInfo.sign;
  houses.ayanamsa = round2(ayanamsa);

  const icCusp = (siderealMc + 180) % 360;
  const dscCusp = (siderealAsc + 180) % 360;
  const icInfo = getSign(icCusp);
  const dscInfo = getSign(dscCusp);

  return {
    name,
    birth: {
      year, month, day, hour, minute,
      location: { latitude, longitude },
    },
    planets: positions,
    aspects,
    yogas,
    houses,
    ascendant: { sign: ascInfo.sign, degree: round2(ascInfo.degree), cusp_degree: round2(siderealAsc), nakshatra: ascNak.name, pada: ascNak.pada },
    mc: { sign: mcInfo.sign, cusp_degree: round2(siderealMc), degree: round2(mcInfo.degree) },
    ic: { sign: icInfo.sign, cusp_degree: round2(icCusp), degree: round2(icInfo.degree) },
    dsc: { sign: dscInfo.sign, cusp_degree: round2(dscCusp), degree: round2(dscInfo.degree) },
    role: data.role,
    data_quality: data.data_quality,
  };
}

// ─── Generate all charts ────────────────────────────────────────
const familyPath = path.join(__dirname, '..', 'frontend', 'data', 'family.json');
const oldFamily = JSON.parse(fs.readFileSync(familyPath, 'utf8'));

console.log('Regenerating family.json (sweph Moshier + Lahiri, Whole Sign)\n');

const family = {};
const deltas = [];

for (const [name, data] of Object.entries(FAMILY_MEMBERS)) {
  const chart = calculateFullChart(name, data);
  family[name] = chart;

  // Track positional deltas vs previous data (mainly the CET->UT fix)
  const old = oldFamily[name];
  if (old && old.planets) {
    for (const p of ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) {
      if (old.planets[p] && chart.planets[p]) {
        let d = chart.planets[p].sidereal - old.planets[p].sidereal;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        if (Math.abs(d) > 0.1) deltas.push(`${name}.${p}: ${d > 0 ? '+' : ''}${d.toFixed(2)}°`);
      }
    }
  }

  const asc = chart.ascendant;
  console.log(`${name.padEnd(13)} ASC ${asc.sign.padEnd(12)} ${asc.degree.toFixed(2)}° (${asc.nakshatra} P${asc.pada})  Moon ${chart.planets.Moon.sign} ${chart.planets.Moon.degree.toFixed(2)}°  [${chart.data_quality}]`);
}

// ─── Validation ─────────────────────────────────────────────────
console.log('\n=== Validation ===');
let failures = 0;
function check(label, ok, detail) {
  if (!ok) failures++;
  console.log(`  ${ok ? 'OK  ' : 'FAIL'} ${label}${detail ? ' — ' + detail : ''}`);
}

// 1. Kamel must match chart.json (same ephemeris, same birth time)
const chartPath = path.join(__dirname, '..', 'frontend', 'data', 'chart.json');
if (fs.existsSync(chartPath)) {
  const chart = JSON.parse(fs.readFileSync(chartPath, 'utf8'));
  let maxDiff = 0;
  let worst = '';
  for (const [p, cp] of Object.entries(chart.planets || {})) {
    const fp = family.Kamel.planets[p];
    if (!fp || typeof cp.sidereal !== 'number') continue;
    let d = Math.abs(fp.sidereal - cp.sidereal);
    if (d > 180) d = 360 - d;
    if (d > maxDiff) { maxDiff = d; worst = p; }
  }
  check('Kamel planets == chart.json', maxDiff < 0.02, maxDiff ? `max delta ${maxDiff.toFixed(3)}° (${worst})` : 'exact');

  const ascDiff = Math.abs(family.Kamel.ascendant.cusp_degree - (chart.ascendant.cusp_degree || 0));
  check('Kamel ASC == chart.json ASC', ascDiff < 0.02, `${family.Kamel.ascendant.sign} ${family.Kamel.ascendant.degree}° vs ${chart.ascendant.sign} ${chart.ascendant.degree}°`);
}

// 2. Structural checks for all members
for (const [name, m] of Object.entries(family)) {
  const planetCount = Object.keys(m.planets).length;
  check(`${name}: 11 planets`, planetCount === 11, `got ${planetCount}`);
  check(`${name}: 12 whole-sign houses`, Object.keys(m.houses).filter(k => k.startsWith('house_')).length === 12);
  let d = Math.abs(m.planets.Rahu.sidereal - m.planets.Ketu.sidereal);
  d = Math.min(d, 360 - d);
  check(`${name}: Rahu/Ketu opposition`, Math.abs(d - 180) < 0.02, `separation ${d.toFixed(2)}°`);
  check(`${name}: role preserved`, !!m.role, m.role);
}

// 3. Whole Sign house rule: house N sign must advance by sign index
for (const [name, m] of Object.entries(family)) {
  const start = SIGNS.indexOf(m.houses.house_1.sign);
  let ok = true;
  for (let i = 0; i < 12; i++) {
    if (m.houses[`house_${i + 1}`].sign !== SIGNS[(start + i) % 12]) ok = false;
  }
  check(`${name}: Whole Sign houses consistent`, ok);
}

if (deltas.length) {
  console.log(`\nPositional changes vs old family.json (>0.1°, ${deltas.length} total):`);
  deltas.slice(0, 12).forEach(dd => console.log(`  ${dd}`));
  if (deltas.length > 12) console.log(`  ... and ${deltas.length - 12} more`);
}

if (failures > 0) {
  console.error(`\n${failures} validation check(s) FAILED — family.json NOT written`);
  process.exit(1);
}

fs.writeFileSync(familyPath, JSON.stringify(family, null, 2), 'utf8');
console.log(`\nfamily.json updated: ${familyPath}`);
