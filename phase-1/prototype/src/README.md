# SiteHeat forecast-layer backtest: how to re-run

Python: `C:\Users\athar\.venvs\gsc-heat\Scripts\python.exe` (numpy, pandas, scipy, scikit-learn,
lightgbm, matplotlib, requests, pyarrow). Run every script from this folder (`src\`).
All settings (periods, leads, QC rules, thresholds, model settings) are in `config.py`.
Raw downloads and intermediate tables go to `C:\Users\athar\gsc-heat-data` (outside OneDrive);
results go to `..\results\`.

| step | command | what it does | time |
|---|---|---|---|
| 1 | `python 02_download_obs.py 2026` | all Indian GHCNh station files for 2026 (parquet, about 74 MB) | 2 min |
| 2 | `python 03_parse_screen.py 2026` | parse, QC, hot-season screen on 2026 -> `screen_2026_pass.txt` | 10 s |
| 3 | `python 02_download_obs.py 2024 2025 --pass-list` | 2024 and 2025 files only for stations that passed | 1 min |
| 4 | `python 03_parse_screen.py 2024 2025 --final` | screen all three years, de-duplicate, write `results/tables/stations.csv` | 10 s |
| 5 | `python 04_download_forecasts.py [minutes]` | Open-Meteo Previous Runs (ICON), 6 variables x leads 1-5, one request at a time, cached as JSON | about 30 min, plus waits if the free hourly limit is reached; re-run until it prints `done` |
| 6 | `python 05_build_dataset.py` | join forecasts and observations at the same UTC hours | 10 s |
| 7 | `python 06_models.py` | M1 bias table, M2 LightGBM (temperature and dew-point errors), unseen-station folds; resumable | 2-4 min; re-run until it prints `all models done` |
| 8 | `python 07_evaluate.py` | daily Tmax / heat-index maxima, scores, bootstrap intervals, danger days, weeks curve, case study | under 1 min |
| 9 | `python 08_figures.py` | the six slide figures in `results/figures/` | 20 s |
| 10 | `python 09_write_results.py` | `results/summary.json` and `results/RESULTS.md` | 2 s |

`01_download_ghcnh.py` is the earlier all-years downloader; it is not needed (step 1-3 replace it).
`heatlib.py` holds the shared formulas (Magnus relative humidity, NWS heat index, daily aggregation,
contingency scores, station bootstrap).

Notes
- Downloads come only from `ncei.noaa.gov` and `open-meteo.com`; files are read as data, never run.
- Every download step is resumable: finished files are skipped on a re-run.
- Model results are cached in `<data>\derived\models\`. Delete that folder (and `joined.parquet`)
  to refit from scratch, for example after more forecast chunks have arrived.
- Nothing is tuned on the 2026 test season: hyperparameters, thresholds and windows are fixed in `config.py`.
