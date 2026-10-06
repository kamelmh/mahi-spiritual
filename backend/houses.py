"""
Placidus House System Calculator
================================
Calculate house cusps using Placidus division.
Works without external astrology libraries — pure astronomical math.
"""

import math
from datetime import datetime, timezone, timedelta
from typing import Dict, Tuple, Optional


# Constants
EARTH_OBLIQUITY_2000 = 23.4393  # degrees
DEG_TO_RAD = math.pi / 180
RAD_TO_DEG = 180 / math.pi


def get_julian_day(year: int, month: int, day: int, hour: float = 12.0) -> float:
    """Calculate Julian Day Number."""
    if month <= 2:
        year -= 1
        month += 12
    A = int(year / 100)
    B = 2 - A + int(A / 4)
    jd = int(365.25 * (year + 4716)) + int(30.6001 * (month + 1)) + day + hour / 24.0 + B - 1524.5
    return jd


def get_obliquity(jd: float) -> float:
    """Calculate obliquity of the ecliptic for a given Julian Day."""
    T = (jd - 2451545.0) / 36525.0
    obliquity = 23.4392911 - 0.0130042 * T - 0.00000164 * T**2 + 0.000000503 * T**3
    return obliquity


def get_local_sidereal_time(year: int, month: int, day: int, hour: float, longitude: float) -> float:
    """
    Calculate Local Sidereal Time (LST) in degrees.
    longitude: in degrees (East positive, West negative)
    """
    jd0 = get_julian_day(year, month, day, 0.0)
    T0 = (jd0 - 2451545.0) / 36525.0

    # Greenwich Mean Sidereal Time at 0h UT
    gmst0 = 280.46061837 + 360.98564736629 * (jd0 - 2451545.0) + 0.000387933 * T0**2 - T0**3 / 38710000.0
    gmst0 = gmst0 % 360

    # Add hour fraction using sidereal rate (1.00273790935 revolutions per solar day)
    gmst = (gmst0 + hour * 15.04106864) % 360

    # Local Sidereal Time
    lst = (gmst + longitude) % 360
    return lst


def get_ascendant(lst: float, obliquity: float, latitude: float) -> float:
    """
    Calculate Ascendant (Rising Sign cusp) from LST.
    lst: Local Sidereal Time in degrees
    obliquity: obliquity of ecliptic in degrees
    latitude: geographic latitude in degrees
    Returns: Ascendant degree in ecliptic (sidereal = tropical - ayanamsa)
    """
    lst_rad = lst * DEG_TO_RAD
    obl_rad = obliquity * DEG_TO_RAD
    lat_rad = latitude * DEG_TO_RAD

    # Calculate MC (Midheaven)
    mc = math.atan2(math.sin(lst_rad), math.cos(lst_rad) * math.cos(obl_rad) - math.tan(0) * math.sin(obl_rad))
    mc_deg = mc * RAD_TO_DEG % 360

    # Ascendant formula (Placidus / Meeus corrected)
    # y = cos(RAMC), x = -(sin(obl)*tan(lat) + cos(obl)*sin(RAMC))
    y = math.cos(lst_rad)
    x = -math.sin(obl_rad) * math.tan(lat_rad) - math.cos(obl_rad) * math.sin(lst_rad)
    asc = math.atan2(y, x) * RAD_TO_DEG % 360

    return asc


def get_mc(lst: float, obliquity: float) -> float:
    """Calculate Midheaven (MC) cusp."""
    lst_rad = lst * DEG_TO_RAD
    obl_rad = obliquity * DEG_TO_RAD

    mc = math.atan2(math.sin(lst_rad), math.cos(lst_rad) * math.cos(obl_rad))
    mc_deg = mc * RAD_TO_DEG % 360
    return mc_deg


def ecliptic_to_ra(ecliptic_lon: float, obliquity: float) -> float:
    """Convert ecliptic longitude to right ascension (degrees)."""
    lam = ecliptic_lon * DEG_TO_RAD
    eps = obliquity * DEG_TO_RAD
    ra = math.atan2(math.cos(eps) * math.sin(lam), math.cos(lam)) * RAD_TO_DEG
    return ra % 360


def ra_to_ecliptic(ra: float, obliquity: float) -> float:
    """Convert right ascension to ecliptic longitude (degrees).
    
    From tan(λ) = sin(RA) / (cos(RA)*cos(ε) - tan(0)*sin(ε))
    which simplifies to: λ = atan2(sin(RA), cos(RA)*cos(ε))
    """
    ra_rad = ra * DEG_TO_RAD
    eps = obliquity * DEG_TO_RAD
    ecl = math.atan2(math.sin(ra_rad), math.cos(ra_rad) * math.cos(eps)) * RAD_TO_DEG
    return ecl % 360


def ra_arc(ra_start: float, ra_end: float) -> float:
    """Compute forward RA arc from ra_start to ra_end (0-360 degrees)."""
    diff = (ra_end - ra_start) % 360
    return diff


def calculate_oblique_ascendant(ramc: float, obliquity: float, latitude: float, house_num: int) -> float:
    """
    Calculate house cusp using Placidus division.
    ramc: Right Ascension of MC in degrees
    obliquity: obliquity of ecliptic
    latitude: geographic latitude
    house_num: house number (1-12)
    
    Intermediate cusps use real Placidus: divide each quadrant's
    right ascension into 3 equal temporal hours, then convert
    each division point back to ecliptic longitude.
    """
    # Angular cusps
    if house_num == 10:  # MC
        return ramc % 360
    elif house_num == 4:  # IC (opposite MC)
        return (ramc + 180) % 360
    elif house_num == 1:  # ASC
        return get_ascendant(ramc, obliquity, latitude)
    elif house_num == 7:  # DC (opposite ASC)
        asc = get_ascendant(ramc, obliquity, latitude)
        return (asc + 180) % 360

    # --- Intermediate cusps: real Placidus ---
    asc = get_ascendant(ramc, obliquity, latitude)
    ic = (ramc + 180) % 360
    dc = (asc + 180) % 360

    # Convert angular cusps to RA
    ra_mc = ecliptic_to_ra(ramc, obliquity)
    ra_asc = ecliptic_to_ra(asc, obliquity)
    ra_ic = ecliptic_to_ra(ic, obliquity)
    ra_dc = ecliptic_to_ra(dc, obliquity)

    # Placidus divides each quadrant into 3 equal RA arcs
    # Q1 (MC→ASC): houses 11, 12
    # Q2 (ASC→IC): houses 2, 3
    # Q3 (IC→DC): houses 5, 6
    # Q4 (DC→MC): houses 8, 9

    if house_num == 11:
        arc = ra_arc(ra_mc, ra_asc)
        target_ra = (ra_mc + arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 12:
        arc = ra_arc(ra_mc, ra_asc)
        target_ra = (ra_mc + 2.0 * arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 2:
        arc = ra_arc(ra_asc, ra_ic)
        target_ra = (ra_asc + arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 3:
        arc = ra_arc(ra_asc, ra_ic)
        target_ra = (ra_asc + 2.0 * arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 5:
        arc = ra_arc(ra_ic, ra_dc)
        target_ra = (ra_ic + arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 6:
        arc = ra_arc(ra_ic, ra_dc)
        target_ra = (ra_ic + 2.0 * arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 8:
        arc = ra_arc(ra_dc, ra_mc)
        target_ra = (ra_dc + arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)
    elif house_num == 9:
        arc = ra_arc(ra_dc, ra_mc)
        target_ra = (ra_dc + 2.0 * arc / 3.0) % 360
        return ra_to_ecliptic(target_ra, obliquity)

    return 0


def calculate_houses_placidus(year: int, month: int, day: int, hour: int, minute: int, latitude: float, longitude: float, utc_offset: int = 1) -> Dict:
    """
    Calculate all 12 house cusps using Placidus system.
    Returns SIDEREAL cusps (tropical - Lahiri ayanamsa).

    utc_offset: hours to subtract from local time to get UT.
                Default 1 for CET (Central European Time, used in Algeria).
    """
    hour_decimal = hour + minute / 60.0
    ut_hour = hour_decimal - utc_offset  # Convert local time to UT

    # Get Local Sidereal Time (requires UT hour)
    lst = get_local_sidereal_time(year, month, day, ut_hour, longitude)

    # Get obliquity (JD in UT)
    jd = get_julian_day(year, month, day, ut_hour)
    obliquity = get_obliquity(jd)

    # Calculate all cusps (tropical)
    tropical_cusps = {}
    for house_num in range(1, 13):
        cusp_degree = calculate_oblique_ascendant(lst, obliquity, latitude, house_num)
        tropical_cusps[house_num] = cusp_degree

    # Get MC and ASC (tropical)
    tropical_mc = get_mc(lst, obliquity)
    tropical_asc = get_ascendant(lst, obliquity, latitude)

    # Convert to sidereal using Lahiri ayanamsa
    J2000_AYANAMSA = 23.8531
    RATE_PER_YEAR = 0.01397
    ayanamsa = J2000_AYANAMSA + RATE_PER_YEAR * (year - 2000.0)

    sidereal_cusps = {}
    for house_num, tropical_deg in tropical_cusps.items():
        sidereal_cusps[house_num] = (tropical_deg - ayanamsa) % 360

    sidereal_mc = (tropical_mc - ayanamsa) % 360
    sidereal_asc = (tropical_asc - ayanamsa) % 360

    return {
        "cusps": sidereal_cusps,
        "mc": sidereal_mc,
        "asc": sidereal_asc,
        "lst": lst,
        "obliquity": obliquity,
        "ayanamsa": ayanamsa,
        "tropical_asc": tropical_asc,
        "tropical_mc": tropical_mc,
    }


def get_house_for_planet(planet_degree: float, cusps: Dict) -> int:
    """
    Determine which house a planet falls in based on house cusps.
    planet_degree: sidereal degree of planet (0-360)
    cusps: dict of house cusp degrees
    """
    # Normalize planet degree
    planet_degree = planet_degree % 360

    # Sort cusps in order
    cusp_list = [(cusps[i], i) for i in range(1, 13)]
    cusp_list.sort(key=lambda x: x[0])

    # Find which house the planet falls in
    for idx in range(12):
        cusp_start = cusp_list[idx][0]
        cusp_end = cusp_list[(idx + 1) % 12][0]
        house_num = cusp_list[idx][1]

        if cusp_start < cusp_end:
            if cusp_start <= planet_degree < cusp_end:
                return house_num
        else:  # Wraps around 0°/360°
            if planet_degree >= cusp_start or planet_degree < cusp_end:
                return house_num

    return 1  # Default


def get_sign_from_degree(degree: float) -> Tuple[str, float]:
    """Get zodiac sign and position from absolute degree."""
    signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
             "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
    degree = degree % 360
    sign_idx = int(degree / 30)
    pos_in_sign = degree - (sign_idx * 30)
    return signs[sign_idx], pos_in_sign


# House themes and interpretations
HOUSE_MEANINGS = {
    1: {"name": "Self", "theme": "Identity, body, appearance, first impressions", "keyword": "Identity"},
    2: {"name": "Resources", "theme": "Money, possessions, values, self-worth", "keyword": "Values"},
    3: {"name": "Communication", "theme": "Siblings, short trips, writing, learning", "keyword": "Expression"},
    4: {"name": "Home", "theme": "Home, family, roots, emotional foundation", "keyword": "Foundation"},
    5: {"name": "Creativity", "theme": "Children, romance, creativity, pleasure", "keyword": "Joy"},
    6: {"name": "Service", "theme": "Health, daily work, routines, pets", "keyword": "Service"},
    7: {"name": "Partnerships", "theme": "Marriage, business partners, open enemies", "keyword": "Union"},
    8: {"name": "Transformation", "theme": "Death, rebirth, shared resources, occult", "keyword": "Depth"},
    9: {"name": "Wisdom", "theme": "Philosophy, higher education, travel, God", "keyword": "Truth"},
    10: {"name": "Career", "theme": "Public image, career, authority, reputation", "keyword": "Legacy"},
    11: {"name": "Community", "theme": "Friends, groups, hopes, wishes", "keyword": "Vision"},
    12: {"name": "Spirituality", "theme": "Subconscious, isolation, spirituality, enemies", "keyword": "Surrender"},
}


if __name__ == "__main__":
    print("Testing Placidus House Calculator...")

    # Test with Kamel (March 6, 1996, 14:00 CET, El Bayadh 33.68N 1.02E)
    result = calculate_houses_placidus(1996, 3, 6, 14, 0, 33.68, 1.02)
    print(f"\nKamel (March 6, 1996, 14:00):")
    print(f"  LST: {result['lst']:.2f}°")
    print(f"  MC: {result['mc']:.2f}°")
    print(f"  ASC: {result['asc']:.2f}°")

    mc_sign, mc_deg = get_sign_from_degree(result['mc'])
    asc_sign, asc_deg = get_sign_from_degree(result['asc'])
    print(f"  MC: {mc_sign} {mc_deg:.1f}°")
    print(f"  ASC: {asc_sign} {asc_deg:.1f}°")

    print(f"\n  House Cusps:")
    for house_num, cusp_deg in result['cusps'].items():
        sign, deg = get_sign_from_degree(cusp_deg)
        meaning = HOUSE_MEANINGS[house_num]
        print(f"    House {house_num:2d} ({meaning['name']:15}): {sign:12} {deg:5.1f}° ({cusp_deg:.1f}°)")