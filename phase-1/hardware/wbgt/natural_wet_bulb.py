"""Natural wet-bulb temperature estimated from what the logger measures.

The logger has no wetted wick, so natural wet-bulb temperature (Tnwb) is NOT
measured. It is estimated with the empirical method of

  [BP99] Bernard T.E., Pourmoghani M. (1999) Prediction of workplace wet bulb
         global temperature. Appl. Occup. Environ. Hyg. 14(2), 126-134,

in the form reproduced by

  [LK12] Lemke B., Kjellstrom T. (2012) Calculating workplace WBGT from
         meteorological data: a tool for climate change assessment.
         Industrial Health 50, 267-278 (open access).

Inputs: air temperature Ta, psychrometric wet-bulb Tpwb (from Ta, RH and
pressure, see psychro.py), 150 mm globe temperature Tg, air speed v.

  No radiant load (Tg - Ta < 4 deg C):
      Tnwb = Ta - C * (Ta - Tpwb)
      C = 0.85                        v < 0.03 m/s
      C = 0.96 + 0.069 * log10(v)     0.03 <= v <= 3 m/s
      C = 1.0                         v > 3 m/s

  Radiant load (Tg - Ta >= 4 deg C):
      Tnwb = Tpwb + 0.25 * (Tg - Ta) + e
      e = 1.1                         v < 0.1 m/s
      e = 0.10 / v**1.1 - 0.2         0.1 <= v <= 1 m/s
      e = -0.1                        v > 1 m/s

Known limits (stated in DESIGN.md): the two branches do not meet exactly at
Tg - Ta = 4 deg C (a step of up to about 0.5 deg C in Tnwb), the method was
fitted to workplace data, and it needs an air speed.
"""

import math

RADIANT_THRESHOLD_C = 4.0


def natural_wet_bulb(t_air_c, t_pwb_c, t_globe150_c, air_speed_ms):
    """Estimated natural wet-bulb temperature, deg C. [BP99] via [LK12]."""
    if air_speed_ms < 0.0:
        raise ValueError("air speed cannot be negative")
    if t_pwb_c > t_air_c + 1e-9:
        raise ValueError("psychrometric wet-bulb cannot exceed air temperature")
    v = air_speed_ms
    if t_globe150_c - t_air_c < RADIANT_THRESHOLD_C:
        if v < 0.03:
            c = 0.85
        elif v <= 3.0:
            c = 0.96 + 0.069 * math.log10(v)
        else:
            c = 1.0
        return t_air_c - c * (t_air_c - t_pwb_c)
    if v < 0.1:
        e = 1.1
    elif v <= 1.0:
        e = 0.10 / v ** 1.1 - 0.2
    else:
        e = -0.1
    return t_pwb_c + 0.25 * (t_globe150_c - t_air_c) + e
