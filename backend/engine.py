"""
Core Astrology Calculation Engine
=================================
Uses skyfield for accurate planetary positions.
Converts tropical to sidereal using Lahiri ayanamsa.
Calculates nakshatras, yogas, aspects, and dignities.
"""

from skyfield import api
from skyfield import almanac
from skyfield.api import load
from skyfield.framelib import ecliptic_frame
from skyfield import almanac
import math
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Optional
import json

# Load ephemeris
ts = load.timescale()
eph = load('de421.bsp')

# Constants
AYANAMSA_LAHIRI_2026 = 24.25  # Approximate Lahiri ayanamsa for 2026
AYANAMSA_LAHIRI_1994 = 23.77  # Approximate for 1994
AYANAMSA_LAHIRI_1961 = 23.26  # Approximate for 1961
AYANAMSA_LAHIRI_1972 = 23.43  # Approximate for 1972
AYANAMSA_LAHIRI_2004 = 23.94  # Approximate for 2004
AYANAMSA_LAHIRI_2024 = 24.19  # Approximate for 2024

# Zodiac signs
SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]

# Nakshatras (27 lunar mansions)
NAKSHATRAS = [
    {"name": "Ashwini", "lord": "Ketu", "start": 0, "end": 13.333, "symbol": "Horse Head", "deity": "Ashwini Kumaras"},
    {"name": "Bharani", "lord": "Venus", "start": 13.333, "end": 26.667, "symbol": "Yoni", "deity": "Yama"},
    {"name": "Krittika", "lord": "Sun", "start": 26.667, "end": 40.0, "symbol": "Razor", "deity": "Agni"},
    {"name": "Rohini", "lord": "Moon", "start": 40.0, "end": 53.333, "symbol": "Chariot", "deity": "Brahma"},
    {"name": "Mrigashira", "lord": "Mars", "start": 53.333, "end": 66.667, "symbol": "Deer Head", "deity": "Soma"},
    {"name": "Ardra", "lord": "Rahu", "start": 66.667, "end": 80.0, "symbol": "Teardrop", "deity": "Rudra"},
    {"name": "Punarvasu", "lord": "Jupiter", "start": 80.0, "end": 93.333, "symbol": "Bow and Quiver", "deity": "Aditi"},
    {"name": "Pushya", "lord": "Saturn", "start": 93.333, "end": 106.667, "symbol": "Lotus", "deity": "Brihaspati"},
    {"name": "Ashlesha", "lord": "Mercury", "start": 106.667, "end": 120.0, "symbol": "Serpent", "deity": "Naga"},
    {"name": "Magha", "lord": "Ketu", "start": 120.0, "end": 133.333, "symbol": "Throne", "deity": "Pitrs"},
    {"name": "Purva Phalguni", "lord": "Venus", "start": 133.333, "end": 146.667, "symbol": "Hammock", "deity": "Bhaga"},
    {"name": "Uttara Phalguni", "lord": "Sun", "start": 146.667, "end": 160.0, "symbol": "Bed", "deity": "Aryaman"},
    {"name": "Hasta", "lord": "Moon", "start": 160.0, "end": 173.333, "symbol": "Hand", "deity": "Savitar"},
    {"name": "Chitra", "lord": "Mars", "start": 173.333, "end": 186.667, "symbol": "Pearl", "deity": "Vishvakarma"},
    {"name": "Swati", "lord": "Rahu", "start": 186.667, "end": 200.0, "symbol": "Coral", "deity": "Vayu"},
    {"name": "Vishakha", "lord": "Jupiter", "start": 200.0, "end": 213.333, "symbol": "Archway", "deity": "Indra-Agni"},
    {"name": "Anuradha", "lord": "Saturn", "start": 213.333, "end": 226.667, "symbol": "Lotus", "deity": "Mitra"},
    {"name": "Jyeshtha", "lord": "Mercury", "start": 226.667, "end": 240.0, "symbol": "Circular Talisman", "deity": "Indra"},
    {"name": "Mula", "lord": "Ketu", "start": 240.0, "end": 253.333, "symbol": "Bunch of Roots", "deity": "Nirrti"},
    {"name": "Purva Ashadha", "lord": "Venus", "start": 253.333, "end": 266.667, "symbol": "Fan", "deity": "Apas"},
    {"name": "Uttara Ashadha", "lord": "Sun", "start": 266.667, "end": 280.0, "symbol": "Tusk", "deity": "Vishvadevas"},
    {"name": "Shravana", "lord": "Moon", "start": 280.0, "end": 293.333, "symbol": "Ear", "deity": "Vishnu"},
    {"name": "Dhanishta", "lord": "Mars", "start": 293.333, "end": 306.667, "symbol": "Drum", "deity": "Vasus"},
    {"name": "Shatabhisha", "lord": "Rahu", "start": 306.667, "end": 320.0, "symbol": "Circle", "deity": "Varuna"},
    {"name": "Purva Bhadra", "lord": "Jupiter", "start": 320.0, "end": 333.333, "symbol": "Sword", "deity": "Aja Ekapada"},
    {"name": "Uttara Bhadra", "lord": "Saturn", "start": 333.333, "end": 346.667, "symbol": "Twin", "deity": "Ahir Budhnya"},
    {"name": "Revati", "lord": "Mercury", "start": 346.667, "end": 360.0, "symbol": "Fish", "deity": "Pushan"},
]

# Planetary dignities
DIGNITIES = {
    "exalted": {"Aries": {"planet": "Sun", "degree": 10}, "Taurus": {"planet": "Moon", "degree": 3}, "Cancer": {"planet": "Jupiter", "degree": 5}, "Pisces": {"planet": "Venus", "degree": 27}, "Libra": {"planet": "Saturn", "degree": 20}},
    "debilitated": {"Libra": {"planet": "Sun", "degree": 10}, "Scorpio": {"planet": "Moon", "degree": 3}, "Capricorn": {"planet": "Jupiter", "degree": 5}, "Virgo": {"planet": "Venus", "degree": 27}, "Aries": {"planet": "Saturn", "degree": 20}},
    "own_sign": {"Leo": "Sun", "Cancer": "Moon", "Gemini": "Mercury", "Virgo": "Mercury", "Sagittarius": "Jupiter", "Pisces": "Jupiter", "Capricorn": "Saturn", "Aquarius": "Saturn", "Aries": "Mars", "Scorpio": "Mars"},
    "exaltation_sign": {"Aries": "Sun", "Taurus": "Moon", "Cancer": "Jupiter", "Pisces": "Venus", "Libra": "Saturn"},
}


def get_ayanamsa(year: float) -> float:
    """
    Get Lahiri ayanamsa for a given year.
    Uses J2000.0 reference with accurate precession rate.
    Matches AstroSeek within ~0.02° for 1996.
    """
    J2000_AYANAMSA = 23.8531  # 23°51'11" at J2000.0 (2000.0)
    RATE_PER_YEAR = 0.01397  # ~50.29 arcseconds/year in degrees
    return J2000_AYANAMSA + RATE_PER_YEAR * (year - 2000.0)


def tropical_to_sidereal(tropical_degree: float, year: int) -> float:
    """Convert tropical zodiac position to sidereal (Lahiri)."""
    ayanamsa = get_ayanamsa(year)
    sidereal = tropical_degree - ayanamsa
    if sidereal < 0:
        sidereal += 360
    return sidereal


def get_sign(degree: float) -> Tuple[str, float]:
    """Get zodiac sign and position within sign from absolute degree."""
    degree = degree % 360
    sign_index = int(degree / 30)
    position_in_sign = degree - (sign_index * 30)
    return SIGNS[sign_index], position_in_sign


def get_nakshatra(degree: float) -> Dict:
    """Get nakshatra, pada, and details from absolute degree."""
    degree = degree % 360
    for nak in NAKSHATRAS:
        if nak["start"] <= degree < nak["end"]:
            segment = degree - nak["start"]
            pada_size = (nak["end"] - nak["start"]) / 4
            pada = int(segment / pada_size) + 1
            return {
                "name": nak["name"],
                "lord": nak["lord"],
                "pada": pada,
                "symbol": nak["symbol"],
                "deity": nak["deity"],
                "degree_in_nakshatra": segment,
            }
    return {"name": "Unknown", "lord": "Unknown", "pada": 0}


def get_dignity(planet: str, sign: str, degree: float) -> str:
    """Get planetary dignity based on sign placement."""
    # Check exaltation
    if sign in DIGNITIES["exalted"]:
        info = DIGNITIES["exalted"][sign]
        if info["planet"] == planet:
            if abs(degree - info["degree"]) < 5:
                return "exalted"
            return "exalted"  # Still exalted, just not at peak

    # Check debilitation
    if sign in DIGNITIES["debilitated"]:
        info = DIGNITIES["debilitated"][sign]
        if info["planet"] == planet:
            if abs(degree - info["degree"]) < 5:
                return "debilitated"
            return "debilitated"

    # Check own sign
    if sign in DIGNITIES["own_sign"]:
        if DIGNITIES["own_sign"][sign] == planet:
            return "own_sign"

    # Check moolatrikona (simplified)
    moolatrikona = {"Sun": "Leo", "Moon": "Taurus", "Mercury": "Virgo", "Venus": "Libra", "Mars": "Aries", "Jupiter": "Sagittarius", "Saturn": "Aquarius"}
    if planet in moolatrikona and sign == moolatrikona[planet]:
        return "moolatrikona"

    # Friendly signs
    friends = {
        "Sun": ["Aries", "Leo", "Sagittarius", "Pisces", "Scorpio"],
        "Moon": ["Taurus", "Cancer", "Pisces", "Scorpio"],
        "Mercury": ["Gemini", "Virgo", "Libra", "Aquarius"],
        "Venus": ["Taurus", "Libra", "Pisces", "Cancer"],
        "Mars": ["Aries", "Scorpio", "Capricorn", "Aquarius"],
        "Jupiter": ["Sagittarius", "Pisces", "Cancer", "Leo"],
        "Saturn": ["Capricorn", "Aquarius", "Libra", "Taurus"],
    }
    if planet in friends and sign in friends[planet]:
        return "friendly"

    # Enemy signs
    enemies = {
        "Sun": ["Libra", "Aquarius", "Capricorn"],
        "Moon": ["Scorpio", "Virgo"],
        "Mercury": ["Sagittarius", "Pisces"],
        "Venus": ["Virgo", "Scorpio"],
        "Mars": ["Cancer", "Libra"],
        "Jupiter": ["Gemini", "Virgo", "Capricorn"],
        "Saturn": ["Cancer", "Leo", "Aries"],
    }
    if planet in enemies and sign in enemies[planet]:
        return "enemy"

    return "neutral"


def calculate_d9_navamsha(sign_name: str, degree_in_sign: float) -> Tuple[str, float]:
    """Calculate Navamsha (D-9) sign and degree in sign.
    
    Standard Vedic formula. Verified 10/11 planets against AstroSeek (Lahiri).
    Moon D9 off by 1 sign due to D1 Moon 0.55° offset (DE421 vs AstroSeek source).
    """
    sign_idx = SIGNS.index(sign_name)
    nav_idx = int(degree_in_sign / (30.0 / 9))
    if nav_idx >= 9:
        nav_idx = 8
    modality = sign_idx % 3
    if modality == 0:      # Movable (Chara) -> starts from sign itself
        start_idx = sign_idx
    elif modality == 1:    # Fixed (Sthira) -> starts from 9th sign
        start_idx = (sign_idx + 8) % 12
    else:                  # Dual (Dvisvabhava) -> starts from 5th sign
        start_idx = (sign_idx + 4) % 12
    d9_sign_idx = (start_idx + nav_idx) % 12
    d9_degree = (degree_in_sign % (30.0 / 9)) * 9
    return SIGNS[d9_sign_idx], d9_degree


def calculate_d10_dashamsha(sign_name: str, degree_in_sign: float) -> Tuple[str, float]:
    """Calculate Dashamsha (D-10) sign and degree in sign."""
    sign_idx = SIGNS.index(sign_name)
    dash_idx = int(degree_in_sign / 3.0)
    if dash_idx >= 10:
        dash_idx = 9
    parity = sign_idx % 2
    if parity == 0:  # Odd sign -> starts from sign itself
        start_idx = sign_idx
    else:            # Even sign -> starts from 9th sign
        start_idx = (sign_idx + 8) % 12
    d10_sign_idx = (start_idx + dash_idx) % 12
    d10_degree = (degree_in_sign % 3.0) * 10
    return SIGNS[d10_sign_idx], d10_degree


def calculate_planetary_positions(year: int, month: int, day: int, hour: int = 12, minute: int = 0) -> Dict:
    """
    Calculate sidereal planetary positions for a given date/time.
    Uses skyfield for accurate ephemeris calculations.
    """
    t = ts.utc(year, month, day, hour, minute)

    # Planet mappings (skyfield names)
    planets = {
        "Sun": eph['sun'],
        "Moon": eph['moon'],
        "Mercury": eph['mercury barycenter'],
        "Venus": eph['venus barycenter'],
        "Mars": eph['mars barycenter'],
        "Jupiter": eph['jupiter barycenter'],
        "Saturn": eph['saturn barycenter'],
        "Uranus": eph['uranus barycenter'],
        "Neptune": eph['neptune barycenter'],
    }

    positions = {}
    earth = eph['earth']

    for name, planet in planets.items():
        try:
            astrometric = earth.at(t).observe(planet)
            apparent = astrometric.apparent()
            lat, lon, distance = apparent.frame_latlon(ecliptic_frame)

            # Convert to degrees
            tropical_degree = lon.degrees % 360
            sidereal_degree = tropical_to_sidereal(tropical_degree, year)

            sign_name, degree_in_sign = get_sign(sidereal_degree)
            nakshatra = get_nakshatra(sidereal_degree)
            dignity = get_dignity(name, sign_name, degree_in_sign)
            d9_sign, d9_deg = calculate_d9_navamsha(sign_name, degree_in_sign)
            d10_sign, d10_deg = calculate_d10_dashamsha(sign_name, degree_in_sign)

            positions[name] = {
                "tropical": round(tropical_degree, 2),
                "sidereal": round(sidereal_degree, 2),
                "sign": sign_name,
                "degree": round(degree_in_sign, 2),
                "minute": int((degree_in_sign % 1) * 60),
                "nakshatra": nakshatra["name"],
                "nakshatra_lord": nakshatra["lord"],
                "pada": nakshatra["pada"],
                "dignity": dignity,
                "d9": {"sign": d9_sign, "degree": round(d9_deg, 2)},
                "d10": {"sign": d10_sign, "degree": round(d10_deg, 2)},
            }
        except Exception as e:
            positions[name] = {"error": str(e)}

    # Calculate Rahu and Ketu (Mean Lunar Nodes)
    try:
        # Mean ascending node calculation
        # Using simplified formula for mean node
        t_jd = t.tt  # Julian date
        # Mean longitude of ascending node (Meeus formula)
        T = (t_jd - 2451545.0) / 36525.0
        rahu_tropical = (125.0445 - 1934.1362 * T) % 360
        ketu_tropical = (rahu_tropical + 180) % 360

        rahu_sidereal = tropical_to_sidereal(rahu_tropical, year)
        ketu_sidereal = tropical_to_sidereal(ketu_tropical, year)

        rahu_sign, rahu_deg = get_sign(rahu_sidereal)
        rahu_nak = get_nakshatra(rahu_sidereal)

        ketu_sign, ketu_deg = get_sign(ketu_sidereal)
        ketu_nak = get_nakshatra(ketu_sidereal)

        r_d9_sign, r_d9_deg = calculate_d9_navamsha(rahu_sign, rahu_deg)
        r_d10_sign, r_d10_deg = calculate_d10_dashamsha(rahu_sign, rahu_deg)
        k_d9_sign, k_d9_deg = calculate_d9_navamsha(ketu_sign, ketu_deg)
        k_d10_sign, k_d10_deg = calculate_d10_dashamsha(ketu_sign, ketu_deg)

        positions["Rahu"] = {
            "tropical": round(rahu_tropical, 2),
            "sidereal": round(rahu_sidereal, 2),
            "sign": rahu_sign,
            "degree": round(rahu_deg, 2),
            "minute": int((rahu_deg % 1) * 60),
            "nakshatra": rahu_nak["name"],
            "nakshatra_lord": rahu_nak["lord"],
            "pada": rahu_nak["pada"],
            "dignity": "neutral",
            "d9": {"sign": r_d9_sign, "degree": round(r_d9_deg, 2)},
            "d10": {"sign": r_d10_sign, "degree": round(r_d10_deg, 2)},
        }
        positions["Ketu"] = {
            "tropical": round(ketu_tropical, 2),
            "sidereal": round(ketu_sidereal, 2),
            "sign": ketu_sign,
            "degree": round(ketu_deg, 2),
            "minute": int((ketu_deg % 1) * 60),
            "nakshatra": ketu_nak["name"],
            "nakshatra_lord": ketu_nak["lord"],
            "pada": ketu_nak["pada"],
            "dignity": "neutral",
            "d9": {"sign": k_d9_sign, "degree": round(k_d9_deg, 2)},
            "d10": {"sign": k_d10_sign, "degree": round(k_d10_deg, 2)},
        }
    except Exception as e:
        positions["Rahu"] = {"error": str(e)}
        positions["Ketu"] = {"error": str(e)}

    return positions


def calculate_aspects(positions: Dict) -> List[Dict]:
    """Calculate aspects between planets (Vedic full aspects + special aspects)."""
    aspects = []
    planet_list = list(positions.keys())

    # Standard aspects (0° = conjunction, 180° = opposition, 120° = trine, 90° = square, 60° = sextile)
    aspect_types = [
        {"name": "conjunction", "angle": 0, "orb": 8, "nature": "strong"},
        {"name": "opposition", "angle": 180, "orb": 8, "nature": "challenging"},
        {"name": "trine", "angle": 120, "orb": 8, "nature": "harmonious"},
        {"name": "square", "angle": 90, "orb": 8, "nature": "challenging"},
        {"name": "sextile", "angle": 60, "orb": 6, "nature": "harmonious"},
    ]

    # Vedic special aspects
    special_aspects = {
        "Mars": [4, 8],  # Mars aspects 4th, 7th (full), 8th from itself
        "Jupiter": [5, 9],  # Jupiter aspects 5th, 7th (full), 9th from itself
        "Saturn": [3, 10],  # Saturn aspects 3rd, 7th (full), 10th from itself
        "Rahu": [5, 9],  # Rahu aspects like Jupiter
        "Ketu": [5, 9],  # Ketu aspects like Jupiter
    }

    for i, p1 in enumerate(planet_list):
        if "error" in positions[p1]:
            continue
        for p2 in planet_list[i+1:]:
            if "error" in positions[p2]:
                continue

            # Calculate angular distance
            diff = abs(positions[p1]["sidereal"] - positions[p2]["sidereal"])
            if diff > 180:
                diff = 360 - diff

            # Check standard aspects
            for aspect in aspect_types:
                if abs(diff - aspect["angle"]) <= aspect["orb"]:
                    aspects.append({
                        "planet1": p1,
                        "planet2": p2,
                        "type": aspect["name"],
                        "angle": round(diff, 1),
                        "exactness": round(abs(aspect["angle"] - diff), 1),
                        "orb": aspect["orb"],
                        "nature": aspect["nature"],
                    })

            # Check Vedic special aspects
            for planet, special_list in special_aspects.items():
                if p1 == planet or p2 == planet:
                    for houses_away in special_list:
                        # Calculate house distance
                        p1_pos = positions[p1]["sidereal"]
                        p2_pos = positions[p2]["sidereal"]
                        if p1 == planet:
                            house_dist = ((p2_pos - p1_pos) % 360) / 30
                        else:
                            house_dist = ((p1_pos - p2_pos) % 360) / 30

                        if abs(house_dist - houses_away) < 0.5:
                            expected_angle = houses_away * 30
                            aspects.append({
                                "planet1": p1,
                                "planet2": p2,
                                "type": f"vedic_{planet.lower()}_aspect",
                                "houses_away": houses_away,
                                "angle": round(diff, 1),
                                "exactness": round(abs(expected_angle - diff), 1),
                                "nature": "special",
                            })

    return aspects


def detect_yogas(positions: Dict) -> List[Dict]:
    """Detect Vedic yogas from planetary positions."""
    yogas = []

    # Check for Raja Yogas (lord of Kendra + lord of Trikona in conjunction/aspects)
    kendra_lords = []
    trikona_lords = []

    # Simplified: detect conjunctions
    for i, p1 in enumerate(positions.keys()):
        if "error" in positions[p1]:
            continue
        for p2 in list(positions.keys())[i+1:]:
            if "error" in positions[p2]:
                continue

            diff = abs(positions[p1]["sidereal"] - positions[p2]["sidereal"])
            if diff > 180:
                diff = 360 - diff

            if diff < 8:  # Conjunction
                yogas.append({
                    "type": "conjunction",
                    "planets": [p1, p2],
                    "sign": positions[p1]["sign"],
                    "significance": f"{p1} and {p2} conjoined in {positions[p1]['sign']}"
                })

            # Check exchange (parivartana)
            p1_sign = positions[p1]["sign"]
            p2_sign = positions[p2]["sign"]
            p1_sign_lord = get_sign_lord(p1_sign)
            p2_sign_lord = get_sign_lord(p2_sign)

            if p1_sign_lord == p2 and p2_sign_lord == p1:
                yogas.append({
                    "type": "exchange",
                    "planets": [p1, p2],
                    "signs": [p1_sign, p2_sign],
                    "significance": f"{p1} in {p1_sign} exchanges with {p2} in {p2_sign}"
                })

    # Neecha Bhanga Raja Yoga (debilitation cancelled)
    for planet, data in positions.items():
        if "error" in data:
            continue
        if data.get("dignity") == "debilitated":
            # Check if dispositor is exalted or conjunct exalted planet
            sign_lord = get_sign_lord(data["sign"])
            if sign_lord in positions:
                dispositor = positions[sign_lord]
                if dispositor.get("dignity") == "exalted":
                    yogas.append({
                        "type": "neecha_bhanga_raja_yoga",
                        "planet": planet,
                        "dispositor": sign_lord,
                        "significance": f"{planet} debilitation cancelled by {sign_lord} exalted in {dispositor['sign']}"
                    })

    return yogas


def get_sign_lord(sign: str) -> str:
    """Get the ruling planet of a zodiac sign."""
    lords = {
        "Aries": "Mars", "Taurus": "Venus", "Gemini": "Mercury",
        "Cancer": "Moon", "Leo": "Sun", "Virgo": "Mercury",
        "Libra": "Venus", "Scorpio": "Mars", "Sagittarius": "Jupiter",
        "Capricorn": "Saturn", "Aquarius": "Saturn", "Pisces": "Jupiter"
    }
    return lords.get(sign, "Unknown")


def calculate_houses(year: int, month: int, day: int, hour: int = 12, minute: int = 0, latitude: float = 33.68, longitude: float = 1.02) -> Dict:
    """
    Calculate house cusps using Equal House system from Ascendant.
    Falls back to Placidus if swisseph is available.
    latitude/longitude: El Bayadh, Algeria (33.68°N, 1.02°E)
    """
    t = ts.utc(year, month, day, hour, minute)

    ayanamsa = get_ayanamsa(year + (month - 1) / 12.0 + (day - 1) / 365.25)

    # Sidereal Ascendant (Lahiri) via the verified pure-Python Placidus
    # calculator in backend.houses (no pyswisseph dependency required).
    from .houses import calculate_houses_placidus, get_sign_from_degree

    placidus = calculate_houses_placidus(
        year, month, day, hour, minute, latitude, longitude
    )
    sidereal_asc = placidus["asc"]  # 0-360 sidereal

    signs = [
        "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
        "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
    ]
    asc_sign, asc_deg = get_sign_from_degree(sidereal_asc)

    # Whole Sign houses: each sign = one house, 1st house = ASC sign.
    asc_idx = signs.index(asc_sign)
    asc_sign_start = (asc_idx * 30) % 360
    houses: Dict = {}
    for i in range(12):
        cusp = (asc_sign_start + i * 30) % 360
        csign, cdeg = get_sign_from_degree(cusp)
        houses[f"house_{i + 1}"] = {
            "cusp_degree": round(cusp, 2),
            "sign": csign,
            "degree": round(cdeg, 2),
        }

    houses["ascendant"] = {
        "lagna": asc_sign,
        "sign": asc_sign,
        "degree": round(asc_deg, 2),
        "cusp_degree": round(sidereal_asc, 2),
        "house": 1,
    }
    houses["mc"] = {
        "sign": get_sign_from_degree(placidus["mc"])[0],
        "cusp_degree": round(placidus["mc"], 2),
    }
    houses["system"] = "Whole Sign"
    houses["lagna"] = asc_sign
    houses["ayanamsa"] = round(ayanamsa, 4)
    return houses


def calculate_full_chart(name: str, year: int, month: int, day: int, hour: int = 12, minute: int = 0, latitude: float = 33.68, longitude: float = 1.02) -> Dict:
    """Calculate complete natal chart with all components."""
    # Get planetary positions
    positions = calculate_planetary_positions(year, month, day, hour, minute)

    # Calculate aspects
    aspects = calculate_aspects(positions)

    # Detect yogas
    yogas = detect_yogas(positions)

    # Calculate houses (always, since we have birth times)
    houses = calculate_houses(year, month, day, hour, minute, latitude, longitude)

    # Surface key angles at top level for easy frontend access
    asc_data = houses.get("ascendant", {})
    mc_data = houses.get("mc", {})

    # Calculate IC (Imum Coeli — opposite MC)
    mc_cusp = mc_data.get("cusp_degree", 0)
    ic_cusp = (mc_cusp + 180) % 360
    ic_sign, ic_deg = get_sign(ic_cusp) if 'get_sign' in dir() else ("Unknown", 0)
    # Use the module-level get_sign
    from engine import get_sign as _get_sign
    ic_sign, ic_deg = _get_sign(ic_cusp)

    # Calculate DSC (Descendant — opposite ASC)
    asc_cusp = asc_data.get("cusp_degree", 0)
    dsc_cusp = (asc_cusp + 180) % 360
    dsc_sign, dsc_deg = _get_sign(dsc_cusp)

    # Build chart summary
    chart = {
        "name": name,
        "birth": {
            "year": year,
            "month": month,
            "day": day,
            "hour": hour,
            "minute": minute,
            "location": {"latitude": latitude, "longitude": longitude},
        },
        "planets": positions,
        "aspects": aspects,
        "yogas": yogas,
        "houses": houses,
        # Top-level shortcuts for frontend
        "ascendant": {
            "sign": asc_data.get("sign", "Unknown"),
            "degree": asc_data.get("degree", 0),
            "cusp_degree": asc_data.get("cusp_degree", 0),
            "nakshatra": "",
            "pada": 0,
        },
        "mc": {
            "sign": mc_data.get("sign", "Unknown"),
            "cusp_degree": mc_data.get("cusp_degree", 0),
            "degree": mc_data.get("cusp_degree", 0) % 30,
        },
        "ic": {
            "sign": ic_sign,
            "cusp_degree": round(ic_cusp, 2),
            "degree": round(ic_deg, 2),
        },
        "dsc": {
            "sign": dsc_sign,
            "cusp_degree": round(dsc_cusp, 2),
            "degree": round(dsc_deg, 2),
        },
    }

    # Enrich ASC with nakshatra
    asc_sidereal = asc_data.get("cusp_degree", 0)
    asc_nak = get_nakshatra(asc_sidereal)
    chart["ascendant"]["nakshatra"] = asc_nak["name"]
    chart["ascendant"]["pada"] = asc_nak["pada"]

    return chart


def calculate_transits(
    natal_positions: Dict,
    target_year: int,
    target_month: int,
    target_day: int,
    natal_asc: float = 0.0,
    natal_asc_sign: str = "Gemini",
) -> Dict:
    """
    Calculate transits for a target date against natal chart positions.
    
    Parameters:
        natal_positions: dict of natal planetary positions (from calculate_planetary_positions)
        target_year, target_month, target_day: date to calculate transits for
        natal_asc: natal ascendant sidereal degree (for house placement)
        natal_asc_sign: natal ascendant sign name (for Whole Sign house mapping)
    
    Returns:
        dict with transit_positions, transit_aspects, and summary
    """
    # Calculate transit positions for the target date
    transit_positions = calculate_planetary_positions(
        target_year, target_month, target_day, hour=12, minute=0
    )
    
    # Calculate transits for nodes too (use same method as natal)
    # Rahu/Ketu for transit date
    try:
        t = ts.utc(target_year, target_month, target_day, 12, 0)
        t_jd = t.tt
        T = (t_jd - 2451545.0) / 36525.0
        rahu_tropical = (125.0445 - 1934.1362 * T) % 360
        ketu_tropical = (rahu_tropical + 180) % 360
        rahu_sidereal = tropical_to_sidereal(rahu_tropical, target_year)
        ketu_sidereal = tropical_to_sidereal(ketu_tropical, target_year)
        
        transit_positions["Rahu"] = {
            "tropical": round(rahu_tropical, 2),
            "sidereal": round(rahu_sidereal, 2),
            "sign": get_sign(rahu_sidereal)[0],
            "degree": round(get_sign(rahu_sidereal)[1], 2),
        }
        transit_positions["Ketu"] = {
            "tropical": round(ketu_tropical, 2),
            "sidereal": round(ketu_sidereal, 2),
            "sign": get_sign(ketu_sidereal)[0],
            "degree": round(get_sign(ketu_sidereal)[1], 2),
        }
    except Exception:
        pass
    
    # Compute aspects between transiting and natal planets
    transit_aspects = []
    
    # Aspect definitions with orbs
    aspect_defs = [
        {"name": "conjunction", "angle": 0, "orb": 8, "nature": "strong", "symbol": "Conj"},
        {"name": "opposition", "angle": 180, "orb": 8, "nature": "challenging", "symbol": "Opp"},
        {"name": "trine", "angle": 120, "orb": 8, "nature": "harmonious", "symbol": "Trine"},
        {"name": "square", "angle": 90, "orb": 8, "nature": "challenging", "symbol": "Square"},
        {"name": "sextile", "angle": 60, "orb": 6, "nature": "harmonious", "symbol": "Sextile"},
    ]
    
    # Slow planets (Saturn, Jupiter, Uranus, Neptune, Rahu, Ketu) for major transits
    slow_planets = ["Saturn", "Jupiter", "Uranus", "Neptune", "Rahu", "Ketu"]
    # Fast planets (Sun, Moon, Mercury, Venus, Mars) for minor transits
    fast_planets = ["Sun", "Moon", "Mercury", "Venus", "Mars"]
    
    for t_planet, t_data in transit_positions.items():
        if "error" in t_data:
            continue
        t_lon = t_data["sidereal"]
        
        for n_planet, n_data in natal_positions.items():
            if "error" in n_data:
                continue
            if t_planet == n_planet:
                continue  # Skip same planet
            
            n_lon = n_data["sidereal"]
            diff = abs(t_lon - n_lon)
            if diff > 180:
                diff = 360 - diff
            
            for asp in aspect_defs:
                if abs(diff - asp["angle"]) <= asp["orb"]:
                    exactness = abs(asp["angle"] - diff)
                    
                    # Determine if this is a major or minor transit
                    is_major = t_planet in slow_planets
                    
                    # Calculate transit house (Whole Sign from natal ASC)
                    if natal_asc > 0 or natal_asc_sign != "Unknown":
                        signs_list = [
                            "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
                            "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
                        ]
                        asc_idx = signs_list.index(natal_asc_sign)
                        asc_sign_start = (asc_idx * 30) % 360
                        transit_house = int(((t_lon - asc_sign_start) % 360) / 30) + 1
                        natal_house = int(((n_lon - asc_sign_start) % 360) / 30) + 1
                    else:
                        transit_house = None
                        natal_house = None
                    
                    transit_aspects.append({
                        "transit_planet": t_planet,
                        "natal_planet": n_planet,
                        "aspect_type": asp["name"],
                        "symbol": asp["symbol"],
                        "angle": round(diff, 2),
                        "exactness": round(exactness, 2),
                        "nature": asp["nature"],
                        "is_major": is_major,
                        "transit_sign": t_data["sign"],
                        "natal_sign": n_data["sign"],
                        "transit_house": transit_house,
                        "natal_house": natal_house,
                        "interpretation": _transit_interpretation(
                            t_planet, n_planet, asp["name"], is_major
                        ),
                    })
    
    # Sort by exactness (closest aspects first)
    transit_aspects.sort(key=lambda x: x["exactness"])
    
    # Build summary
    summary = {
        "major_transits": [a for a in transit_aspects if a["is_major"] and a["exactness"] < 5],
        "significant_transits": [a for a in transit_aspects if a["exactness"] < 3],
        "active_transits": [a for a in transit_aspects if a["exactness"] < 8],
    }
    
    return {
        "date": f"{target_year}-{target_month:02d}-{target_day:02d}",
        "transit_positions": transit_positions,
        "transit_aspects": transit_aspects,
        "summary": summary,
    }


def _transit_interpretation(t_planet: str, n_planet: str, aspect_name: str, is_major: bool) -> str:
    """Generate interpretation for a transit-natal aspect."""
    # Core meanings
    t_meanings = {
        "Saturn": "discipline, restriction, responsibility",
        "Jupiter": "expansion, wisdom, opportunity",
        "Uranus": "breakthrough, change, liberation",
        "Neptune": "spirituality, illusion, dissolution",
        "Rahu": "karmic growth, obsession, new direction",
        "Ketu": "release, detachment, past-life patterns",
        "Sun": "identity, vitality, ego",
        "Moon": "emotions, intuition, nurturing",
        "Mercury": "communication, intellect, learning",
        "Venus": "love, beauty, harmony",
        "Mars": "action, energy, assertion",
    }
    
    asp_meanings = {
        "conjunction": "intensifies, fuses, activates",
        "opposition": "confronts, balances, polarizes",
        "trine": "flows, supports, eases",
        "square": "tests, creates tension, motivates",
        "sextile": "opportunizes, encourages, gently activates",
    }
    
    t = t_meanings.get(t_planet, t_planet)
    a = asp_meanings.get(aspect_name, aspect_name)
    n = n_planet
    
    level = "Major" if is_major else "Minor"
    return f"Transit {t_planet} {aspect_name} natal {n} — {t}, {a} {n} themes. [{level} transit]"


# ============== MONTHLY TRANSIT CALCULATOR ==============


def calculate_monthly_transits(
    natal_positions: Dict,
    year: int,
    month: int,
    natal_asc: float = 0.0,
    natal_asc_sign: str = "Gemini",
) -> List[Dict]:
    """
    Calculate transits for each day of a month.
    Returns list of daily transit summaries.
    """
    # Determine days in month
    import calendar
    days_in_month = calendar.monthrange(year, month)[1]
    
    daily_transits = []
    for day in range(1, days_in_month + 1):
        transit_data = calculate_transits(
            natal_positions, year, month, day,
            natal_asc, natal_asc_sign
        )
        # Filter to only significant aspects (orb < 3°)
        significant = [a for a in transit_data["transit_aspects"] if a["exactness"] < 3]
        if significant:
            daily_transits.append({
                "date": transit_data["date"],
                "significant_aspects": significant,
                "fast_transits": [a for a in significant if not a["is_major"]],
            })
    
    return daily_transits


def generate_transit_forecast(
    natal_positions: Dict,
    natal_asc: float = 0.0,
    natal_asc_sign: str = "Gemini",
    start_year: int = 2026,
    start_month: int = 8,
    end_year: int = 2027,
    end_month: int = 12,
) -> Dict:
    """
    Generate a month-by-month transit forecast for a date range.
    
    Returns dict with:
      - key_events: all transit aspects where orb < 3° (exact hits)
      - monthly_summary: per-month breakdown
      - major_highlights: slow planet transits with orb < 5°
    """
    all_events = []
    monthly = []
    
    year = start_year
    month = start_month
    
    while (year, month) <= (end_year, end_month):
        import calendar
        days_in_month = calendar.monthrange(year, month)[1]
        
        month_events = []
        for day in range(1, days_in_month + 1):
            t = calculate_transits(
                natal_positions, year, month, day,
                natal_asc, natal_asc_sign
            )
            for asp in t["transit_aspects"]:
                if asp["exactness"] < 3:  # Within 3° of exact
                    asp_event = {**asp, "date": f"{year}-{month:02d}-{day:02d}"}
                    month_events.append(asp_event)
                    all_events.append(asp_event)
        
        if month_events:
            monthly.append({
                "year": year,
                "month": month,
                "events": month_events,
                "major_transits": [e for e in month_events if e["is_major"]],
                "minor_transits": [e for e in month_events if not e["is_major"]],
            })
        
        # Advance month
        month += 1
        if month > 12:
            month = 1
            year += 1
    
    # Deduplicate: keep only first/last date for each transit pair within a window
    major_highlights = []
    seen = set()
    for e in all_events:
        if e["is_major"] and e["exactness"] < 1.0:
            key = (e["transit_planet"], e["natal_planet"], e["aspect_type"])
            if key not in seen:
                seen.add(key)
                major_highlights.append(e)
    
    return {
        "key_events": all_events,
        "monthly_summary": monthly,
        "major_highlights": major_highlights,
        "total_events": len(all_events),
    }


# ============== FAMILY MEMBER DATA ==============

FAMILY_MEMBERS = {
    "Kamel": {
        "birth": {"year": 1996, "month": 3, "day": 6, "hour": 14, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Son (Subject)",
    },
    "Kheireddine": {
        "birth": {"year": 1992, "month": 10, "day": 4, "hour": 18, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Son (Brother)",
    },
    "Ikram": {
        "birth": {"year": 1998, "month": 9, "day": 8, "hour": 8, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Daughter (Sister)",
    },
    "Ghofran": {
        "birth": {"year": 2024, "month": 9, "day": 27, "hour": 5, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Daughter (Father + Oumkeltoum)",
    },
    "Zohra": {
        "birth": {"year": 1972, "month": 12, "day": 1, "hour": 12, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Mother",
    },
    "Father": {
        "birth": {"year": 1961, "month": 3, "day": 31, "hour": 12, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Father",
    },
    "Oumkeltoum": {
        "birth": {"year": 1994, "month": 8, "day": 8, "hour": 12, "minute": 0},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Step-mother",
    },
    "Sara": {
        "birth": {"year": 2004, "month": 5, "day": 24, "hour": 6, "minute": 30},
        "location": {"latitude": 33.68, "longitude": 1.02},
        "role": "Oumkeltoum's sister",
    },
}


def calculate_family_charts() -> Dict:
    """Calculate charts for all family members."""
    charts = {}
    for name, data in FAMILY_MEMBERS.items():
        charts[name] = calculate_full_chart(
            name=name,
            year=data["birth"]["year"],
            month=data["birth"]["month"],
            day=data["birth"]["day"],
            hour=data["birth"]["hour"],
            minute=data["birth"]["minute"],
            latitude=data["location"]["latitude"],
            longitude=data["location"]["longitude"],
        )
        charts[name]["role"] = data["role"]
    return charts


if __name__ == "__main__":
    print("Testing Family Astrology Engine...")
    print("=" * 50)

    # Test Kamel's chart
    kamel = calculate_full_chart("Kamel", 1996, 3, 6, 14, 0)
    print(f"\nKamel's Chart:")
    for planet, data in kamel["planets"].items():
        if "error" not in data:
            print(f"  {planet:10} {data['sign']:12} {data['degree']:5.1f}° {data['nakshatra']:20} Pada {data['pada']} ({data['dignity']})")

    print(f"\nAspects: {len(kamel['aspects'])}")
    for asp in kamel["aspects"][:5]:
        print(f"  {asp['planet1']}-{asp['planet2']}: {asp['type']} ({asp.get('angle', '?')}°)")

    print(f"\nYogas: {len(kamel['yogas'])}")
    for yoga in kamel["yogas"][:5]:
        print(f"  {yoga['type']}: {yoga.get('significance', '')}")