# SiteHeat forecast layer: proof-of-concept results

Generated 2026-11-24 by `src/09_write_results.py` from the tables in `results/tables/`. Every number below is read from those tables.

## Bottom line

- **Daily max temperature:** 2 days ahead, our corrected forecast's mean absolute error is 1.33 C against 1.58 C for the public forecast (lower; difference 0.25 C, 95% CI 0.10 to 0.44). Across 1-5 days ahead the error is reduced by 14% to 19%; the interval excludes zero at 5 of 5 leads.
- **Daily max heat index:** 2 days ahead, our corrected forecast's mean absolute error is 1.88 C against 2.36 C for the public forecast (lower; difference 0.48 C, 95% CI 0.21 to 0.79). Across 1-5 days ahead the error is reduced by 18% to 22%; the interval excludes zero at 5 of 5 leads.
- **Against the simple bias correction**, our model's error is lower in 10 of 10 lead/target cases; the 95% interval excludes zero in 7 of 10.
- **Persistence** (the observed value L days earlier), 1 day ahead: 1.28 C for Tmax and 1.76 C for HImax, against 1.27 C and 1.87 C for our forecast; 3 days ahead: persistence 1.81 / 2.40 C, ours 1.41 / 1.98 C.
- **Danger days** (HImax >= 41 C, 2 days ahead, 927 observed): public forecast caught 67% with 24% false alarms (CSI 0.55); ours caught 71% with 17% false alarms (CSI 0.62).
- **New site, no history** (station left out of training), 2 days ahead: error reduced by 10% for Tmax (95% CI of the difference -0.02 to 0.35 C) and reduced by 5% for HImax (-0.11 to 0.42 C).
- **Weeks, not forever** (scored 13 Apr-30 Jun, 2 days ahead): HImax error 2.42 C with no site data, 2.09 C after 1 week and 1.95 C after 6 weeks of a logger; 'logger forever' gives 2.17 C (simple bias correction) and 2.05 C (our model); the public forecast gives 2.48 C. For Tmax the same steps are 1.50, 1.42 and 1.42 C (public 1.59 C, logger forever 1.45 / 1.40 C).

## What was tested

- **Question.** Can a free public weather forecast be corrected, using local station records, so that it predicts the daily maximum temperature and heat index 1-5 days ahead more accurately?
- **Observations.** NOAA GHCNh hourly reports for India. 382 station files were screened on the 2026 hot season; 60 passed, and 46 stations passed the completeness rule in each of 2024, 2025 and 2026 (at least 85% of 1 Mar-30 Jun days valid; one co-located duplicate record removed). 27 stations have forecasts and enter the test. List: `results/tables/stations.csv`. The other 19 qualifying stations have no forecasts yet: the free Open-Meteo hourly request limit was reached; stations were fetched in a fixed random order (seed in config.py), so the tested set is a random subset.
- **Forecast.** Open-Meteo Previous Runs API, DWD ICON (`icon_seamless`), hourly temperature, dew point, relative humidity, wind speed, solar radiation and cloud cover, from the runs made 1 to 5 days before each hour. 'N days ahead' means the run made N days earlier (about N to N+1 days of lead).
- **Why ICON and not the API default.** Checked before downloading: over India the default ('best_match') returned ICON until about 1 Oct 2025 and ECMWF IFS after that, so a correction learned in 2024-25 could not be tested fairly in 2026 with the default. ICON's archive starts earliest (19-23 Jan 2024) among models with all six variables, so it was fixed for the whole run.
- **Training and test.** All corrections were fitted on 2024-25 only (early stopping on Nov-Dec 2025). Test: 1 Mar-30 Jun 2026, the pre-monsoon hot season, never used for any choice.
- **Methods.** Public forecast, uncorrected (M0); simple bias correction per station, lead, hour and season (M1); our corrected forecast, a LightGBM model for the temperature and dew-point errors, pooled over stations (M2); persistence (the observed value L days earlier).
- **Daily values.** Daily max temperature (Tmax) and daily max NWS heat index (HImax) per IST day, from the hours that have both an observation and a forecast (at least 8 hours, 2 of them 11:00-17:59 IST). All methods are scored on the same station-days. Danger day: HImax >= 41 C. Hot day: Tmax >= 40 C.

## Main result: error by lead time

**Daily max temperature**, mean absolute error in C (95% interval from 1000 station bootstraps):

| days ahead | public forecast | simple bias corr. | our corrected | persistence | raw minus ours (95% CI) | error cut | station-days |
|---|---|---|---|---|---|---|---|
| 1 | 1.49 (1.28-1.76) | 1.34 | 1.27 (1.16-1.40) | 1.28 | 0.22 (0.05 to 0.40) | 14% | 3,113 |
| 2 | 1.58 (1.39-1.83) | 1.42 | 1.33 (1.22-1.45) | 1.59 | 0.25 (0.10 to 0.44) | 16% | 3,106 |
| 3 | 1.72 (1.51-1.97) | 1.52 | 1.41 (1.28-1.55) | 1.81 | 0.31 (0.14 to 0.48) | 18% | 3,100 |
| 4 | 1.82 (1.61-2.08) | 1.62 | 1.49 (1.36-1.63) | 1.97 | 0.32 (0.14 to 0.53) | 18% | 3,094 |
| 5 | 1.93 (1.71-2.19) | 1.71 | 1.56 (1.43-1.71) | 2.11 | 0.37 (0.19 to 0.56) | 19% | 3,091 |

Mean bias (forecast minus observed, C): 1 d: public -0.19, ours -0.44; 2 d: public -0.06, ours -0.41; 3 d: public +0.06, ours -0.41; 4 d: public +0.10, ours -0.48; 5 d: public +0.23, ours -0.44

**Daily max heat index**, mean absolute error in C (95% interval from 1000 station bootstraps):

| days ahead | public forecast | simple bias corr. | our corrected | persistence | raw minus ours (95% CI) | error cut | station-days |
|---|---|---|---|---|---|---|---|
| 1 | 2.38 (1.90-2.97) | 1.94 | 1.87 (1.59-2.19) | 1.76 | 0.51 (0.27 to 0.80) | 22% | 3,113 |
| 2 | 2.36 (1.87-2.94) | 2.00 | 1.88 (1.59-2.17) | 2.18 | 0.48 (0.21 to 0.79) | 20% | 3,106 |
| 3 | 2.47 (2.00-3.07) | 2.13 | 1.98 (1.71-2.30) | 2.40 | 0.49 (0.24 to 0.77) | 20% | 3,100 |
| 4 | 2.50 (2.03-3.08) | 2.19 | 2.04 (1.76-2.36) | 2.64 | 0.47 (0.22 to 0.76) | 19% | 3,094 |
| 5 | 2.58 (2.15-3.13) | 2.31 | 2.12 (1.85-2.43) | 2.78 | 0.46 (0.24 to 0.76) | 18% | 3,091 |

Mean bias (forecast minus observed, C): 1 d: public -0.81, ours -0.60; 2 d: public -0.76, ours -0.61; 3 d: public -0.67, ours -0.62; 4 d: public -0.73, ours -0.76; 5 d: public -0.61, ours -0.73

**Hourly temperature**, mean absolute error in C (all matched hours):

| days ahead | public forecast | simple bias corr. | our corrected | persistence | hours |
|---|---|---|---|---|---|
| 1 | 1.44 | 1.34 | 1.28 | 1.45 | 57,590 |
| 2 | 1.50 | 1.40 | 1.32 | 1.71 | 57,643 |
| 3 | 1.58 | 1.48 | 1.38 | 1.88 | 57,415 |
| 4 | 1.63 | 1.53 | 1.42 | 2.01 | 57,531 |
| 5 | 1.69 | 1.57 | 1.45 | 2.11 | 57,414 |

Our corrected forecast against the simple bias correction (MAE simple minus ours, 95% CI):

- Tmax: 1 d +0.07 (-0.02 to +0.15); 2 d +0.10 (+0.00 to +0.18); 3 d +0.11 (+0.02 to +0.21); 4 d +0.13 (+0.02 to +0.22); 5 d +0.14 (+0.05 to +0.24)
- HImax: 1 d +0.07 (-0.05 to +0.18); 2 d +0.12 (-0.01 to +0.24); 3 d +0.14 (+0.00 to +0.28); 4 d +0.15 (+0.01 to +0.28); 5 d +0.19 (+0.07 to +0.33)

Per station (2 days ahead): our forecast has a lower HImax error than the public forecast at 20 of 27 stations (median change 8%), and a lower Tmax error at 19 of 27 (median 9%). Table: `results/tables/station_improvement_lead2.csv`.

## Danger days (HImax >= 41 C)

| days ahead | method | hit rate | false alarm ratio | CSI | observed danger days | station-days |
|---|---|---|---|---|---|---|
| 1 | public forecast, uncorrected | 66% | 22% | 0.56 | 930 | 3,113 |
| 1 | simple bias correction | 78% | 23% | 0.63 | 930 | 3,113 |
| 1 | our corrected forecast | 72% | 16% | 0.64 | 930 | 3,113 |
| 1 | persistence | 83% | 17% | 0.71 | 930 | 3,113 |
| 2 | public forecast, uncorrected | 67% | 24% | 0.55 | 927 | 3,106 |
| 2 | simple bias correction | 77% | 24% | 0.62 | 927 | 3,106 |
| 2 | our corrected forecast | 71% | 17% | 0.62 | 927 | 3,106 |
| 2 | persistence | 79% | 20% | 0.66 | 927 | 3,106 |
| 3 | public forecast, uncorrected | 67% | 25% | 0.55 | 925 | 3,100 |
| 3 | simple bias correction | 76% | 26% | 0.60 | 925 | 3,100 |
| 3 | our corrected forecast | 70% | 19% | 0.60 | 925 | 3,100 |
| 3 | persistence | 76% | 22% | 0.63 | 925 | 3,100 |
| 4 | public forecast, uncorrected | 68% | 26% | 0.55 | 922 | 3,094 |
| 4 | simple bias correction | 76% | 27% | 0.60 | 922 | 3,094 |
| 4 | our corrected forecast | 68% | 18% | 0.59 | 922 | 3,094 |
| 4 | persistence | 72% | 25% | 0.58 | 922 | 3,094 |
| 5 | public forecast, uncorrected | 69% | 26% | 0.56 | 919 | 3,091 |
| 5 | simple bias correction | 76% | 26% | 0.60 | 919 | 3,091 |
| 5 | our corrected forecast | 67% | 18% | 0.59 | 919 | 3,091 |
| 5 | persistence | 71% | 26% | 0.57 | 919 | 3,091 |

Hot days (Tmax >= 40 C), CSI public / ours: 1 d 0.60 / 0.50 (n obs = 303); 2 d 0.58 / 0.49 (n obs = 303); 3 d 0.55 / 0.48 (n obs = 301); 4 d 0.53 / 0.44 (n obs = 303); 5 d 0.48 / 0.43 (n obs = 301)

## A new site with no history (unseen stations)

Each station was predicted by a model trained without it (5-fold GroupKFold by station). The simple bias correction cannot be applied to a site with no history, so it has no entry here.

| days ahead | Tmax: public | Tmax: ours, new site | Tmax raw minus ours (95% CI) | HImax: public | HImax: ours, new site | HImax raw minus ours (95% CI) |
|---|---|---|---|---|---|---|
| 1 | 1.49 | 1.39 | 0.10 (-0.09 to 0.31) | 2.38 | 2.25 | 0.13 (-0.11 to 0.44) |
| 2 | 1.58 | 1.43 | 0.15 (-0.02 to 0.35) | 2.36 | 2.25 | 0.11 (-0.11 to 0.42) |
| 3 | 1.72 | 1.52 | 0.20 (0.03 to 0.40) | 2.47 | 2.35 | 0.13 (-0.10 to 0.44) |
| 4 | 1.82 | 1.59 | 0.23 (0.02 to 0.44) | 2.50 | 2.39 | 0.12 (-0.16 to 0.44) |
| 5 | 1.93 | 1.65 | 0.28 (0.09 to 0.47) | 2.58 | 2.47 | 0.12 (-0.13 to 0.45) |

## Weeks, not forever

Each station starts from the unseen-station model. A logger is simulated for the first K weeks from 1 Mar 2026; an offset per IST hour (and lead) is learned from the residuals with shrinkage, offset = sum / (n + 10); then the logger leaves. Every K is scored on the same window, 2026-04-13 to 2026-06-30, 2 days ahead (2,103 station-days).

| K weeks | Tmax MAE (95% CI) | HImax MAE (95% CI) | HImax danger-day CSI |
|---|---|---|---|
| 0 | 1.50 (1.32-1.72) | 2.42 (1.98-2.95) | 0.58 |
| 1 | 1.42 (1.29-1.56) | 2.09 (1.78-2.44) | 0.71 |
| 2 | 1.41 (1.29-1.55) | 2.04 (1.74-2.37) | 0.71 |
| 3 | 1.42 (1.29-1.56) | 2.03 (1.74-2.36) | 0.70 |
| 4 | 1.42 (1.30-1.55) | 1.99 (1.71-2.31) | 0.71 |
| 6 | 1.42 (1.29-1.54) | 1.95 (1.69-2.23) | 0.71 |
| public forecast, uncorrected | 1.59 | 2.48 | |
| logger forever: simple bias correction (2 years of site data) | 1.45 | 2.17 | |
| logger forever: our model trained with the site | 1.40 | 2.05 | |

All leads: `results/tables/weeks_curve.csv`.

## Case study

Rule fixed in advance: the station with the most observed danger days in the test season (ties: more valid days). Selected: **Chennai Intl** (INI0000VOMM), 94 observed danger days out of 119 valid days (runner-up INI0000VOTP with 83). From 1 Apr to 30 Jun 2026 (88 days with data), 2 days ahead: HImax error 5.37 C for the public forecast (bias -5.26 C) and 3.95 C for our corrected forecast (bias -3.58 C). Danger days caught: 73 of 85 (public) and 84 of 85 (ours); false alarms 0 and 1.

## Other findings

- **The public forecast's own errors drift from year to year.** Mean raw error (forecast minus observed) on Mar-Jun afternoons, 11:00-17:59 IST, 2 days ahead: temperature +0.37 C (2024), +0.01 C (2025), +0.23 C (2026); dew point -1.16 C (2024), -0.41 C (2025), -0.25 C (2026). A correction learned on 2024-25 is therefore partly out of date in 2026; in a product the correction would be retrained on a rolling window.
- **Hourly bias is not daily-maximum bias.** On 2026 test afternoons our correction brings the hourly temperature bias from +0.23 C to +0.02 C, yet the daily maximum of the corrected hours is biased -0.41 C (public forecast -0.06 C). Correcting each hour toward its expected value smooths the peak. A model that targets the daily maximum directly may remove this; it was not tried here, because nothing may be changed after seeing the test season.
- **Hot days (Tmax >= 40 C) are a weak point.** CSI 2 days ahead: public 0.58, ours 0.49 (hit rate 79% vs 53%; 303 observed hot station-days). The low daily-maximum bias above makes the corrected forecast miss borderline 40 C days.

## Limits

- Stations are airports and weather stations, not workplaces. Nothing here measures conditions at a worksite.
- The heat index (NWS, from air temperature and humidity) is not WBGT: it ignores sun, wind and work rate. No claim about health, safety or productivity follows from these numbers.
- One hot season (1 Mar-30 Jun 2026) was tested. There is no winter or monsoon test, and one season can be unusual.
- Airport sites are open and well ventilated; real worksites may be hotter or cooler than the nearest station.
- The forecast is DWD ICON as archived by Open-Meteo. The API default for India was ICON until about 1 Oct 2025 and ECMWF IFS afterwards, so the default could not be used for a train-2024/25, test-2026 experiment. Results for ECMWF IFS (the current default) may differ.
- The Open-Meteo archive of previous runs starts on 19 Jan 2024 (lead 1) / 23 Jan 2024 (lead 5) for ICON, so training effectively starts then, not on 1 Jan 2024.
- Observations are the nearest report to each UTC hour (+-15 min); many stations report only every 3 hours, so a daily maximum from those hours can miss the true peak. Observed and forecast maxima use the same hours, so the comparison is fair, but both can sit below the true daily peak.
- The heat index regression is used above its fitted range in very humid heat (it gives values above 50 C at coastal stations); errors in heat index are therefore larger than errors in temperature.
- Early stopping used Nov-Dec 2025 (winter) as the validation block, as fixed in advance; this may not be the best stopping point for the hot season, but nothing was tuned on 2026.
- Confidence intervals resample stations (1000 draws); days within a station are not independent, so the intervals describe station-to-station spread, not day-to-day luck.

## Data sources

- NOAA NCEI Global Historical Climatology Network hourly (GHCNh), by-year parquet files: https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/{year}/parquet/ (accessed 2026-11-23 (bucket listings) and 2026-11-24 (files))
- Open-Meteo Previous Runs API (archived forecasts, previous_day1..5): https://previous-runs-api.open-meteo.com/v1/forecast (accessed 2026-11-24); model `icon_seamless`

## Files

- Figures: `results/figures/poc_lead_mae_tmax.png`, `poc_lead_mae_hi.png`, `poc_danger_days.png`, `poc_weeks.png`, `poc_case_study.png`, `poc_stations.png`
- Numbers behind each figure: `results/tables/*.csv`; everything in `results/summary.json`.
- How to re-run: `src/README.md`.