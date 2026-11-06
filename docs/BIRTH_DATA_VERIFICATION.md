# Family Birth Data — Verification Checklist

> **Last updated:** 2026-11-06
> **Engine:** skyfield + de421.bsp + Lahiri ayanamsa (Version B)

## What's Already Verified ✅

| Member | Date | Time | ASC (sidereal) | Moon Nakshatra |
|--------|------|------|-----------------|----------------|
| Kamel | 1996-03-06 | 14:00 CET | Gemini 21° | Uttara Phalguni (Sun) |
| Kheireddine | 1992-10-04 | 18:00 CET | Pisces 6° | Uttara Ashadha (Sun) |
| Ikram | 1998-09-08 | 08:00 CET | Virgo 9° | — |
| Ghofran | 2024-09-27 | 05:00 CET | Leo 17° | — |
| Sara | 2004-05-24 | 06:30 CET | Taurus 19° | — |

## Needs Verification ⚠️ (using 12:00 noon default)

### Zohra (Mother) — b. 1972-12-01
- **Date confirmed:** December 1, 1972
- **Time needed:** Any estimate helps (morning / afternoon / evening / exact)
- **Current ASC with noon:** Capricorn 19° (likely inaccurate — ASC changes ~15°/hour)
- **What's certain regardless:** Sun in Scorpio, Moon position, all planetary placements
- **Why it matters:** Mother chart is foundational for family synastry patterns

**Questions to ask:**
1. Do you know if she was born in the morning, afternoon, or evening?
2. Does she have a birth certificate with a time?
3. Any family stories about the time of day? ("born before Fajr", "born after lunch", etc.)

### Father — b. 1961-03-31
- **Date ASSUMED March 31, 1961 (not confirmed — see DATA_COLLECTION_GUIDE)**
- **Time needed:** Any estimate
- **Current ASC with noon:** Gemini 17° (likely inaccurate)
- **What's certain:** Sun in Aries, all planetary positions
- **Why it matters:** Father chart needed for family karmic patterns and father-wound analysis

**Questions to ask:**
1. Morning, afternoon, or evening?
2. Birth certificate available?
3. Any family recollections?

### Oumkeltoum (Step-mother) — b. 1994-08-08
- **Date CONFIRMED August 8, 1994 (2026-11-06) — Aug 4 vs Aug 8 conflict RESOLVED; Aug 4 retired**
- **Time needed:** Any estimate
- **Current ASC with noon:** Libra 4° (likely inaccurate — ASC changes ~15°/hour)
- **What's certain:** Sun in Cancer (21°53'), Moon in Leo (5°49' Magha), all planetary positions
- **Why it matters:** Step-mother dynamics affect family synastry

**Questions to ask:**
1. Morning, afternoon, or evening?
2. Birth certificate?
3. Any family stories?

## How to Update the Data

Once you have verified times, update `backend/engine.py` in the `FAMILY_MEMBERS` dict:

```python
"Zohra": {
    "birth": {"year": 1972, "month": 12, "day": 1, "hour": HH, "minute": MM},
    ...
}
```

Then regenerate all JSON files:
```bash
python -m backend.generate
```

## Why Noon Default is Reasonable

Using 12:00 noon as a placeholder is a standard astrological practice when birth time is unknown:
- It's the midpoint of the day, minimizing maximum error
- Planetary positions (Sun, Moon, Mercury, etc.) are accurate to within ~0.5°
- Dasha timing is accurate (depends on Moon, not time)
- Only ASC/house cusps are affected
- The engine produces a valid chart that can be refined later

## Impact of Time Uncertainty

For each hour the actual time differs from noon:
- ASC shifts ~12-15° (roughly half a sign)
- House cusps shift proportionally
- Planetary house placements may change
- Yogas involving house lords may change

This is why verifying even an approximate time range (morning vs evening) is valuable — it narrows the ASC to a ~180° range instead of the full 360°.
