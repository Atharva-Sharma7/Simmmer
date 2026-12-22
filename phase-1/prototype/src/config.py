"""Shared settings for the SiteHeat forecast-layer backtest.

Everything that defines the experiment lives here so the scripts cannot drift
apart. Nothing in this file is tuned on the 2026 test season.
"""
from pathlib import Path

# ---------------------------------------------------------------- folders
SRC_DIR = Path(__file__).resolve().parent
PROTO_DIR = SRC_DIR.parent
RESULTS_DIR = PROTO_DIR / "results"
FIG_DIR = RESULTS_DIR / "figures"

# Raw cache lives outside OneDrive (project brief, rule 6).
DATA_DIR = Path(r"C:\Users\athar\gsc-heat-data")
GHCNH_DIR = DATA_DIR / "ghcnh"            # NOAA GHCNh parquet, one file per station-year
ISD_META_DIR = DATA_DIR / "isd" / "meta"  # ISD station list and bucket listings (evidence)
OM_DIR = DATA_DIR / "openmeteo"           # Open-Meteo Previous Runs responses (JSON)
DERIVED_DIR = DATA_DIR / "derived"        # parquet tables built from the raw cache

# ---------------------------------------------------------------- sources
GHCNH_BASE = "https://www.ncei.noaa.gov/oa/global-historical-climatology-network"
GHCNH_YEARS = (2024, 2025, 2026)
OM_URL = "https://previous-runs-api.open-meteo.com/v1/forecast"
USER_AGENT = "heat-backtest/0.1 (python-requests)"   # generic, no personal details

# ---------------------------------------------------------------- periods
PERIOD_START = "2024-01-01"
PERIOD_END = "2026-10-31"          # station-count window asked for by the team
TRAIN_START = "2024-01-01"
TRAIN_END = "2025-12-31"
TEST_START = "2026-03-01"
TEST_END = "2026-06-30"
FORECAST_START = "2024-01-01"      # forecasts pulled for this window
FORECAST_END = "2026-06-30"

IST_OFFSET_HOURS = 5.5             # India Standard Time = UTC+05:30
HOT_MONTHS = (3, 4, 5, 6)          # "hot season" used for completeness checks
LEADS = (1, 2, 3, 4, 5)

# ---------------------------------------------------------------- thresholds
HOT_DAY_TMAX_C = 40.0              # "hot day": observed Tmax >= 40 C
HI_DANGER_C = 41.0                 # NWS heat-index "Danger" class starts at 105 F = 40.6 C;
                                   # the task fixed the alert threshold at 41 C.

# ---------------------------------------------------------------- quality control
QC_T_MIN, QC_T_MAX = -40.0, 55.0   # plausible air temperature range for India, C
QC_TD_MIN, QC_TD_MAX = -50.0, 36.0 # plausible dew point range, C
QC_SPIKE_C = 8.0                   # a reading that differs by more than this from BOTH
                                   # neighbours (each within 3 h) is dropped as a spike
DAY_MIN_OBS = 8                    # a station-day needs at least this many valid readings
DAY_MIN_AFTERNOON_OBS = 2          # ... of which this many between 11:00 and 17:59 IST
STATION_MIN_HOT_COMPLETENESS = 0.85  # share of hot-season days (Mar-Jun) with a valid
                                     # daily value, required in EACH of 2024, 2025, 2026

RANDOM_SEED = 20261124

# ---------------------------------------------------------------- added for the POC run (24 Nov 2026)
# None of these were chosen by looking at the 2026 test season.
HOUR_WINDOW_MIN = 15               # an observation counts for a UTC hour if within +-15 min of it
QC_TD_ABOVE_T_TOL = 0.5            # dew point more than 0.5 C above air temperature is dropped
AFTERNOON_IST = (11, 17)           # IST clock hours 11:00-17:59 count as "afternoon"
MIN_QUALIFYING_STATIONS = 15       # if fewer stations qualify, relax the completeness share ...
RELAXED_HOT_COMPLETENESS = 0.75    # ... to this value (and say so)
STATION_DEDUP_KM = 5.0             # two qualifying records closer than this are one site: keep
                                   # the more complete one (avoids a twin leaking into "unseen")

# Open-Meteo request settings
OM_VARS = ("temperature_2m", "dew_point_2m", "relative_humidity_2m",
           "wind_speed_10m", "shortwave_radiation", "cloud_cover")
# The API default ("best_match") was checked on 24 Nov 2026 before any download: over India it
# returned no previous-day data before 19 Jan 2024, and it is not one model - it matched DWD ICON
# exactly until about 1 Oct 2025 and ECMWF IFS 9 km afterwards (IFS previous runs start 5 Oct 2025).
# A correction learned on ICON in 2024-25 cannot be tested on IFS in 2026, so one model is fixed
# for the whole run: ICON ("icon_seamless" = ICON global over India), the model whose previous-run
# archive starts earliest among those with all six variables (lead 5 from 23 Jan 2024;
# ECMWF IFS 0.25 deg starts 8 Feb 2024; JMA GSM covers Jan 2024 but has no solar radiation).
OM_MODEL = "icon_seamless"
# Jan-Feb 2026 is used by no method (training ends 2025-12-31, the test starts 2026-03-01), and
# the archive is empty before 19 Jan 2024, so neither is requested (saves free API quota).
OM_CHUNKS = (("2024-01-19", "2024-03-31"), ("2024-04-01", "2024-06-30"),
             ("2024-07-01", "2024-09-30"), ("2024-10-01", "2024-12-31"),
             ("2025-01-01", "2025-03-31"), ("2025-04-01", "2025-06-30"),
             ("2025-07-01", "2025-09-30"), ("2025-10-01", "2025-12-31"),
             ("2026-03-01", "2026-06-30"))

# ---------------------------------------------------------------- models (fixed before any test data)
LGB_PARAMS = dict(n_estimators=600, learning_rate=0.05, num_leaves=31, min_child_samples=100,
                  colsample_bytree=0.8, subsample=1.0, reg_lambda=0.0, verbose=-1)
LGB_EARLY_STOP_ROUNDS = 50
VALID_START = "2025-11-01"         # early-stopping block inside the training period
VALID_END = "2025-12-31"
N_BOOT = 1000                      # station bootstrap draws for confidence intervals
N_FOLDS_UNSEEN = 5                 # GroupKFold by station for the "unseen station" test

# "weeks, not forever"
WEEKS_K = (0, 1, 2, 3, 4, 6)
WEEKS_SHRINK_N = 10                # offset_h = sum(residual_h) / (n_h + 10)
WEEKS_SCORE_START = "2026-04-13"   # common scoring window, after the longest logger stay (6 weeks)
WEEKS_SCORE_END = "2026-06-30"
WEEKS_HEADLINE_LEAD = 2
