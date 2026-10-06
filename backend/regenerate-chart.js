/**
 * Regenerate chart.json using Swiss Ephemeris (Moshier) + Lahiri ayanamsa.
 * Upgraded from DE421.bsp — Moshier is ~0.05° accurate vs ~1.1° with DE421.
 * Run: node backend/regenerate-chart.js
 */

const fs = require('fs');
const path = require('path');
const sweph = require('sweph');

const c = sweph.constants;

// ─── Constants ───────────────────────────────────────────────────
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

// ─── Setup sweph ─────────────────────────────────────────────────
sweph.set_sid_mode(c.SE_SIDM_LAHIRI, 0, 0);
const FLAGS = c.SEFLG_SWIEPH | c.SEFLG_SPEED | c.SEFLG_SIDEREAL;

// ─── Helper functions ────────────────────────────────────────────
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

function calculateD9(signName, degInSign) {
  const signIdx = SIGNS.indexOf(signName);
  const nav = 30.0 / 9;
  const navIdx = Math.floor(degInSign / nav);
  const clampedIdx = Math.min(navIdx, 8);
  const modality = signIdx % 3;
  let startIdx;
  if (modality === 0) startIdx = signIdx;           // Movable
  else if (modality === 1) startIdx = (signIdx + 8) % 12; // Fixed
  else startIdx = (signIdx + 4) % 12;              // Dual
  const d9SignIdx = (startIdx + clampedIdx) % 12;
  const d9Degree = (degInSign % nav) * 9;
  return { sign: SIGNS[d9SignIdx], degree: d9Degree };
}

function calculateCharaKaraka(lon) {
  const allPlanets = [];
  for (const [name, data] of Object.entries(planetData)) {
    if (name === 'Rahu' || name === 'Ketu') continue;
    allPlanets.push({ name, lon: data.lon });
  }
  allPlanets.sort((a, b) => {
    const diffA = ((a.lon - 0) % 360 + 360) % 360;
    const diffB = ((b.lon - 0) % 360 + 360) % 360;
    return diffB - diffA;
  });
  const karakaMap = {};
  const roles = ['AK', 'AmK', 'BK', 'MK', 'PiK', 'PuK', 'GK', 'DK'];
  for (let i = 0; i < Math.min(roles.length, allPlanets.length); i++) {
    karakaMap[allPlanets[i].name] = roles[i];
  }
  return karakaMap;
}

// ─── Load chart.json (preserve existing structure) ───────────────
const chartPath = path.join(__dirname, '..', 'frontend', 'data', 'chart.json');
const chart = JSON.parse(fs.readFileSync(chartPath, 'utf8'));
const { year, month, day, hour, minute } = chart.birth;
const lat = chart.birth.location.latitude;
const lon = chart.birth.location.longitude;

// ─── Julian Day ──────────────────────────────────────────────────
const utHour = hour + minute / 60 - 1; // CET → UT (Algeria = UTC+1)
const jd = sweph.julday(year, month, day, utHour, 1);
const ayanamsa = sweph.get_ayanamsa_ut(jd);

console.log(`Swiss Ephemeris (Moshier) + Lahiri Ayanamsa`);
console.log(`Ayanamsa: ${ayanamsa.toFixed(4)}°`);
console.log(`JD: ${jd}`);

// ─── Calculate ASC/MC (astronomical math) ────────────────────────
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

const lst = localSiderealTime(year, month, day, utHour, lon);
const obl = obliquity(jd);
const tropicalAsc = calcAscendant(lst, obl, lat);
const tropicalMc = calcMC(lst, obl);
const siderealAsc = ((tropicalAsc - ayanamsa) % 360 + 360) % 360;
const siderealMc = ((tropicalMc - ayanamsa) % 360 + 360) % 360;

const ascInfo = getSign(siderealAsc);
const mcInfo = getSign(siderealMc);
const icInfo = getSign((siderealMc + 180) % 360);
const dscInfo = getSign((siderealAsc + 180) % 360);
const ascNak = getNakshatra(siderealAsc);

console.log(`\nASC: ${ascInfo.sign} ${ascInfo.degree.toFixed(2)}° (${ascNak.name} P${ascNak.pada})`);
console.log(`MC:  ${mcInfo.sign} ${mcInfo.degree.toFixed(2)}°`);

// ─── Calculate all planets with sweph ────────────────────────────
const SWEPH_BODIES = {
  Sun: c.SE_SUN, Moon: c.SE_MOON, Mercury: c.SE_MERCURY,
  Venus: c.SE_VENUS, Mars: c.SE_MARS, Jupiter: c.SE_JUPITER,
  Saturn: c.SE_SATURN, Uranus: c.SE_URANUS, Neptune: c.SE_NEPTUNE,
};

const planetData = {};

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

  planetData[name] = {
    sidereal: Math.round(siderealLon * 100) / 100,
    tropical: Math.round(tropicalLon * 100) / 100,
    sign: s.sign,
    degree: Math.round(s.degree * 100) / 100,
    minute: Math.floor((s.degree % 1) * 60),
    nakshatra: nak.name,
    nakshatra_lord: nak.lord,
    pada: nak.pada,
    speed,
    retrograde: speed < 0,
  };
  console.log(`  ${name.padEnd(10)} ${s.sign.padEnd(12)} ${s.degree.toFixed(2)}° ${nak.name} P${nak.pada}`);
}

// Rahu (Mean Node) + Ketu
const rahuR = sweph.calc_ut(jd, c.SE_MEAN_NODE, FLAGS);
const rahuLon = ((rahuR.data[0] % 360) + 360) % 360;
const ketuLon = (rahuLon + 180) % 360;
const rahuTropical = ((rahuLon + ayanamsa) % 360 + 360) % 360;
const ketuTropical = ((ketuLon + ayanamsa) % 360 + 360) % 360;
const rahuSign = getSign(rahuLon);
const ketuSign = getSign(ketuLon);
const rahuNak = getNakshatra(rahuLon);
const ketuNak = getNakshatra(ketuLon);

planetData.Rahu = {
  sidereal: Math.round(rahuLon * 100) / 100,
  tropical: Math.round(rahuTropical * 100) / 100,
  sign: rahuSign.sign,
  degree: Math.round(rahuSign.degree * 100) / 100,
  minute: Math.floor((rahuSign.degree % 1) * 60),
  nakshatra: rahuNak.name,
  nakshatra_lord: rahuNak.lord,
  pada: rahuNak.pada,
  retrograde: true,
};
planetData.Ketu = {
  sidereal: Math.round(ketuLon * 100) / 100,
  tropical: Math.round(ketuTropical * 100) / 100,
  sign: ketuSign.sign,
  degree: Math.round(ketuSign.degree * 100) / 100,
  minute: Math.floor((ketuSign.degree % 1) * 60),
  nakshatra: ketuNak.name,
  nakshatra_lord: ketuNak.lord,
  pada: ketuNak.pada,
  retrograde: true,
};

console.log(`  ${'Rahu'.padEnd(10)} ${rahuSign.sign.padEnd(12)} ${rahuSign.degree.toFixed(2)}° ${rahuNak.name} P${rahuNak.pada}`);
console.log(`  ${'Ketu'.padEnd(10)} ${ketuSign.sign.padEnd(12)} ${ketuSign.degree.toFixed(2)}° ${ketuNak.name} P${ketuNak.pada}`);

// ─── Calculate D9 Navamsha ───────────────────────────────────────
console.log(`\nD9 Navamsha:`);
for (const [name, data] of Object.entries(planetData)) {
  const d9 = calculateD9(data.sign, data.degree);
  data.d9 = {
    sign: d9.sign,
    degree: Math.round(d9.degree * 100) / 100,
    cusp_degree: Math.round(((SIGNS.indexOf(d9.sign) * 30 + d9.degree)) * 100) / 100,
  };
  console.log(`  ${name.padEnd(10)} D9: ${d9.sign.padEnd(12)} ${d9.degree.toFixed(2)}°`);
}

// ─── Chara Karakas ───────────────────────────────────────────────
const charaKaraka = calculateCharaKaraka();
console.log(`\nChara Karakas:`);
for (const [planet, role] of Object.entries(charaKaraka)) {
  console.log(`  ${planet.padEnd(10)} ${role}`);
}

// ─── Update chart.json ───────────────────────────────────────────
chart.planets = planetData;

chart.ascendant = {
  sign: ascInfo.sign,
  degree: Math.round(ascInfo.degree * 100) / 100,
  cusp_degree: Math.round(siderealAsc * 100) / 100,
  nakshatra: ascNak.name,
  pada: ascNak.pada,
};

chart.mc = {
  sign: mcInfo.sign,
  degree: Math.round(mcInfo.degree * 100) / 100,
  cusp_degree: Math.round(siderealMc * 100) / 100,
};

chart.ic = {
  sign: icInfo.sign,
  degree: Math.round(icInfo.degree * 100) / 100,
  cusp_degree: Math.round(((siderealMc + 180) % 360) * 100) / 100,
};

chart.dsc = {
  sign: dscInfo.sign,
  degree: Math.round(dscInfo.degree * 100) / 100,
  cusp_degree: Math.round(((siderealAsc + 180) % 360) * 100) / 100,
};

chart.houses.ascendant = {
  lagna: ascInfo.sign,
  sign: ascInfo.sign,
  degree: Math.round(ascInfo.degree * 100) / 100,
  cusp_degree: Math.round(siderealAsc * 100) / 100,
  house: 1,
  nakshatra: ascNak.name,
  pada: ascNak.pada,
};
chart.houses.mc = { sign: mcInfo.sign, cusp_degree: Math.round(siderealMc * 100) / 100, degree: Math.round(mcInfo.degree * 100) / 100 };
chart.houses.ic = { sign: icInfo.sign, cusp_degree: Math.round(((siderealMc + 180) % 360) * 100) / 100, degree: Math.round(icInfo.degree * 100) / 100 };
chart.houses.dsc = { sign: dscInfo.sign, cusp_degree: Math.round(((siderealAsc + 180) % 360) * 100) / 100, degree: Math.round(dscInfo.degree * 100) / 100 };

chart.ayanamsa = {
  method: "Lahiri (Chitrapaksha)",
  value: Math.round(ayanamsa * 10000) / 10000,
  source: "sweph Moshier ( upgraded from DE421)",
};

chart.chara_karaka = charaKaraka;

// ─── Write ──────────────────────────────────────────────────────
fs.writeFileSync(chartPath, JSON.stringify(chart, null, 2), 'utf8');
console.log(`\nchart.json updated: ${chartPath}`);

// ─── Cross-validation vs AstroSeek ──────────────────────────────
console.log("\n=== vs AstroSeek (Lahiri) ===");
const checks = [
  ["Sun", "Aquarius", 22.49], ["Moon", "Virgo", 5.83],
  ["Mercury", "Aquarius", 4.65], ["Venus", "Aries", 6.76],
  ["Mars", "Aquarius", 21.98], ["Jupiter", "Sagittarius", 18.80],
  ["Saturn", "Pisces", 2.22], ["Uranus", "Capricorn", 9.17],
  ["Neptune", "Capricorn", 3.14], ["Rahu", "Virgo", 25.17],
  ["Ketu", "Pisces", 25.17],
];
for (const [name, expSign, expDeg] of checks) {
  const p = chart.planets[name];
  const sign = p.sign === expSign ? "OK" : `ERR(${p.sign})`;
  const diff = Math.abs(p.degree - expDeg);
  const deg = diff < 0.3 ? "OK" : diff < 1.0 ? `~${diff.toFixed(2)}°` : `OFF ${diff.toFixed(2)}°`;
  console.log(`  ${name.padEnd(10)} ${sign.padEnd(12)} ${deg}`);
}
console.log(`  ASC        ${chart.ascendant.sign} ${chart.ascendant.degree}° (${chart.ascendant.nakshatra} P${chart.ascendant.pada})`);
console.log(`  MC         ${chart.mc.sign} ${chart.mc.degree}°`);
