/* MAHI Spiritual System - Lunar Calendar */

// Ruqya data cache
let ruqyaData = null;

// Load ruqya.json (surah-nakshatra-verse mappings)
async function loadRuqyaData() {
    if (ruqyaData) return ruqyaData;
    try {
        const resp = await fetch('data/ruqya.json');
        ruqyaData = await resp.json();
        return ruqyaData;
    } catch (e) {
        console.warn('Could not load ruqya.json:', e);
        return null;
    }
}

// Get surah name from number using ruqya data
function getSurahInfo(surahNum) {
    if (!ruqyaData) return { name: `Surah ${surahNum}`, arabic: '', meaning: '', nakshatra: '', ruqya_use: '' };
    const found = ruqyaData.surah_nakshatra_map.find(s => s.surah === surahNum);
    return found || { name: `Surah ${surahNum}`, arabic: '', meaning: '', nakshatra: '', ruqya_use: '' };
}

// Get personal chart verse for current placement
function getPersonalChartVerse() {
    if (!ruqyaData) return null;
    const now = new Date();
    const dayOfWeek = now.getDay();
    // Map weekday to chart connection
    const chartMap = {
        0: ruqyaData.chart_connections.sun_aquarius,
        1: ruqyaData.chart_connections.moon_virgo,
        2: null,
        3: ruqyaData.chart_connections.ascendant_gemini,
        4: ruqyaData.chart_connections.jupiter_sagittarius,
        5: ruqyaData.chart_connections.ascendant_gemini,
        6: null
    };
    return chartMap[dayOfWeek] || null;
}

// 28 Arabic Manazil (Lunar Mansions) — Quranic Correspondences
// SOURCE: Traditional Arabic Manazil al-Qamar system, cross-referenced with
// the Surah-Nakshatra-Ruqya map from Islamic spiritual literature.
// Each mansion is ~12.86° of the ecliptic (360°/28).
// The surah assignments link each mansion to a Quran surah whose theme,
// ruling planet, or spiritual quality resonates with the mansion's energy.
// This is distinct from the Imran Hosein 30-day recitation plan (below).
const lunarMansions = [
    { num: 1, name: "Al-Sharatain", arabic: "الشراطين", meaning: "The Two Horns", sign: "Aries", degree: 0, surah: 1, surahName: "Al-Fatihah", surahArabic: "الفاتحة", divineName: "Al-Awwal", reason: "Opening — Mars rules Aries; Al-Fatihah is the master opener for all healing" },
    { num: 2, name: "Al-Butain", arabic: "البطين", meaning: "The Belly", sign: "Aries", degree: 12.86, surah: 57, surahName: "Al-Hadid", surahArabic: "الحديد", divineName: "Al-Batin", reason: "Iron — Venus in Aries; spiritual armor and protection" },
    { num: 3, name: "Al-Thurayya", arabic: "الثريا", meaning: "The Pleiades", sign: "Taurus", degree: 25.71, surah: 55, surahName: "Ar-Rahman", surahArabic: "الرحمن", divineName: "Ar-Rahman", reason: "The Compassionate — Moon rules Taurus; mercy and teaching gift" },
    { num: 4, name: "Al-Dabaran", arabic: "الدبران", meaning: "The Follower", sign: "Taurus", degree: 38.57, surah: 59, surahName: "Al-Hashr", surahArabic: "الحشر", divineName: "Al-Jabbar", reason: "The Gathering — Sun in Taurus; expulsion of jinn, divine gathering" },
    { num: 5, name: "Al-Haqqah", arabic: "الهقعة", meaning: "The White Spot", sign: "Gemini", degree: 51.43, surah: 55, surahName: "Ar-Rahman", surahArabic: "الرحمن", divineName: "Al-Khaliq", reason: "The Compassionate — Mercury rules Gemini; overflow of blessings" },
    { num: 6, name: "Al-Hanan", arabic: "الحنان", meaning: "The Dove", sign: "Gemini", degree: 64.29, surah: 78, surahName: "An-Naba", surahArabic: "النبأ", divineName: "Al-Muhsi", reason: "The News — Venus in Gemini; spiritual awakening and awareness" },
    { num: 7, name: "Al-Dhira", arabic: "الذراع", meaning: "The Arm", sign: "Cancer", degree: 77.14, surah: 87, surahName: "Al-A'la", surahArabic: "الأعلى", divineName: "Al-Jalal", reason: "The Most High — Jupiter in Cancer; elevation and divine connection" },
    { num: 8, name: "Al-Nathrah", arabic: "النثرة", meaning: "The Nose", sign: "Cancer", degree: 90, surah: 31, surahName: "Luqman", surahArabic: "لقمان", divineName: "Al-Hakim", reason: "Luqman — Jupiter in Cancer; wisdom, guidance, protection from misguidance" },
    { num: 9, name: "Al-Tarf", arabic: "الطرف", meaning: "The Glance", sign: "Leo", degree: 102.86, surah: 113, surahName: "Al-Falaq", surahArabic: "الفلق", divineName: "Ar-Razzaq", reason: "The Daybreak — Sun rules Leo; protection from envy and dark magic" },
    { num: 10, name: "Al-Ghafr", arabic: "الغفر", meaning: "The Covering", sign: "Leo", degree: 115.71, surah: 85, surahName: "Al-Buruj", surahArabic: "البروج", divineName: "Ash-Shahid", reason: "The Mansions — Saturn in Leo; celestial protection from persecution" },
    { num: 11, name: "Al-Zubrah", arabic: "الميزان", meaning: "The Scales", sign: "Libra", degree: 128.57, surah: 40, surahName: "Ghafir", surahArabic: "غافر", divineName: "Al-Qawi", reason: "The Forgiver — Venus rules Libra; forgiveness and spiritual purification" },
    { num: 12, name: "Al-Sarfah", arabic: "السُّرف", meaning: "The Removal", sign: "Virgo", degree: 141.43, surah: 12, surahName: "Yusuf", surahArabic: "يوسف", divineName: "Al-Latif", reason: "Joseph — Mars in Virgo; patience through trials, beauty from difficulty" },
    { num: 13, name: "Al-Awwa", arabic: "العوى", meaning: "The Howler", sign: "Virgo", degree: 154.29, surah: 36, surahName: "Ya-Sin", surahArabic: "يس", divineName: "Al-Wadud", reason: "Ya-Sin — Venus in Virgo; heart of the Quran, spiritual connection" },
    { num: 14, name: "Al-Simak", arabic: "السماك", meaning: "The High", sign: "Libra", degree: 167.14, surah: 13, surahName: "Ar-Ra'd", surahArabic: "الرعد", divineName: "Al-Wali", reason: "The Thunder — Saturn in Libra; establishing authority and divine proof" },
    { num: 15, name: "Al-Ghafr", arabic: "الغفر", meaning: "The Forgiver", sign: "Libra", degree: 180, surah: 110, surahName: "An-Nasr", surahArabic: "النصر", divineName: "Al-Ghaffar", reason: "The Victory — Jupiter in Libra; divine victory and assistance" },
    { num: 16, name: "Al-Zubana", arabic: "الزبانى", meaning: "The Horns", sign: "Scorpio", degree: 192.86, surah: 31, surahName: "Luqman", surahArabic: "لقمان", divineName: "Al-Hakim", reason: "Luqman — Mars rules Scorpio; wisdom and protection from dark forces" },
    { num: 17, name: "Al-Iklil", arabic: "الإكليل", meaning: "The Crown", sign: "Scorpio", degree: 205.71, surah: 55, surahName: "Ar-Rahman", surahArabic: "الرحمن", divineName: "Al-Jalal", reason: "The Compassionate — Mercury in Scorpio; crown of mercy, spiritual elevation" },
    { num: 18, name: "Al-Qalb", arabic: "القلب", meaning: "The Heart", sign: "Scorpio", degree: 218.57, surah: 13, surahName: "Ar-Ra'd", surahArabic: "الرعد", divineName: "As-Salam", reason: "The Thunder — Mars in Scorpio; heart protection, connect to Moon Virgo" },
    { num: 19, name: "Al-Shaulah", arabic: "الshawلا", meaning: "The Raised Tail", sign: "Sagittarius", degree: 231.43, surah: 23, surahName: "Al-Mu'minun", surahArabic: "المؤمنون", divineName: "Al-Mumin", reason: "The Believers — Mars in Sagittarius; spiritual success and protection of faith" },
    { num: 20, name: "Al-Na'aem", arabic: "النعيم", meaning: "The Ostriches", sign: "Sagittarius", degree: 244.29, surah: 108, surahName: "Al-Kawthar", surahArabic: "الكوثر", divineName: "Al-Hadi", reason: "The Abundance — Jupiter rules Sagittarius; overflow of divine blessings" },
    { num: 21, name: "Al-Baldah", arabic: "البلدة", meaning: "The City", sign: "Capricorn", degree: 257.14, surah: 55, surahName: "Ar-Rahman", surahArabic: "الرحمن", divineName: "Al-Baqi", reason: "The Compassionate — Mercury in Capricorn; foundation of mercy in daily life" },
    { num: 22, name: "Sa'd al-Dhabih", arabic: "سعد الذابح", meaning: "The Slaughterer", sign: "Capricorn", degree: 270, surah: 73, surahName: "Al-Muzzammil", surahArabic: "المزمل", divineName: "At-Tawwab", reason: "The Wrapped One — Saturn rules Capricorn; night prayer and deep devotion" },
    { num: 23, name: "Sa'd Bula", arabic: "سعد بلع", meaning: "The Swallower", sign: "Aquarius", degree: 282.86, surah: 93, surahName: "Ad-Duha", surahArabic: "الضحى", divineName: "Al-Qarib", reason: "The Morning Hours — Jupiter in Aquarius; hope, relief, night protection" },
    { num: 24, name: "Sa'd al-Su'ud", arabic: "سعد السعود", meaning: "The Fortunate", sign: "Aquarius", degree: 295.71, surah: 103, surahName: "Al-Asr", surahArabic: "العصر", divineName: "Al-Fattah", reason: "The Declining Day — Jupiter in Aquarius; time management and spiritual urgency" },
    { num: 25, name: "Sa'd al-Akhbiyah", arabic: "سعد الأخبية", meaning: "The Tents", sign: "Pisces", degree: 308.57, surah: 30, surahName: "Ar-Rum", surahArabic: "الروم", divineName: "Al-Muhyi", reason: "The Romans — Saturn in Pisces; promise of divine victory after hardship" },
    { num: 26, name: "Al-Fargh al-Mukdim", arabic: "الفرج المقدم", meaning: "The Fore Spout", sign: "Pisces", degree: 321.43, surah: 75, surahName: "Al-Qiyamah", surahArabic: "القيامة", divineName: "Al-Ba'ith", reason: "The Resurrection — Mercury in Pisces; spiritual rebirth and awakening" },
    { num: 27, name: "Al-Fargh al-Thani", arabic: "الفرج الثاني", meaning: "The Rear Spout", sign: "Pisces", degree: 334.29, surah: 94, surahName: "Ash-Sharh", surahArabic: "الشرح", divineName: "As-Sabur", reason: "The Relief — Moon in Pisces; divine relief from hardship and anxiety" },
    { num: 28, name: "Batn al-Hut", arabic: "بطن الحوت", meaning: "The Belly of the Fish", sign: "Pisces", degree: 347.14, surah: 21, surahName: "Al-Anbiya", surahArabic: "الأنبياء", divineName: "Al-Hafiz", reason: "The Prophets — Mercury in Pisces; Yunus dhikr (21:87) — MAHI'S PERSONAL VERSE" }
];

// 30-day Quran recitation plan (Imran Hosein method - NEVER chop a Surah)
// Each day = one complete Surah or logical grouping
const quranRecitationPlan = [
    // Week 1: Days 1-7 (Six Days of Creation + Sabbath)
    { day: 1, surah: "Al-Fatihah (1) + Al-Baqarah (2)", verses: 293, theme: "Opening + Foundation, law, covenant" },
    { day: 2, surah: "Al-Imran (3)", verses: 200, theme: "Family, dialogue, unity" },
    { day: 3, surah: "An-Nisa (4)", verses: 176, theme: "Women, justice, social order" },
    { day: 4, surah: "Al-Ma'idah (5)", verses: 120, theme: "Food, fulfillment, completion" },
    { day: 5, surah: "Al-An'am (6)", verses: 165, theme: "Cattle, unity, divine signs" },
    { day: 6, surah: "Al-A'raf (7)", verses: 206, theme: "Heights, Noah, Moses, Jesus" },
    { day: 7, surah: "Al-Anfal (8) + At-Tawbah (9)", verses: 204, theme: "Battle, repentance (no Bismillah link)" },
    // Week 2: Days 8-14
    { day: 8, surah: "Yunus (10) + Hud (11)", verses: 232, theme: "Prophets, patience, signs" },
    { day: 9, surah: "Yusuf (12) + Ar-Ra'd (13)", verses: 154, theme: "Joseph's story, thunder" },
    { day: 10, surah: "Ibrahim (14) + Al-Hijr (15)", verses: 151, theme: "Abraham, exile, protection" },
    { day: 11, surah: "An-Nahl (16)", verses: 128, theme: "Bees, gifts, balance (1/3 Quran complete)" },
    { day: 12, surah: "Al-Isra (17) + Al-Kahf (18)", verses: 221, theme: "Night journey, cave sleepers" },
    { day: 13, surah: "Maryam (19) + Taha (20)", verses: 233, theme: "Mary, Moses, revelation" },
    { day: 14, surah: "Al-Anbiya (21) + Al-Hajj (22)", verses: 190, theme: "Prophets, pilgrimage, accountability" },
    // Week 3: Days 15-21 (Full Moon to Last Third)
    { day: 15, surah: "Al-Mu'minun (23) + An-Nur (24)", verses: 182, theme: "Believers, Light (Full Moon night)" },
    { day: 16, surah: "Al-Furqan (25) + Ash-Shu'ara (26)", verses: 304, theme: "Criterion, poets, prophets' trials" },
    { day: 17, surah: "An-Naml (27) + Al-Qasas (28) + Al-Ankabut (29)", verses: 250, theme: "Ant, stories, spider (today)" },
    { day: 18, surah: "Ar-Rum (30) + Luqman (31) + As-Sajdah (32) + Al-Ahzab (33)", verses: 197, theme: "Romans, wisdom, prostration, confederates" },
    { day: 19, surah: "Saba' (34) + Fatir (35) + Ya-Sin (36) + As-Saffat (37)", verses: 364, theme: "Sheba, Originator, Y-Sin, Ranks" },
    { day: 20, surah: "Sad (38) + Az-Zumar (39) + Ghafir (40)", verses: 248, theme: "David, troops, Forgiver" },
    { day: 21, surah: "Fussilat (41) + Ash-Shura (42) + Az-Zukhruf (43) + Ad-Dukhan (44)", verses: 255, theme: "Detail, consultation, ornament, smoke" },
    // Week 4: Days 22-29 (Last Third - odd nights = Lailatul Qadr)
    { day: 22, surah: "Al-Jathiyah (45) + Al-Ahqaf (46) + Muhammad (47) + Al-Fath (48) + Al-Hujurat (49)", verses: 157, theme: "Crouching, wind, Muhammad, victory, rooms" },
    { day: 23, surah: "Qaf (50) + Adh-Dhariyat (51) + At-Tur (52) + An-Najm (53) + Al-Qamar (54)", verses: 271, theme: "Qaf, winds, mount, star, moon" },
    { day: 24, surah: "Ar-Rahman (55) + Al-Waqi'ah (56) + Al-Hadid (57) + Al-Mujadilah (58)", verses: 225, theme: "Mercy, event, iron, pleading" },
    { day: 25, surah: "Al-Hashr (59) + Al-Mumtahanah (60) + As-Saff (61) + Al-Jumu'ah (62) + Al-Munafiqun (63) + At-Taghabun (64) + Al-Halq (65) + At-Tahrim (66) + Al-Mulk (67) + Al-Qalam (68)", verses: 197, theme: "Gathering, testing, row, Friday, hypocrites, loss, divorce, prohibition, sovereignty, pen" },
    { day: 26, surah: "Al-Haqqah (69) + Al-Ma'arij (70) + Nuh (71) + Al-Jinn (72) + Al-Muzzammil (73) + Al-Muddaththir (74)", verses: 228, theme: "Reality, ascents, Noah, jinn, wrapped, cloaked" },
    { day: 27, surah: "Al-Qiyamah (75) + Al-Insan (76) + Al-Mursalat (77) + An-Naba (78) + An-Nazi'at (79)", verses: 207, theme: "Resurrection, human, sent, news, draggers" },
    { day: 28, surah: "Abasa (80) + At-Takwir (81) + Al-Infitar (82) + Al-Mutaffifin (83) + Al-Inshiqaq (84) + Al-Buruj (85) + At-Tariq (86) + Al-Ala (87) + Al-Ghashiyah (88)", verses: 235, theme: "Frowned, shatter, split, defrauders, cleave, mansions, nightcomer, Most High, overwhelming" },
    { day: 29, surah: "Al-Fajr (89) + Al-Balad (90) + Ash-Shams (91) + Al-Layl (92) + Ad-Duha (93) + Ash-Sharh (94) + At-Tin (95) + Al-Alaq (96) + Al-Qadr (97)", verses: 137, theme: "Dawn, city, sun, night, morning, relief, fig, clot, power (Lailatul Qadr)" },
    // Day 30: Final Surahs
    { day: 30, surah: "Al-Bayyinah (98) through An-Nas (114)", verses: 106, theme: "Clear proof to mankind - 17 final surahs" }
];

// MAHI's personal surah-planet correspondences (from chart)
const personalSurahMap = {
    sun: { surah: 91, name: "Ash-Shams", theme: "Divine light, sovereignty" },
    moon: { surah: 54, name: "Al-Qamar", theme: "Cycles, mercy, reflection" },
    mars: { surah: 111, name: "Al-Masad", theme: "Strength, protection, discipline" },
    mercury: { surah: 68, name: "Al-Qalam", theme: "Knowledge, writing, wisdom" },
    jupiter: { surah: 35, name: "Fatir", theme: "Abundance, guidance, mercy" },
    venus: { surah: 55, name: "Ar-Rahman", theme: "Beauty, compassion, union" },
    saturn: { surah: 50, name: "Qaf", theme: "Time, accountability, depth" }
};

// MAHI's core verses (always recited daily)
const coreVerses = [
    { surah: 21, verse: 87, arabic: "لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ", transliteration: "La ilaha illa Anta, Subhanaka, inni kuntu min ad-dhalimin", meaning: "There is no god but You, Glory be to You, I have been among the wrongdoers", purpose: "Yunus dhikr - Protection through surrender", count: 100 },
    { surah: 55, verse: "1-4", arabic: "الرَّحْمَٰنُ عَلَّمَ الْقُرْآنَ خَلَقَ الْإِنسَانَ عَلَّمَهُ الْبَيَانَ", transliteration: "Ar-Rahman. Allama al-Quran. Khalaqa al-insan. Allamahu al-bayan", meaning: "The Compassionate. Taught the Quran. Created humanity. Taught them eloquence", purpose: "Teaching gift activation", count: 1 },
    { surah: 68, verse: "1-4", arabic: "نُونٌ وَالْقَلَمِ وَمَا يَسْطُرُونَ", transliteration: "Nun. Wal-qalami wa ma yasturun", meaning: "Nun. By the pen and what they write", purpose: "Writing legacy creation", count: 1 }
];

// Initialize Lunar
async function initLunar() {
    await loadRuqyaData();
    updateLunarPhase();
    updateRecitationSchedule();
    updateLunarCalendar();
}

// Update lunar phase
function updateLunarPhase() {
    const lunarPhase = document.getElementById('lunarPhase');
    if (!lunarPhase) return;
    
    const now = new Date();
    const phase = getMoonPhase(now);
    
    // Get current moon position
    const moonPosition = getMoonPosition(now);
    
    // Get correct manzil from MoonEngine
    const manzil = window.MoonEngine ? MoonEngine.getManzil(moonPosition) : lunarMansions[0];
    
    // Get Islamic date
    const hijri = window.MoonEngine ? MoonEngine.getHijriDate(now) : { day: '?', month: '?', year: '?' };
    
    // Get lunar day
    const lunarDay = window.MoonEngine ? Math.floor(MoonEngine.getLunarDay(now)) : '?';
    
    // Is today Friday (Venus day)?
    const dayOfWeek = now.getDay();
    const dayNames = ['Sunday (Sun)', 'Monday (Moon)', 'Tuesday (Mars)', 'Wednesday (Mercury)', 'Thursday (Jupiter)', 'Friday (Venus)', 'Saturday (Saturn)'];
    
    // Get surah details from ruqya data
    const surahInfo = getSurahInfo(manzil.surah);
    
    // Get personal chart verse
    const chartVerse = getPersonalChartVerse();
    
    lunarPhase.innerHTML = `
        <div class="lunar-phase-icon">${phase.icon}</div>
        <div class="lunar-phase-name">${phase.name}</div>
        <div class="lunar-day-info">Lunar Day ${lunarDay} of 30</div>
        <div class="hijri-date-display">${hijri.day} ${hijri.month} ${hijri.year} AH</div>
        <div class="planetary-day">${dayNames[dayOfWeek]}</div>
        <div class="lunar-mansion ${manzil.num === 28 ? 'personal-mansion' : ''}">
            <strong>${manzil.name}</strong> (${manzil.arabic})
            <br><span class="mansion-meaning">${manzil.meaning} · ${manzil.sign}</span>
            <br><span class="mansion-divine">Divine Name: ${manzil.divineName}</span>
            <br><span class="mansion-surah">
                <span class="surah-number">${manzil.surah}</span>
                ${manzil.surahName || surahInfo.name || ''} ${manzil.surahArabic || surahInfo.arabic || ''}
            </span>
            <br><span class="mansion-reason">${manzil.reason || ''}</span>
        </div>
        <div class="lunar-info">
            <p>Position: ${moonPosition.toFixed(2)}° ecliptic</p>
            ${manzil.num === 28 ? '<p class="personal-note">YOUR MANZIL — Batn al-Hut — Double your practice!</p>' : ''}
        </div>
        ${chartVerse ? `
        <div class="chart-verse-card">
            <div class="chart-verse-label">TODAY'S CHART VERSE (${chartVerse.ruling_planet || chartVerse.nakshatra || ''})</div>
            <div class="chart-verse-surahs">${(chartVerse.key_surahs || []).map(s => {
                const info = getSurahInfo(s);
                return `${info.name} (${s})`;
            }).join(' · ')}</div>
            <div class="chart-verse-connection">${chartVerse.connection || ''}</div>
        </div>
        ` : ''}
    `;
}

// Get moon phase — delegates to MoonEngine, maps to {name, icon, cycle}
function getMoonPhase(date) {
    if (window.MoonEngine && MoonEngine.calculatePhase) {
        const p = MoonEngine.calculatePhase(date);
        return { name: p.name, icon: p.emoji, cycle: p.phase };
    }
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    const c = Math.floor(365.25 * year);
    const e = Math.floor(30.6 * month);
    const jd = c + e + day - 694039.09;
    const phase = jd / 29.5305882;
    const cycle = phase - Math.floor(phase);
    
    let name, icon;
    if (cycle < 0.0625) {
        name = 'New Moon';
        icon = '🌑';
    } else if (cycle < 0.1875) {
        name = 'Waxing Crescent';
        icon = '🌒';
    } else if (cycle < 0.3125) {
        name = 'First Quarter';
        icon = '🌓';
    } else if (cycle < 0.4375) {
        name = 'Waxing Gibbous';
        icon = '🌔';
    } else if (cycle < 0.5625) {
        name = 'Full Moon';
        icon = '🌕';
    } else if (cycle < 0.6875) {
        name = 'Waning Gibbous';
        icon = '🌖';
    } else if (cycle < 0.8125) {
        name = 'Last Quarter';
        icon = '🌗';
    } else if (cycle < 0.9375) {
        name = 'Waning Crescent';
        icon = '🌘';
    } else {
        name = 'New Moon';
        icon = '🌑';
    }
    
    return { name, icon, cycle };
}

// Get moon position (ecliptic longitude, degrees) — delegates to MoonEngine
function getMoonPosition(date) {
    if (window.MoonEngine && MoonEngine.getMoonEclipticLong) {
        return MoonEngine.getMoonEclipticLong(date);
    }
    // Simplified calculation for moon position in degrees
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    // Moon's approximate position
    const daysSinceEpoch = (year - 1900) * 365.25 + (month - 1) * 30.4375 + day;
    const moonPosition = (daysSinceEpoch * 13.176396) % 360;
    
    return moonPosition;
}

// Get Islamic (Hijri) date — delegates to MoonEngine if available
function getHijriDate(date) {
    if (window.MoonEngine && MoonEngine.getHijriDate) {
        return MoonEngine.getHijriDate(date);
    }
    // Fallback (only if moon-engine.js failed to load):
    // tabular month lengths anchored on 1 Safar 1448 = 2026-07-15
    // (verified against Umm al-Qura via aladhan API).
    const safarStart = Date.UTC(2026, 6, 15);
    const diffDays = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - safarStart) / 86400000);
    const months = [
        { name: 'Safar', days: 30 },
        { name: 'Rabi al-Awwal', days: 29 },
        { name: 'Rabi al-Thani', days: 30 },
        { name: 'Jumada al-Ula', days: 30 },
        { name: 'Jumada al-Thani', days: 29 },
        { name: 'Rajab', days: 30 },
        { name: "Sha'ban", days: 30 },
        { name: 'Ramadan', days: 29 },
        { name: 'Shawwal', days: 30 },
        { name: "Dhul Qi'dah", days: 29 },
        { name: 'Dhul Hijjah', days: 30 },
        { name: 'Muharram', days: 29 }
    ];
    let remaining = diffDays, monthIndex = 0, year = 1448, dayInMonth = remaining + 1;
    while (dayInMonth > months[monthIndex].days) {
        dayInMonth -= months[monthIndex].days;
        monthIndex += 1;
        if (monthIndex >= months.length) {
            monthIndex = 0;
            year += 1;
        }
    }
    return { day: dayInMonth, month: months[monthIndex].name, year: year };
}

// Get lunar day in cycle (1-29/30) — delegates to MoonEngine if available
function getLunarDay(date) {
    if (window.MoonEngine && MoonEngine.getLunarDay) {
        return MoonEngine.getLunarDay(date);
    }
    // Fallback: lunar day = Hijri day of month (single source of truth)
    return getHijriDate(date).day;
}

// Get today's recitation based on lunar day (Imran Hosein method)
function updateRecitationSchedule() {
    const scheduleContainer = document.getElementById('recitationSchedule');
    const now = new Date();
    
    // Calculate lunar day
    const lunarDay = Math.floor(getLunarDay(now));
    const hijri = getHijriDate(now);
    
    // Get today's recitation from the plan
    const todayRecitation = quranRecitationPlan[Math.min(lunarDay - 1, 29)] || quranRecitationPlan[0];
    
    // Day of week
    const dayOfWeek = now.getDay();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const planetDays = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
    
    // Friday = Venus day
    let specialNote = '';
    if (dayOfWeek === 5) {
        specialNote = `<div class="special-day">FRIDAY — Venus Day (Ar-Rahman). Add Surah Ar-Rahman 55 × 1 after Maghrib</div>`;
    } else if (dayOfWeek === 4) {
        specialNote = `<div class="special-day">THURSDAY — Jupiter Day (Power Day). Add Surah Fatir 35 × 3</div>`;
    } else if (dayOfWeek === 6) {
        specialNote = `<div class="special-day">SATURDAY — Saturn Day (Shadow Work). Add Surah Qaf 50 × 11</div>`;
    }
    
    // Personal verse based on lunar day (if it matches a core surah)
    let personalNote = '';
    if (lunarDay === 21 || todayRecitation.surah.includes('21')) {
        personalNote = '<div class="special-verse">YOUR VERSE: Surah Al-Anbiya 21:87 (Yunus) × 100 — Protection</div>';
    } else if (todayRecitation.surah.includes('55')) {
        personalNote = '<div class="special-verse">YOUR VERSE: Surah Ar-Rahman 55:1-4 (Ar-Rahman) — Teaching gift</div>';
    } else if (todayRecitation.surah.includes('68')) {
        personalNote = '<div class="special-verse">YOUR VERSE: Surah Al-Qalam 68:1-4 (Al-Qalam) — Writing legacy</div>';
    }
    
    // Today's ruqya focus based on lunar mansion
    const moonPos = getMoonPosition(now);
    const currentMansion = lunarMansions.find(m => {
        const next = lunarMansions[lunarMansions.indexOf(m) + 1];
        if (!next) return moonPos >= m.degree;
        return moonPos >= m.degree && moonPos < next.degree;
    }) || lunarMansions[0];
    
    let ruqyaFocusHTML = '';
    if (ruqyaData) {
        const mansionSurah = getSurahInfo(currentMansion.surah);
        // Find surah-for-needs matches
        const needsMatches = [];
        if (ruqyaData.surah_for_needs) {
            for (const [need, surahs] of Object.entries(ruqyaData.surah_for_needs)) {
                const match = surahs.find(s => s.surah === currentMansion.surah);
                if (match) {
                    needsMatches.push({ need: need.replace(/_/g, ' '), use: match.use });
                }
            }
        }
        if (needsMatches.length > 0 || mansionSurah.ruqya_use) {
            ruqyaFocusHTML = `<div class="ruqya-focus">
                <div class="ruqya-focus-title">RUQYA FOCUS: ${currentMansion.name}</div>
                ${mansionSurah.ruqya_use ? `<div class="ruqya-use">${mansionSurah.ruqya_use}</div>` : ''}
                ${needsMatches.map(m => `<div class="ruqya-need"><span class="need-label">${m.need}:</span> ${m.use}</div>`).join('')}
            </div>`;
        }
    }
    
    // Core verses (daily)
    const coreHTML = coreVerses.map(v => 
        `<div class="core-verse-item">
            <span class="core-verse-arabic">${v.arabic.substring(0, 30)}...</span>
            <span class="core-verse-purpose">${v.purpose}</span>
            <span class="core-verse-count">× ${v.count}</span>
        </div>`
    ).join('');
    
    // Parse surah numbers and names from the plan string
    // e.g. "Al-Baqarah (2) + At-Tawbah (9)" → [{ num: 2, name: "Al-Baqarah" }, { num: 9, name: "At-Tawbah" }]
    function parseSurahsFromPlan(surahStr) {
        const matches = [...surahStr.matchAll(/([A-Za-z' -]+)\s*\((\d+)\)/g)];
        if (matches.length === 0) return [{ num: parseInt(surahStr.match(/\d+/)?.[0] || '2'), name: 'Surah' }];
        return matches.map(m => ({ num: parseInt(m[2]), name: m[1].trim() }));
    }
    const parsedSurahs = parseSurahsFromPlan(todayRecitation.surah);
    const surahNums = parsedSurahs.map(s => s.num);
    const audioNames = parsedSurahs.map(s => s.name);
    const audioButtonsHTML = surahNums.map((s, i) => `
        <button class="lunar-play-btn" onclick="LunarAudio.playSurah(${s}, '${audioNames[i]}')" title="Play ${audioNames[i]} once">
            <span class="play-icon">&#9654;</span> ${audioNames[i]} (${s})
        </button>
    `).join('');
    const playTodayLabel = surahNums.length > 1
        ? `Play Day (${surahNums.length} surahs, loops)`
        : 'Play Day (loops)';

    scheduleContainer.innerHTML = `
        <div class="schedule-header">
            <h4>Lunar Day ${lunarDay} of 30</h4>
            <p class="hijri-date">${hijri.day} ${hijri.month} ${hijri.year} AH</p>
        </div>
        <div class="schedule-content">
            <div class="recitation-surah">${todayRecitation.surah}</div>
            <div class="recitation-verses">${todayRecitation.verses} verses — ${todayRecitation.theme}</div>
            ${specialNote}
            ${personalNote}
        </div>
        <div class="lunar-audio-controls">
            <div class="lunar-audio-label">Listen (Hafs an Asim — Maher Al Muaiqly)</div>
            <div class="lunar-audio-buttons">
                <button class="lunar-play-btn lunar-play-today" onclick="LunarAudio.playToday()" title="Play today's full recitation — repeats and counts each completed pass"><span class="play-icon">&#9654;</span> ${playTodayLabel}</button>
                ${audioButtonsHTML}
            </div>

            <!-- Full Player Bar -->
            <div class="lunar-player" id="lunarPlayer">
                <div class="lunar-player-row">
                    <div class="lunar-player-controls">
                        <button class="lunar-ctrl-btn" id="lunarShuffleBtn" onclick="LunarAudio.toggleShuffle()" title="Shuffle (toggle)">&#127922;</button>
                        <button class="lunar-ctrl-btn" onclick="LunarAudio.prev()" title="Previous (P)">&#9198;</button>
                        <button class="lunar-play-main" id="lunarPlayBtn" onclick="LunarAudio.togglePlay()" title="Play/Pause (Space)">&#9654;</button>
                        <button class="lunar-ctrl-btn" onclick="LunarAudio.next()" title="Next (N)">&#9197;</button>
                        <button class="lunar-ctrl-btn" id="lunarLoopBtn" onclick="LunarAudio.cycleLoopMode()" title="Loop mode (L)">&#128257; <span class="ctrl-label">Loop Off</span></button>
                    </div>
                    <div class="lunar-track-info">
                        <div class="lunar-track-name" id="lunarNowPlayingName">No track</div>
                        <div class="lunar-track-meta">
                            <span id="lunarTime">0:00 / 0:00</span>
                            <span id="lunarQueueInfo" style="display:none"></span>
                        </div>
                    </div>
                    <div class="lunar-player-controls">
                        <button class="lunar-ctrl-btn" id="lunarSpeedBtn" onclick="LunarAudio.cycleSpeed()" title="Speed (S)">1x</button>
                        <div class="lunar-volume-wrap">
                            <button class="lunar-ctrl-btn" onclick="LunarAudio.toggleMute()" title="Mute (M)">&#128266;</button>
                            <input type="range" class="lunar-volume-slider" min="0" max="1" step="0.05" value="0.8" oninput="LunarAudio.setVolume(parseFloat(this.value))" title="Volume (Arrow Up/Down)">
                        </div>
                    </div>
                </div>
                <div class="lunar-progress-wrap" onclick="LunarAudio.seek(event.offsetX / this.offsetWidth)">
                    <div class="lunar-progress-bar" id="lunarProgress"></div>
                </div>
            </div>
        </div>
        ${ruqyaFocusHTML}
        <div class="core-verses-section">
            <h5>Daily Core Verses (Every Day)</h5>
            ${coreHTML}
        </div>
        <div class="schedule-note">
            <p><strong>Method:</strong> Imran Hosein's lunar recitation</p>
            <p><strong>Rule:</strong> NEVER chop a Surah — read complete chapters</p>
            <p><strong>Today's planet:</strong> ${planetDays[dayOfWeek]}</p>
        </div>
    `;
}

// Update lunar calendar
function updateLunarCalendar() {
    const lunarCalendar = document.getElementById('lunarCalendar');
    if (!lunarCalendar) return;
    
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    // Get lunar phases for the month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let calendarHTML = `
        <div class="lunar-calendar-header">
            <h4>Lunar Phases — ${now.toLocaleString('default', { month: 'long' })} ${year}</h4>
        </div>
        <div class="lunar-calendar-grid">
    `;
    
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const phase = getMoonPhase(date);
        const hijri = window.MoonEngine ? MoonEngine.getHijriDate(date) : { day: '' };
        
        // Get lunar mansion for this day
        const dayMoonPos = getMoonPosition(date);
        const dayMansion = lunarMansions.find(m => {
            const next = lunarMansions[lunarMansions.indexOf(m) + 1];
            if (!next) return dayMoonPos >= m.degree;
            return dayMoonPos >= m.degree && dayMoonPos < next.degree;
        }) || lunarMansions[0];
        
        // Get surah info for calendar
        const daySurahInfo = getSurahInfo(dayMansion.surah);
        
        const isToday = day === now.getDate() ? 'today' : '';
        const isFriday = date.getDay() === 5 ? 'friday' : '';
        
        calendarHTML += `
            <div class="lunar-day ${isToday} ${isFriday}">
                <div class="lunar-day-number">${day}</div>
                <div class="lunar-day-phase">${phase.icon}</div>
                <div class="lunar-day-hijri">${hijri.day}</div>
                <div class="lunar-day-surah">${dayMansion.surah}·${daySurahInfo.name ? daySurahInfo.name.substring(0, 6) : ''}</div>
            </div>
        `;
    }
    
    calendarHTML += '</div>';
    
    // Add upcoming lunar return
    const nextLunarReturn = getNextLunarReturn(now);
    calendarHTML += `
        <div class="lunar-return">
            <h4>Next Lunar Return (Moon at 25° Pisces / Revati)</h4>
            <p>${nextLunarReturn.date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p>Moon will be at ${nextLunarReturn.degree.toFixed(2)}° Pisces — Revati Nakshatra / Batn al-Hut</p>
            <p><strong>YOUR most powerful day! Full Surah Al-Anbiya recitation + Ya Hafiz × 1000</strong></p>
        </div>
    `;
    
    lunarCalendar.innerHTML = calendarHTML;
}

// Get next lunar return
function getNextLunarReturn(fromDate) {
    // Calculate when moon returns to ~25° Pisces (Revati)
    const moonCycle = 27.32; // days
    const targetDegree = 25.15; // Ketu's degree in Pisces
    
    // Find next occurrence
    let date = new Date(fromDate);
    for (let i = 0; i < 30; i++) {
        date.setDate(date.getDate() + 1);
        const moonPos = getMoonPosition(date);
        
        // Check if moon is near target degree in Pisces (270-300°)
        if (moonPos >= 270 && moonPos <= 300) {
            if (Math.abs(moonPos - (270 + targetDegree)) < 5) {
                return { date: date, degree: moonPos - 270 };
            }
        }
    }
    
    // Fallback: return 27 days from now
    date = new Date(fromDate);
    date.setDate(date.getDate() + 27);
    return { date: date, degree: targetDegree };
}

// Add styles for lunar page
const lunarStyles = `
    .lunar-container {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 20px;
    }
    
    .lunar-phase {
        text-align: center;
        padding: 30px;
    }
    
    .lunar-phase-icon {
        font-size: 80px;
        margin-bottom: 20px;
    }
    
    .lunar-phase-name {
        font-size: 24px;
        font-weight: 700;
        color: var(--text-primary);
        margin-bottom: 12px;
    }
    
    .lunar-mansion {
        margin-bottom: 16px;
    }
    
    .lunar-mansion strong {
        color: var(--accent-gold);
        font-size: 18px;
    }
    
    .mansion-reason {
        font-size: 11px;
        color: var(--text-secondary);
        font-style: italic;
        margin-top: 6px;
        line-height: 1.4;
        padding: 6px 8px;
        background: rgba(255,255,255,0.03);
        border-radius: 6px;
        border-left: 2px solid rgba(16, 185, 129, 0.3);
    }
    .mansion-surah .surah-number {
        color: var(--accent-blue);
        font-weight: 700;
    }
    
    .mansion-nakshatra {
        font-size: 12px;
        color: var(--text-secondary);
        font-style: italic;
    }
    
    .chart-verse-card {
        background: linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(59, 130, 246, 0.1));
        border: 1px solid rgba(139, 92, 246, 0.3);
        border-radius: 8px;
        padding: 12px;
        margin-top: 12px;
    }
    
    .chart-verse-label {
        font-size: 10px;
        font-weight: 700;
        color: var(--accent-blue);
        text-transform: uppercase;
        letter-spacing: 1px;
        margin-bottom: 6px;
    }
    
    .chart-verse-surahs {
        font-size: 14px;
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 4px;
    }
    
    .chart-verse-connection {
        font-size: 12px;
        color: var(--text-secondary);
        line-height: 1.4;
    }
    
    .lunar-info {
        font-size: 14px;
        color: var(--text-secondary);
    }
    
    .lunar-info p {
        margin-bottom: 4px;
    }
    
    .schedule-header {
        margin-bottom: 16px;
    }
    
    .schedule-header h4 {
        color: var(--accent-gold);
        font-size: 18px;
    }
    
    .schedule-content {
        margin-bottom: 16px;
    }
    
    .recitation-surah {
        font-size: 20px;
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 8px;
    }
    
    .recitation-sections {
        color: var(--text-secondary);
        margin-bottom: 12px;
    }
    
    .special-day {
        background-color: var(--accent-gold);
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        font-weight: 600;
        margin-bottom: 8px;
    }
    
    .special-verse {
        background-color: var(--accent-blue);
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        font-weight: 600;
    }
    
    .schedule-note {
        font-size: 12px;
        color: var(--text-secondary);
        padding-top: 12px;
        border-top: 1px solid var(--border-color);
    }
    
    .schedule-note strong {
        color: var(--accent-gold);
    }
    
    .ruqya-focus {
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(239, 68, 68, 0.1));
        border: 1px solid rgba(245, 158, 11, 0.3);
        border-radius: 8px;
        padding: 12px;
        margin-top: 16px;
    }
    
    .ruqya-focus-title {
        font-size: 11px;
        font-weight: 700;
        color: var(--accent-gold);
        text-transform: uppercase;
        letter-spacing: 1px;
        margin-bottom: 8px;
    }
    
    .ruqya-use {
        font-size: 13px;
        color: var(--text-primary);
        font-style: italic;
        margin-bottom: 8px;
    }
    
    .ruqya-need {
        font-size: 12px;
        color: var(--text-secondary);
        margin-bottom: 4px;
    }
    
    .need-label {
        color: var(--accent-blue);
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .schedule-note p {
        margin-bottom: 4px;
    }
    
    .lunar-calendar-header {
        margin-bottom: 16px;
    }
    
    .lunar-calendar-header h4 {
        color: var(--text-primary);
        font-size: 18px;
    }
    
    .lunar-calendar-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 8px;
        margin-bottom: 20px;
    }
    
    .lunar-day {
        text-align: center;
        padding: 8px 4px;
        background-color: var(--bg-tertiary);
        border-radius: 6px;
    }
    
    .lunar-day.today {
        border: 2px solid var(--accent-gold);
    }
    
    .lunar-day-number {
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 4px;
    }
    
    .lunar-day-phase {
        font-size: 20px;
        margin-bottom: 4px;
    }
    
    .lunar-day-hijri {
        font-size: 10px;
        color: var(--text-secondary);
    }
    
    .lunar-day-surah {
        font-size: 8px;
        color: var(--accent-gold);
        margin-top: 2px;
        opacity: 0.8;
    }
    
    .lunar-return {
        background-color: var(--bg-tertiary);
        padding: 20px;
        border-radius: 8px;
        border-left: 4px solid var(--accent-gold);
    }
    
    .lunar-return h4 {
        color: var(--accent-gold);
        margin-bottom: 12px;
    }
    
    .lunar-return p {
        margin-bottom: 8px;
        color: var(--text-primary);
    }
    
    .lunar-return strong {
        color: var(--accent-gold);
    }
    
    @media (max-width: 768px) {
        .lunar-calendar-grid {
            gap: 4px;
        }
        
        .lunar-day {
            padding: 4px 2px;
        }
        
        .lunar-day-phase {
            font-size: 16px;
        }
        
        .lunar-day-name {
            display: none;
        }
    }

    /* Lunar Audio Controls — Full Manifest */
    .lunar-audio-controls {
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(59, 130, 246, 0.08));
        border: 1px solid rgba(16, 185, 129, 0.25);
        border-radius: 10px;
        padding: 14px;
        margin-top: 16px;
    }
    .lunar-audio-label {
        font-size: 11px;
        font-weight: 700;
        color: var(--accent-emerald, #10b981);
        text-transform: uppercase;
        letter-spacing: 1px;
        margin-bottom: 10px;
    }
    .lunar-audio-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }
    .lunar-play-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(16, 185, 129, 0.15);
        border: 1px solid rgba(16, 185, 129, 0.35);
        border-radius: 8px;
        padding: 8px 14px;
        color: var(--accent-emerald, #10b981);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
    }
    .lunar-play-btn:hover {
        background: rgba(16, 185, 129, 0.25);
        border-color: rgba(16, 185, 129, 0.5);
        transform: translateY(-1px);
    }
    .lunar-play-btn .play-icon { font-size: 14px; }
    .lunar-play-btn.lunar-play-today {
        background: rgba(16, 185, 129, 0.3);
        border-color: rgba(16, 185, 129, 0.7);
        font-weight: 700;
    }
    .lunar-play-btn.lunar-play-today:hover {
        background: rgba(16, 185, 129, 0.45);
    }

    /* ── Player Bar ─────────────────────────────────────── */
    .lunar-player {
        display: none;
        flex-direction: column;
        gap: 8px;
        margin-top: 12px;
        padding: 12px;
        background: rgba(16, 185, 129, 0.06);
        border: 1px solid rgba(16, 185, 129, 0.2);
        border-radius: 10px;
    }
    .lunar-player.active { display: flex; }
    .lunar-player-row {
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .lunar-player-controls {
        display: flex;
        align-items: center;
        gap: 6px;
    }
    .lunar-ctrl-btn {
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 6px;
        padding: 5px 10px;
        color: var(--text-primary);
        font-size: 13px;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
    }
    .lunar-ctrl-btn:hover { background: rgba(255,255,255,0.12); }
    .lunar-ctrl-btn.active { background: rgba(16,185,129,0.2); border-color: rgba(16,185,129,0.4); color: #10b981; }
    .lunar-ctrl-btn .ctrl-label { font-size: 10px; opacity: 0.7; margin-left: 3px; }
    .lunar-play-main {
        background: rgba(16,185,129,0.2);
        border: 1px solid rgba(16,185,129,0.4);
        border-radius: 50%;
        width: 36px; height: 36px;
        display: flex; align-items: center; justify-content: center;
        font-size: 16px; color: #10b981; cursor: pointer;
        transition: all 0.15s;
    }
    .lunar-play-main:hover { background: rgba(16,185,129,0.3); transform: scale(1.05); }
    .lunar-track-info {
        flex: 1;
        min-width: 0;
    }
    .lunar-track-name {
        font-size: 13px; font-weight: 600; color: var(--text-primary);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .lunar-track-meta {
        font-size: 11px; color: var(--text-secondary);
        display: flex; gap: 8px; align-items: center;
    }
    #lunarQueueInfo { color: var(--accent-emerald, #10b981); font-weight: 600; }
    /* ── Progress Bar ───────────────────────────────────── */
    .lunar-progress-wrap {
        width: 100%; height: 6px;
        background: rgba(255,255,255,0.08);
        border-radius: 3px; cursor: pointer;
        position: relative;
    }
    .lunar-progress-bar {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #3b82f6);
        border-radius: 3px;
        width: 0%;
        transition: width 0.3s linear;
    }
    .lunar-progress-wrap:hover .lunar-progress-bar { height: 8px; margin-top: -1px; }
    /* ── Volume ─────────────────────────────────────────── */
    .lunar-volume-wrap {
        display: flex; align-items: center; gap: 4px;
    }
    .lunar-volume-slider {
        -webkit-appearance: none; appearance: none;
        width: 60px; height: 4px;
        background: rgba(255,255,255,0.15);
        border-radius: 2px; outline: none;
    }
    .lunar-volume-slider::-webkit-slider-thumb {
        -webkit-appearance: none; appearance: none;
        width: 12px; height: 12px;
        background: #10b981; border-radius: 50%; cursor: pointer;
    }
`;

// Inject styles
const lunarStyleSheet = document.createElement('style');
lunarStyleSheet.textContent = lunarStyles;
document.head.appendChild(lunarStyleSheet);

// ─── Lunar Audio Player — Full Manifest ────────────────────────
const LunarAudio = (() => {
    // Streamed from mp3quran.net — the local MP3 mirror is gitignored, so a
    // relative path 404s on the deployed site (Netlify serves index.html).
    const AUDIO_BASE = 'https://server11.mp3quran.net/maher/';
    const STORAGE_KEY = 'lunar-audio-player';
    let audio = null;
    let progressInterval = null;

    // ─── State ────────────────────────────────────────────────────
    let state = {
        // Playback
        currentSurah: null,
        currentName: '',
        isPlaying: false,

        // Queue
        queue: [],          // [{ surah, name }]
        queueIndex: -1,

        // Loop modes: 'off' | 'surah' | 'queue' | 'day'
        loopMode: 'off',

        // Speed: 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0
        playbackRate: 1.0,

        // Volume
        volume: 0.8,
        muted: false,

        // Shuffle
        shuffle: false,

        // Stats
        totalPlayed: 0,
        sessionStart: null,

        // Day-pass counter (completed full recitations of today's queue)
        dayPasses: 0,
        dayActive: false,
    };

    // ─── Init ─────────────────────────────────────────────────────
    function init() {
        load();
        document.addEventListener('keydown', handleKeyboard);
    }

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                state.volume = saved.volume ?? 0.8;
                state.playbackRate = saved.playbackRate ?? 1.0;
                state.loopMode = saved.loopMode ?? 'off';
                state.shuffle = saved.shuffle ?? false;
            }
        } catch (_) {}
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                volume: state.volume,
                playbackRate: state.playbackRate,
                loopMode: state.loopMode,
                shuffle: state.shuffle,
            }));
        } catch (_) {}
    }

    // ─── Day-pass persistence (completed passes per calendar day) ─
    const PASS_KEY = 'lunar-day-passes';

    function todayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function loadPasses() {
        try {
            const o = JSON.parse(localStorage.getItem(PASS_KEY) || '{}');
            return o[todayKey()] || 0;
        } catch (_) { return 0; }
    }

    function savePasses(n) {
        try {
            const o = JSON.parse(localStorage.getItem(PASS_KEY) || '{}');
            o[todayKey()] = n;
            const cutoff = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
            for (const k of Object.keys(o)) { if (k < cutoff) delete o[k]; }
            localStorage.setItem(PASS_KEY, JSON.stringify(o));
        } catch (_) {}
    }

    function resetDayPasses() {
        state.dayPasses = 0;
        savePasses(0);
        updateUI();
    }

    // Parse a plan day string → [{ surah, name }], expanding "X (98) through Y (114)" ranges
    function parseDaySurahs(surahStr) {
        const matches = [...surahStr.matchAll(/([A-Za-z' -]+)\s*\((\d+)\)/g)];
        if (matches.length === 0) {
            const n = parseInt(surahStr.match(/\d+/)?.[0] || '2');
            return [{ surah: n, name: 'Surah ' + n }];
        }
        if (/\bthrough\b/i.test(surahStr) && matches.length === 2) {
            const start = parseInt(matches[0][2]), end = parseInt(matches[1][2]);
            if (end > start && end - start <= 20) {
                const items = [];
                for (let n = start; n <= end; n++) {
                    items.push({
                        surah: n,
                        name: n === start ? matches[0][1].trim()
                            : n === end ? matches[1][1].trim()
                            : 'Surah ' + n,
                    });
                }
                return items;
            }
        }
        return matches.map(m => ({ surah: parseInt(m[2]), name: m[1].trim() }));
    }

    // ─── Audio Engine ─────────────────────────────────────────────
    function ensureAudio() {
        if (audio) return;
        audio = new Audio();
        audio.preload = 'auto';
        audio.addEventListener('ended', onEnded);
        audio.addEventListener('error', onError);
        audio.addEventListener('loadedmetadata', onMetaLoaded);
        audio.volume = state.volume;
        audio.playbackRate = state.playbackRate;
    }

    function onMetaLoaded() {
        updateProgressUI();
    }

    function onEnded() {
        if (state.loopMode === 'surah') {
            audio.currentTime = 0;
            audio.play().catch(() => {});
        } else {
            advanceQueue();
        }
    }

    function onError() {
        console.warn('LunarAudio: error loading', audio?.src);
        // Surface the failure instead of silently stopping (the old bug: a
        // 404 returned index.html, so the player just sat at 0:00).
        state.isPlaying = false;
        state.currentName = 'Audio unavailable - check connection';
        stopProgress();
        updateUI();
    }

    function advanceQueue() {
        if (state.queue.length === 0) { stop(); return; }

        let nextIdx = state.queueIndex + 1;
        const wrapping = nextIdx >= state.queue.length;

        if (wrapping) {
            if (state.loopMode === 'queue' || state.loopMode === 'day') {
                nextIdx = 0;
                if (state.loopMode === 'day') {
                    state.dayPasses++;
                    savePasses(state.dayPasses);
                }
            } else {
                stop();
                return;
            }
        }

        state.queueIndex = nextIdx;
        playCurrent();
    }

    function playCurrent() {
        if (state.queueIndex < 0 || state.queueIndex >= state.queue.length) { stop(); return; }
        const item = state.queue[state.queueIndex];
        const file = String(item.surah).padStart(3, '0') + '.mp3';
        state.currentSurah = item.surah;
        state.currentName = item.name || `Surah ${item.surah}`;
        state.isPlaying = true;

        ensureAudio();
        audio.src = AUDIO_BASE + file;
        audio.playbackRate = state.playbackRate;
        audio.play().catch((err) => {
            if (err && err.name === 'NotAllowedError') {
                state.isPlaying = false;
                state.currentName = 'Tap play to start audio';
                updateUI();
            }
        });

        state.totalPlayed++;
        startProgress();
        updateUI();
    }

    // ─── Public API ───────────────────────────────────────────────
    function playSurah(surahNum, name) {
        state.queue = [{ surah: surahNum, name }];
        state.queueIndex = 0;
        state.dayActive = false;
        playCurrent();
    }

    function playQueue(surahNums, names) {
        let items = surahNums.map((s, i) => ({ surah: s, name: names ? names[i] : '' }));
        if (state.shuffle) items = shuffleArray(items);
        state.queue = items;
        state.queueIndex = 0;
        state.dayActive = false;
        playCurrent();
    }

    // Play today's full recitation as one day-session: full queue + day loop + pass counter
    function playToday() {
        const now = new Date();
        const lunarDay = Math.floor(typeof getLunarDay === 'function' ? getLunarDay(now)
            : (window.MoonEngine ? MoonEngine.getLunarDay(now) : 1));
        const plan = typeof quranRecitationPlan !== 'undefined' ? quranRecitationPlan : null;
        if (!plan) return;
        const dayData = plan[Math.min(Math.max(lunarDay, 1) - 1, 29)] || plan[0];
        const items = parseDaySurahs(dayData.surah);
        if (items.length === 0) return;

        if (state.shuffle) {
            const first = items[0];
            state.queue = [first, ...shuffleArray(items.slice(1))];
        } else {
            state.queue = items;
        }
        state.queueIndex = 0;
        state.dayActive = true;
        state.dayPasses = loadPasses();
        state.loopMode = 'day';
        save();
        playCurrent();
    }

    function playDay(lunarDay) {
        const plan = typeof quranRecitationPlan !== 'undefined' ? quranRecitationPlan : null;
        if (!plan) return;
        const dayData = plan[Math.min(Math.max(lunarDay, 1) - 1, 29)] || plan[0];
        const items = parseDaySurahs(dayData.surah);
        if (items.length === 0) return;
        if (state.shuffle) {
            const first = items[0];
            state.queue = [first, ...shuffleArray(items.slice(1))];
        } else {
            state.queue = items;
        }
        state.queueIndex = 0;
        state.dayActive = true;
        state.dayPasses = loadPasses();
        state.loopMode = 'day';
        save();
        playCurrent();
    }

    function pause() {
        if (audio && !audio.paused) {
            audio.pause();
            state.isPlaying = false;
            updateUI();
        }
    }

    function resume() {
        if (audio && audio.paused && state.currentSurah) {
            audio.play().catch(() => {});
            state.isPlaying = true;
            updateUI();
        }
    }

    function togglePlay() {
        if (state.isPlaying) pause(); else resume();
    }

    function stop() {
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        state.currentSurah = null;
        state.currentName = '';
        state.isPlaying = false;
        state.queue = [];
        state.queueIndex = -1;
        state.dayActive = false;
        stopProgress();
        updateUI();
    }

    function next() {
        if (state.queue.length === 0) return;
        let nextIdx = state.queueIndex + 1;
        if (nextIdx >= state.queue.length) {
            if (state.loopMode === 'queue' || state.loopMode === 'day') {
                nextIdx = 0;
                if (state.loopMode === 'day') {
                    state.dayPasses++;
                    savePasses(state.dayPasses);
                }
            } else { stop(); return; }
        }
        state.queueIndex = nextIdx;
        playCurrent();
    }

    function prev() {
        if (state.queue.length === 0) return;
        if (audio && audio.currentTime > 3) {
            audio.currentTime = 0;
            return;
        }
        let prevIdx = state.queueIndex - 1;
        if (prevIdx < 0) {
            if (state.loopMode === 'queue' || state.loopMode === 'day') prevIdx = state.queue.length - 1;
            else prevIdx = 0;
        }
        state.queueIndex = prevIdx;
        playCurrent();
    }

    // ─── Controls ─────────────────────────────────────────────────
    function setLoopMode(mode) {
        state.loopMode = ['off', 'surah', 'queue', 'day'].includes(mode) ? mode : 'off';
        save();
        updateUI();
    }

    function cycleLoopMode() {
        const modes = ['off', 'surah', 'queue', 'day'];
        const idx = modes.indexOf(state.loopMode);
        state.loopMode = modes[(idx + 1) % modes.length];
        save();
        updateUI();
    }

    function setSpeed(rate) {
        state.playbackRate = Math.max(0.5, Math.min(2.0, rate));
        if (audio) audio.playbackRate = state.playbackRate;
        save();
        updateUI();
    }

    function cycleSpeed() {
        const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
        const idx = speeds.indexOf(state.playbackRate);
        setSpeed(speeds[(idx + 1) % speeds.length]);
    }

    function setVolume(v) {
        state.volume = Math.max(0, Math.min(1, v));
        if (audio) audio.volume = state.volume;
        state.muted = state.volume === 0;
        save();
        updateUI();
    }

    function toggleMute() {
        state.muted = !state.muted;
        if (audio) audio.volume = state.muted ? 0 : state.volume;
        updateUI();
    }

    function toggleShuffle() {
        state.shuffle = !state.shuffle;
        if (state.shuffle && state.queue.length > 1 && state.queueIndex >= 0) {
            // Reshuffle only the tracks after the current one; keep playing in place
            const current = state.queue[state.queueIndex];
            const rest = shuffleArray(state.queue.filter((_, i) => i !== state.queueIndex));
            rest.splice(state.queueIndex, 0, current);
            state.queue = rest;
        }
        save();
        updateUI();
    }

    function seek(fraction) {
        if (audio && audio.duration) {
            audio.currentTime = fraction * audio.duration;
        }
    }

    function seekForward(sec) {
        if (audio) audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + sec);
    }

    function seekBackward(sec) {
        if (audio) audio.currentTime = Math.max(0, audio.currentTime - sec);
    }

    // ─── Progress ─────────────────────────────────────────────────
    function startProgress() {
        stopProgress();
        progressInterval = setInterval(updateProgressUI, 500);
    }

    function stopProgress() {
        if (progressInterval) { clearInterval(progressInterval); progressInterval = null; }
    }

    function updateProgressUI() {
        const bar = document.getElementById('lunarProgress');
        const timeEl = document.getElementById('lunarTime');
        const nameEl = document.getElementById('lunarNowPlayingName');
        const queueInfo = document.getElementById('lunarQueueInfo');

        if (!audio) return;

        const cur = audio.currentTime || 0;
        const dur = audio.duration || 0;
        const pct = dur > 0 ? (cur / dur) * 100 : 0;

        if (bar) bar.style.width = pct + '%';
        if (timeEl) timeEl.textContent = `${fmt(cur)} / ${fmt(dur)}`;
        if (nameEl) nameEl.textContent = state.currentName || 'No track';
        if (queueInfo) {
            let parts = [];
            if (state.queue.length > 1) parts.push(`${state.queueIndex + 1}/${state.queue.length}`);
            if (state.dayActive && state.dayPasses > 0) parts.push(`Pass ${state.dayPasses}`);
            else if (state.loopMode === 'day' && state.dayPasses > 0) parts.push(`Pass ${state.dayPasses}`);
            if (parts.length > 0) {
                queueInfo.textContent = parts.join(' · ');
                queueInfo.style.display = 'inline';
                queueInfo.title = state.dayActive || state.loopMode === 'day'
                    ? 'Completed passes of today\'s recitation (click to reset)'
                    : 'Queue position';
                queueInfo.style.cursor = (state.dayActive || state.loopMode === 'day') && state.dayPasses > 0 ? 'pointer' : '';
                queueInfo.onclick = ((state.dayActive || state.loopMode === 'day') && state.dayPasses > 0)
                    ? resetDayPasses : null;
            } else {
                queueInfo.style.display = 'none';
                queueInfo.onclick = null;
            }
        }

        // Update loop/speed/volume buttons
        const loopBtn = document.getElementById('lunarLoopBtn');
        const speedBtn = document.getElementById('lunarSpeedBtn');
        const shuffleBtn = document.getElementById('lunarShuffleBtn');
        if (loopBtn) {
            const icons = { off: '🔁', surah: '🔂', queue: '🔁', day: '🌙' };
            const labels = { off: 'Loop Off', surah: 'Loop Surah', queue: 'Loop Queue', day: 'Loop Day' };
            loopBtn.innerHTML = `${icons[state.loopMode]} <span class="ctrl-label">${labels[state.loopMode]}</span>`;
            loopBtn.classList.toggle('active', state.loopMode !== 'off');
        }
        if (speedBtn) speedBtn.textContent = state.playbackRate + 'x';
        if (shuffleBtn) {
            shuffleBtn.classList.toggle('active', state.shuffle);
        }
    }

    // ─── UI Update ────────────────────────────────────────────────
    function updateUI() {
        const player = document.getElementById('lunarPlayer');
        const playBtn = document.getElementById('lunarPlayBtn');
        if (!player) return;

        player.style.display = state.currentSurah ? 'flex' : 'none';
        if (playBtn) playBtn.textContent = state.isPlaying ? '⏸' : '▶';

        updateProgressUI();
    }

    // ─── Keyboard ─────────────────────────────────────────────────
    function handleKeyboard(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        switch (e.code) {
            case 'Space': e.preventDefault(); togglePlay(); break;
            case 'ArrowRight': e.preventDefault(); seekForward(5); break;
            case 'ArrowLeft': e.preventDefault(); seekBackward(5); break;
            case 'ArrowUp': e.preventDefault(); setVolume(state.volume + 0.05); break;
            case 'ArrowDown': e.preventDefault(); setVolume(state.volume - 0.05); break;
            case 'KeyN': next(); break;
            case 'KeyP': prev(); break;
            case 'KeyL': cycleLoopMode(); break;
            case 'KeyS': if (!e.ctrlKey) cycleSpeed(); break;
            case 'KeyM': toggleMute(); break;
        }
    }

    // ─── Helpers ──────────────────────────────────────────────────
    function fmt(s) {
        if (!s || isNaN(s)) return '0:00';
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${sec.toString().padStart(2, '0')}`;
    }

    function shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    // ─── Public ───────────────────────────────────────────────────
    init();

    return {
        playSurah, playQueue, playDay, playToday, pause, resume, togglePlay, stop,
        next, prev, seek, seekForward, seekBackward,
        setLoopMode, cycleLoopMode, setSpeed, cycleSpeed,
        setVolume, toggleMute, toggleShuffle, resetDayPasses,
        getState: () => ({ ...state }),
    };
})();

window.LunarAudio = LunarAudio;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initLunar();
});
