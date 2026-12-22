"""Psychrometrics for the SiteHeat logger. Pure Python, no dependencies.

Units everywhere: temperature in deg C, relative humidity in percent (0-100),
pressure and vapour pressure in hPa, altitude in metres.

Sources (see ../DESIGN.md section 9 for full references and what was opened):
  [WMO8]  WMO-No. 8, Guide to Instruments and Methods of Observation,
          Volume I, Chapter 4 (humidity), Annex 4.B: saturation vapour
          pressure over water and the psychrometer formula for the
          Assmann (ventilated) psychrometer.
  [STULL] Stull R. (2011) Wet-bulb temperature from relative humidity and air
          temperature. J. Appl. Meteorol. Climatol. 50, 2267-2269.
"""

import math

STANDARD_PRESSURE_HPA = 1013.25


def saturation_vapour_pressure(t_c):
    """Saturation vapour pressure over liquid water, hPa. [WMO8] Annex 4.B.

    e_w(t) = 6.112 * exp(17.62 * t / (243.12 + t)),  valid -45 to +60 deg C.
    (Pure-phase value; the pressure enhancement factor, about 1.004 near
    1000 hPa, is left out because it cancels in relative-humidity ratios.)
    """
    return 6.112 * math.exp(17.62 * t_c / (243.12 + t_c))


def vapour_pressure(t_air_c, rh_percent):
    """Actual vapour pressure, hPa, from air temperature and RH."""
    _check_rh(rh_percent)
    return rh_percent / 100.0 * saturation_vapour_pressure(t_air_c)


def dew_point(t_air_c, rh_percent):
    """Dew-point temperature, deg C (inverse of the Magnus form above)."""
    _check_rh(rh_percent)
    if rh_percent <= 0.0:
        raise ValueError("dew point is undefined at 0 % RH")
    e = vapour_pressure(t_air_c, rh_percent)
    x = math.log(e / 6.112)
    return 243.12 * x / (17.62 - x)


def pressure_at_altitude(altitude_m):
    """Station pressure of the ICAO standard atmosphere, hPa.

    Used only when the site has no barometer. Weather moves real pressure by
    about +/-10 hPa around this value, which moves the wet-bulb temperature by
    less than 0.05 deg C, so the standard atmosphere is good enough here.
    """
    return STANDARD_PRESSURE_HPA * (1.0 - 2.25577e-5 * altitude_m) ** 5.25588


def psychrometer_coefficient(t_wet_c):
    """Psychrometer coefficient A (per K) for the ventilated Assmann type.

    [WMO8] Annex 4.B: e = e_w(Tw) - 6.53e-4 * (1 + 0.000944 * Tw) * p * (T - Tw)
    """
    return 6.53e-4 * (1.0 + 0.000944 * t_wet_c)


def psychrometric_wet_bulb(t_air_c, rh_percent, pressure_hpa=STANDARD_PRESSURE_HPA):
    """Psychrometric (ventilated, shaded) wet-bulb temperature, deg C.

    Solves the psychrometer formula of [WMO8] for Tw by bisection:
        e = e_w(Tw) - A(Tw) * p * (T - Tw)
    The left side is known from T and RH. The function
        f(Tw) = e_w(Tw) - A(Tw) * p * (T - Tw) - e
    rises monotonically with Tw and is >= 0 at Tw = T, so bisection is safe.
    """
    _check_rh(rh_percent)
    e = vapour_pressure(t_air_c, rh_percent)

    def f(tw):
        return (saturation_vapour_pressure(tw)
                - psychrometer_coefficient(tw) * pressure_hpa * (t_air_c - tw)
                - e)

    hi = t_air_c
    lo = t_air_c - 60.0
    if f(hi) <= 0.0:          # saturated (or sensor reads above 100 %)
        return t_air_c
    for _ in range(60):       # 60 halvings of 60 K: far below 1e-9 K
        mid = 0.5 * (lo + hi)
        if f(mid) > 0.0:
            hi = mid
        else:
            lo = mid
    return 0.5 * (lo + hi)


def wet_bulb_stull(t_air_c, rh_percent):
    """Stull (2011) empirical wet-bulb temperature, deg C. [STULL] eq. 1.

    Valid at 1013.25 hPa for RH 5-99 % and T -20 to +50 deg C. Used here only
    as an independent cross-check of psychrometric_wet_bulb().
    """
    _check_rh(rh_percent)
    rh = rh_percent
    return (t_air_c * math.atan(0.151977 * math.sqrt(rh + 8.313659))
            + math.atan(t_air_c + rh)
            - math.atan(rh - 1.676331)
            + 0.00391838 * rh ** 1.5 * math.atan(0.023101 * rh)
            - 4.686035)


def _check_rh(rh_percent):
    if not (0.0 <= rh_percent <= 100.0):
        raise ValueError("relative humidity must be 0-100 %%, got %r" % (rh_percent,))
