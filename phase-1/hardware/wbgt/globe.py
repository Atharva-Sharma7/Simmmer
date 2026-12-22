"""Black-globe thermometry: mean radiant temperature and the small-globe correction.

The SiteHeat logger uses a 40 mm matt-black table-tennis ball, not the 150 mm
globe that ISO 7243 specifies. A small globe loses more heat by convection, so
in a radiant field it reads closer to air temperature than a 150 mm globe
would. This module converts the small-globe reading to the temperature a
standard 150 mm globe would show in the same place.

Method (ISO 7726 globe heat balance, as reproduced in the open literature;
see ../DESIGN.md section 4 and 9):

    emissivity * sigma * (Tmrt^4 - Tg^4) = h_c * (Tg - Ta)        (kelvin)

    natural convection  h_c = 1.4 * (|Tg - Ta| / D) ** 0.25       W/m2K
    forced convection   h_c = 6.3 * v ** 0.6 / D ** 0.4           W/m2K

    and the larger of the two coefficients applies.

Step 1: solve the balance of the small globe for Tmrt.
Step 2: solve the balance of a 150 mm globe for its Tg at the same Tmrt, Ta, v.

Units: deg C, m/s, metres.
"""

import math

SIGMA = 5.67e-8            # Stefan-Boltzmann constant, W/m2K4 (value used in ISO 7726 coefficients)
STANDARD_DIAMETER_M = 0.150
TABLE_TENNIS_DIAMETER_M = 0.040
DEFAULT_EMISSIVITY = 0.95  # matt black paint, as assumed for the ISO standard globe
KELVIN = 273.15


def convective_coefficient(t_globe_c, t_air_c, air_speed_ms, diameter_m):
    """Convective heat-transfer coefficient of a globe, W/m2K (ISO 7726)."""
    _check(air_speed_ms, diameter_m)
    h_natural = 1.4 * (abs(t_globe_c - t_air_c) / diameter_m) ** 0.25
    h_forced = 6.3 * air_speed_ms ** 0.6 / diameter_m ** 0.4
    return max(h_natural, h_forced)


def mean_radiant_temperature(t_globe_c, t_air_c, air_speed_ms,
                             diameter_m=STANDARD_DIAMETER_M,
                             emissivity=DEFAULT_EMISSIVITY):
    """Mean radiant temperature, deg C, from a globe of any diameter."""
    h_c = convective_coefficient(t_globe_c, t_air_c, air_speed_ms, diameter_m)
    tg_k = t_globe_c + KELVIN
    fourth = tg_k ** 4 + h_c * (t_globe_c - t_air_c) / (emissivity * SIGMA)
    if fourth <= 0.0:
        raise ValueError("inputs give a non-physical mean radiant temperature")
    return fourth ** 0.25 - KELVIN


def globe_temperature(t_mrt_c, t_air_c, air_speed_ms,
                      diameter_m=STANDARD_DIAMETER_M,
                      emissivity=DEFAULT_EMISSIVITY):
    """Equilibrium globe temperature, deg C, for a given Tmrt (inverse problem).

    Solved by bisection: the globe temperature always lies between the air
    temperature and the mean radiant temperature.
    """
    _check(air_speed_ms, diameter_m)
    lo, hi = sorted((t_air_c, t_mrt_c))
    if hi - lo < 1e-12:
        return t_air_c
    tmrt_k4 = (t_mrt_c + KELVIN) ** 4

    def net_gain(tg):
        h_c = convective_coefficient(tg, t_air_c, air_speed_ms, diameter_m)
        return emissivity * SIGMA * (tmrt_k4 - (tg + KELVIN) ** 4) - h_c * (tg - t_air_c)

    # net_gain falls monotonically as tg rises; it is >= 0 at lo and <= 0 at hi.
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if net_gain(mid) > 0.0:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def to_standard_globe(t_globe_small_c, t_air_c, air_speed_ms,
                      diameter_m=TABLE_TENNIS_DIAMETER_M,
                      emissivity_small=DEFAULT_EMISSIVITY,
                      emissivity_standard=DEFAULT_EMISSIVITY):
    """Temperature a 150 mm globe would read, from a small-globe reading.

    This is the correction the logger applies before computing WBGT. It needs
    the air speed at the globe. The logger does not measure air speed, so the
    value passed in is the site's air-speed class (see DESIGN.md section 4.3);
    error_budget.py quantifies what a wrong class costs.
    """
    t_mrt = mean_radiant_temperature(t_globe_small_c, t_air_c, air_speed_ms,
                                     diameter_m, emissivity_small)
    return globe_temperature(t_mrt, t_air_c, air_speed_ms,
                             STANDARD_DIAMETER_M, emissivity_standard)


def to_standard_globe_linear(t_globe_small_c, t_air_c, air_speed_ms,
                             diameter_m=TABLE_TENNIS_DIAMETER_M):
    """Closed-form forced-convection approximation of to_standard_globe().

        Tg150 = Ta + (1 + 1.13 v^0.6 d^-0.4) / (1 + 2.41 v^0.6) * (Tgd - Ta)

    It follows from the forced-convection balance above when the radiation
    term is linearised with h_r = 6.3 / 1.13 = 5.58 W/m2K (2.41 = 1.13 *
    0.15^-0.4). Kept as an independent cross-check and for the firmware,
    where a closed form is cheaper than two bisections. Not valid in still
    air (v below about 0.15 m/s), where natural convection takes over.
    """
    _check(air_speed_ms, diameter_m)
    ratio = ((1.0 + 1.13 * air_speed_ms ** 0.6 * diameter_m ** -0.4)
             / (1.0 + 2.41 * air_speed_ms ** 0.6))
    return t_air_c + ratio * (t_globe_small_c - t_air_c)


def _check(air_speed_ms, diameter_m):
    if air_speed_ms < 0.0:
        raise ValueError("air speed cannot be negative")
    if diameter_m <= 0.0:
        raise ValueError("globe diameter must be positive")
