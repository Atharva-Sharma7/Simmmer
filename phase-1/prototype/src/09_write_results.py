"""Step 8. Assemble results/summary.json and results/RESULTS.md from the computed tables.

Every number in RESULTS.md is read from the tables written by 07_evaluate.py; nothing is typed in.
"""
import json
import sys
from datetime import date

import pandas as pd

import config as C

T = C.RESULTS_DIR / "tables"

SOURCES = [
    dict(name="NOAA NCEI Global Historical Climatology Network hourly (GHCNh), by-year parquet files",
         url=C.GHCNH_BASE + "/hourly/access/by-year/{year}/parquet/",
         documentation=C.GHCNH_BASE + "/hourly/doc/ghcnh_DOCUMENTATION.pdf",
         accessed="2026-11-23 (bucket listings) and 2026-11-24 (files)"),
    dict(name="Open-Meteo Previous Runs API (archived forecasts, previous_day1..5)",
         url=C.OM_URL, model=C.OM_MODEL, accessed="2026-11-24"),
]

CAVEATS = [
    "Stations are airports and weather stations, not workplaces. Nothing here measures conditions at a worksite.",
    "The heat index (NWS, from air temperature and humidity) is not WBGT: it ignores sun, wind and work rate. "
    "No claim about health, safety or productivity follows from these numbers.",
    "One hot season (1 Mar-30 Jun 2026) was tested. There is no winter or monsoon test, and one season can be unusual.",
    "Airport sites are open and well ventilated; real worksites may be hotter or cooler than the nearest station.",
    "The forecast is DWD ICON as archived by Open-Meteo. The API default for India was ICON until about 1 Oct 2025 "
    "and ECMWF IFS afterwards, so the default could not be used for a train-2024/25, test-2026 experiment. "
    "Results for ECMWF IFS (the current default) may differ.",
    "The Open-Meteo archive of previous runs starts on 19 Jan 2024 (lead 1) / 23 Jan 2024 (lead 5) for ICON, "
    "so training effectively starts then, not on 1 Jan 2024.",
    "Observations are the nearest report to each UTC hour (+-15 min); many stations report only every 3 hours, "
    "so a daily maximum from those hours can miss the true peak. Observed and forecast maxima use the same hours, "
    "so the comparison is fair, but both can sit below the true daily peak.",
    "The heat index regression is used above its fitted range in very humid heat (it gives values above 50 C at "
    "coastal stations); errors in heat index are therefore larger than errors in temperature.",
    "Early stopping used Nov-Dec 2025 (winter) as the validation block, as fixed in advance; this may not be the best "
    "stopping point for the hot season, but nothing was tuned on 2026.",
    "Confidence intervals resample stations (1000 draws); days within a station are not independent, so the "
    "intervals describe station-to-station spread, not day-to-day luck.",
]


def fmt(x, nd=2):
    return f"{x:.{nd}f}"


def main():
    core = json.loads((C.RESULTS_DIR / "summary_core.json").read_text())
    tmax = pd.read_csv(T / "lead_mae_tmax.csv")
    hi = pd.read_csv(T / "lead_mae_hi.csv")
    hourly = pd.read_csv(T / "hourly_temperature_by_lead.csv")
    diffs = pd.read_csv(T / "mae_differences_ci.csv")
    danger = pd.read_csv(T / "danger_days.csv")
    weeks = pd.read_csv(T / "weeks_curve.csv")
    per = pd.read_csv(T / "station_improvement_lead2.csv")
    st = core["stations"]
    case = core["case_study"]

    def row(tab, lead, m):
        return tab[(tab.lead == lead) & (tab.method == m)].iloc[0]

    def dif(value, lead, pair):
        return diffs[(diffs.key == f"{value}_lead{lead}") & (diffs.pair == pair)].iloc[0]

    headline = []
    for value, tab, name in (("tmax", tmax, "daily max temperature"), ("himax", hi, "daily max heat index")):
        for lead in C.LEADS:
            r0, r1, r2, rp = (row(tab, lead, m) for m in ("m0", "m1", "m2", "p"))
            d = dif(value, lead, "m0_minus_m2")
            headline.append(dict(target=name, lead=lead, rawMAE=round(r0.mae, 3), mlMAE=round(r2.mae, 3),
                                 simpleMAE=round(r1.mae, 3), persistenceMAE=round(rp.mae, 3),
                                 improvementPct=round(100 * (r0.mae - r2.mae) / r0.mae, 1),
                                 ci95=f"MAE(raw) - MAE(ours) = {d['diff']:.2f} C, 95% CI {d.ci_lo:.2f} to {d.ci_hi:.2f} C "
                                      f"(station bootstrap)",
                                 nStationDays=int(r0.n_station_days)))
    for lead in C.LEADS:
        h0 = hourly[(hourly.lead == lead) & (hourly.method == "m0")].iloc[0]
        h2 = hourly[(hourly.lead == lead) & (hourly.method == "m2")].iloc[0]
        h1 = hourly[(hourly.lead == lead) & (hourly.method == "m1")].iloc[0]
        hp = hourly[(hourly.lead == lead) & (hourly.method == "p")].iloc[0]
        headline.append(dict(target="hourly temperature", lead=lead, rawMAE=round(h0.mae, 3), mlMAE=round(h2.mae, 3),
                             simpleMAE=round(h1.mae, 3), persistenceMAE=round(hp.mae, 3),
                             improvementPct=round(100 * (h0.mae - h2.mae) / h0.mae, 1),
                             ci95="not computed for hourly values", nStationDays=int(h0.n_hours)))

    core.pop("forecast_model", None)
    summary = dict(generated=str(date.today()), title="SiteHeat forecast layer - proof of concept backtest",
                   data_sources=SOURCES, forecast_model=C.OM_MODEL,
                   lead_definition="'N days ahead' = Open-Meteo previous_dayN: the value for each hour taken from the "
                                   "model run made N days earlier (a forecast issued about N to N+1 days ahead).",
                   thresholds=dict(danger_day_HImax_C=C.HI_DANGER_C, hot_day_Tmax_C=C.HOT_DAY_TMAX_C),
                   qc=dict(T_range=[C.QC_T_MIN, C.QC_T_MAX], Td_range=[C.QC_TD_MIN, C.QC_TD_MAX], spike_C=C.QC_SPIKE_C,
                           day_min_obs=C.DAY_MIN_OBS, day_min_afternoon_obs=C.DAY_MIN_AFTERNOON_OBS,
                           hot_completeness=C.STATION_MIN_HOT_COMPLETENESS, hour_window_min=C.HOUR_WINDOW_MIN,
                           td_above_t_tol=C.QC_TD_ABOVE_T_TOL, dedup_km=C.STATION_DEDUP_KM),
                   lgb_params=C.LGB_PARAMS, headline=headline, caveats=CAVEATS, **core)
    (C.RESULTS_DIR / "summary.json").write_text(json.dumps(summary, indent=1, default=str))

    # ------------------------------------------------------------------ RESULTS.md
    L = []
    w = L.append
    n_sd = int(row(tmax, 2, "m0").n_station_days)
    w("# SiteHeat forecast layer: proof-of-concept results\n")
    w(f"Generated {date.today()} by `src/09_write_results.py` from the tables in `results/tables/`. "
      "Every number below is read from those tables.\n")
    # ---------------- bottom line, worded from the numbers
    def lead_sentence(value, tab, name):
        r0, r2 = row(tab, 2, "m0"), row(tab, 2, "m2")
        d2 = dif(value, 2, "m0_minus_m2")
        cuts = [dif(value, l, "m0_minus_m2").improvement_pct for l in C.LEADS]
        sig = sum(dif(value, l, "m0_minus_m2").ci_lo > 0 for l in C.LEADS)
        word = "lower" if r2.mae < r0.mae else "higher"
        return (f"**{name}:** 2 days ahead, our corrected forecast's mean absolute error is {fmt(r2.mae)} C against "
                f"{fmt(r0.mae)} C for the public forecast ({word}; difference {fmt(d2['diff'])} C, 95% CI "
                f"{fmt(d2.ci_lo)} to {fmt(d2.ci_hi)}). Across 1-5 days ahead the error is "
                + (f"reduced by {min(cuts):.0f}% to {max(cuts):.0f}%" if min(cuts) >= 0 else
                   f"changed by {min(cuts):+.0f}% to {max(cuts):+.0f}% (negative = worse)")
                + f"; the interval excludes zero at {sig} of 5 leads.")

    w("## Bottom line\n")
    w("- " + lead_sentence("tmax", tmax, "Daily max temperature"))
    w("- " + lead_sentence("himax", hi, "Daily max heat index"))
    s1 = [dif(v, l, "m1_minus_m2") for v in ("tmax", "himax") for l in C.LEADS]
    w(f"- **Against the simple bias correction**, our model's error is lower in {sum(x['diff'] > 0 for x in s1)} of 10 "
      f"lead/target cases; the 95% interval excludes zero in {sum(x.ci_lo > 0 for x in s1)} of 10.")
    p1t, p1h = row(tmax, 1, "p"), row(hi, 1, "p")
    w(f"- **Persistence** (the observed value L days earlier), 1 day ahead: {fmt(p1t.mae)} C for Tmax and "
      f"{fmt(p1h.mae)} C for HImax, against {fmt(row(tmax, 1, 'm2').mae)} C and {fmt(row(hi, 1, 'm2').mae)} C for our "
      f"forecast; 3 days ahead: persistence {fmt(row(tmax, 3, 'p').mae)} / {fmt(row(hi, 3, 'p').mae)} C, ours "
      f"{fmt(row(tmax, 3, 'm2').mae)} / {fmt(row(hi, 3, 'm2').mae)} C.")
    dz2 = danger[danger.event.str.startswith("danger") & (danger.lead == 2)].set_index("method")
    w(f"- **Danger days** (HImax >= 41 C, 2 days ahead, {int(dz2.loc['m0', 'n_obs_events']):,} observed): public "
      f"forecast caught {dz2.loc['m0', 'hit_rate']:.0%} with {dz2.loc['m0', 'false_alarm_ratio']:.0%} false alarms "
      f"(CSI {dz2.loc['m0', 'csi']:.2f}); ours caught {dz2.loc['m2', 'hit_rate']:.0%} with "
      f"{dz2.loc['m2', 'false_alarm_ratio']:.0%} false alarms (CSI {dz2.loc['m2', 'csi']:.2f}).")
    u2t, u2h = dif("tmax", 2, "m0_minus_m2u"), dif("himax", 2, "m0_minus_m2u")
    def cut(p):
        return f"reduced by {p:.0f}%" if p >= 0 else f"increased by {-p:.0f}%"
    w(f"- **New site, no history** (station left out of training), 2 days ahead: error {cut(u2t.improvement_pct)} "
      f"for Tmax (95% CI of the difference {fmt(u2t.ci_lo)} to {fmt(u2t.ci_hi)} C) and {cut(u2h.improvement_pct)} "
      f"for HImax ({fmt(u2h.ci_lo)} to {fmt(u2h.ci_hi)} C).")
    wk2 = weeks[weeks.lead == C.WEEKS_HEADLINE_LEAD]
    def wv(series, value, K=0):
        return wk2[(wk2.series == series) & (wk2.value == value) & (wk2.K_weeks == K)].mae.iloc[0]
    kmax = max(C.WEEKS_K)
    w(f"- **Weeks, not forever** (scored 13 Apr-30 Jun, 2 days ahead): HImax error {fmt(wv('k', 'himax', 0))} C with no "
      f"site data, {fmt(wv('k', 'himax', 1))} C after 1 week and {fmt(wv('k', 'himax', kmax))} C after {kmax} weeks of a "
      f"logger; 'logger forever' gives {fmt(wv('m1', 'himax'))} C (simple bias correction) and {fmt(wv('m2', 'himax'))} C "
      f"(our model); the public forecast gives {fmt(wv('m0', 'himax'))} C. For Tmax the same steps are "
      f"{fmt(wv('k', 'tmax', 0))}, {fmt(wv('k', 'tmax', 1))} and {fmt(wv('k', 'tmax', kmax))} C (public "
      f"{fmt(wv('m0', 'tmax'))} C, logger forever {fmt(wv('m1', 'tmax'))} / {fmt(wv('m2', 'tmax'))} C).")
    w("")
    w("## What was tested\n")
    w(f"- **Question.** Can a free public weather forecast be corrected, using local station records, so that it "
      f"predicts the daily maximum temperature and heat index 1-5 days ahead more accurately?")
    w(f"- **Observations.** NOAA GHCNh hourly reports for India. {st['n_station_files_screened']} station files were "
      f"screened on the 2026 hot season; {st['n_passing_2026_screen']} passed, and "
      f"{st['n_qualifying']} stations passed the completeness rule in each of 2024, 2025 and 2026 "
      f"(at least {st['completeness_threshold']:.0%} of 1 Mar-30 Jun days valid; one co-located duplicate record "
      f"removed). {st['n_in_test']} stations have forecasts and enter the test. List: `results/tables/stations.csv`."
      + ("" if st["n_in_test"] >= st["n_qualifying"] else
         f" The other {st['n_qualifying'] - st['n_in_test']} qualifying stations have no forecasts yet: the free "
         f"Open-Meteo hourly request limit was reached; stations were fetched in a fixed random order (seed in "
         f"config.py), so the tested set is a random subset."))
    w(f"- **Forecast.** Open-Meteo Previous Runs API, DWD ICON (`{C.OM_MODEL}`), hourly temperature, dew point, "
      "relative humidity, wind speed, solar radiation and cloud cover, from the runs made 1 to 5 days before each hour. "
      "'N days ahead' means the run made N days earlier (about N to N+1 days of lead).")
    w("- **Why ICON and not the API default.** Checked before downloading: over India the default ('best_match') "
      "returned ICON until about 1 Oct 2025 and ECMWF IFS after that, so a correction learned in 2024-25 could not be "
      "tested fairly in 2026 with the default. ICON's archive starts earliest (19-23 Jan 2024) among models with all six "
      "variables, so it was fixed for the whole run.")
    w(f"- **Training and test.** All corrections were fitted on 2024-25 only (early stopping on Nov-Dec 2025). Test: "
      f"1 Mar-30 Jun 2026, the pre-monsoon hot season, never used for any choice.")
    w("- **Methods.** Public forecast, uncorrected (M0); simple bias correction per station, lead, hour and season (M1); "
      "our corrected forecast, a LightGBM model for the temperature and dew-point errors, pooled over stations (M2); "
      "persistence (the observed value L days earlier).")
    w("- **Daily values.** Daily max temperature (Tmax) and daily max NWS heat index (HImax) per IST day, from the "
      "hours that have both an observation and a forecast (at least 8 hours, 2 of them 11:00-17:59 IST). All methods "
      "are scored on the same station-days. Danger day: HImax >= 41 C. Hot day: Tmax >= 40 C.\n")

    w("## Main result: error by lead time\n")
    for value, tab, name in (("tmax", tmax, "Daily max temperature"), ("himax", hi, "Daily max heat index")):
        w(f"**{name}**, mean absolute error in C (95% interval from 1000 station bootstraps):\n")
        w("| days ahead | public forecast | simple bias corr. | our corrected | persistence | raw minus ours (95% CI) | error cut | station-days |")
        w("|---|---|---|---|---|---|---|---|")
        for lead in C.LEADS:
            r0, r1, r2, rp = (row(tab, lead, m) for m in ("m0", "m1", "m2", "p"))
            d = dif(value, lead, "m0_minus_m2")
            w(f"| {lead} | {fmt(r0.mae)} ({fmt(r0.ci_lo)}-{fmt(r0.ci_hi)}) | {fmt(r1.mae)} | "
              f"{fmt(r2.mae)} ({fmt(r2.ci_lo)}-{fmt(r2.ci_hi)}) | {fmt(rp.mae)} | {fmt(d['diff'])} ({fmt(d.ci_lo)} to {fmt(d.ci_hi)}) | "
              f"{d.improvement_pct:.0f}% | {int(r0.n_station_days):,} |")
        w("")
        w("Mean bias (forecast minus observed, C): " + "; ".join(
            f"{lead} d: public {row(tab, lead, 'm0').bias:+.2f}, ours {row(tab, lead, 'm2').bias:+.2f}" for lead in C.LEADS) + "\n")
    w("**Hourly temperature**, mean absolute error in C (all matched hours):\n")
    w("| days ahead | public forecast | simple bias corr. | our corrected | persistence | hours |")
    w("|---|---|---|---|---|---|")
    for lead in C.LEADS:
        g = hourly[hourly.lead == lead].set_index("method")
        w(f"| {lead} | {fmt(g.loc['m0', 'mae'])} | {fmt(g.loc['m1', 'mae'])} | {fmt(g.loc['m2', 'mae'])} | "
          f"{fmt(g.loc['p', 'mae'])} | {int(g.loc['m0', 'n_hours']):,} |")
    w("")
    w("Our corrected forecast against the simple bias correction (MAE simple minus ours, 95% CI):\n")
    for value, name in (("tmax", "Tmax"), ("himax", "HImax")):
        w("- " + name + ": " + "; ".join(
            f"{lead} d {dif(value, lead, 'm1_minus_m2')['diff']:+.2f} ({dif(value, lead, 'm1_minus_m2').ci_lo:+.2f} to "
            f"{dif(value, lead, 'm1_minus_m2').ci_hi:+.2f})" for lead in C.LEADS))
    w("")
    w(f"Per station (2 days ahead): our forecast has a lower HImax error than the public forecast at "
      f"{int((per.improvement_pct_himax > 0).sum())} of {len(per)} stations (median change "
      f"{per.improvement_pct_himax.median():.0f}%), and a lower Tmax error at {int((per.improvement_pct_tmax > 0).sum())} "
      f"of {len(per)} (median {per.improvement_pct_tmax.median():.0f}%). Table: `results/tables/station_improvement_lead2.csv`.\n")

    w("## Danger days (HImax >= 41 C)\n")
    dz = danger[danger.event.str.startswith("danger")]
    w("| days ahead | method | hit rate | false alarm ratio | CSI | observed danger days | station-days |")
    w("|---|---|---|---|---|---|---|")
    for lead in C.LEADS:
        for m in ("m0", "m1", "m2", "p"):
            r = dz[(dz.lead == lead) & (dz.method == m)].iloc[0]
            w(f"| {lead} | {r.label} | {r.hit_rate:.0%} | {r.false_alarm_ratio:.0%} | {r.csi:.2f} | "
              f"{int(r.n_obs_events):,} | {int(r.n):,} |")
    w("")
    hz = danger[danger.event.str.startswith("hot")]
    w("Hot days (Tmax >= 40 C), CSI public / ours: " + "; ".join(
        f"{lead} d {hz[(hz.lead == lead) & (hz.method == 'm0')].csi.iloc[0]:.2f} / "
        f"{hz[(hz.lead == lead) & (hz.method == 'm2')].csi.iloc[0]:.2f} "
        f"(n obs = {int(hz[(hz.lead == lead) & (hz.method == 'm0')].n_obs_events.iloc[0])})" for lead in C.LEADS) + "\n")

    w("## A new site with no history (unseen stations)\n")
    w("Each station was predicted by a model trained without it (5-fold GroupKFold by station). The simple bias "
      "correction cannot be applied to a site with no history, so it has no entry here.\n")
    w("| days ahead | Tmax: public | Tmax: ours, new site | Tmax raw minus ours (95% CI) | HImax: public | HImax: ours, new site | HImax raw minus ours (95% CI) |")
    w("|---|---|---|---|---|---|---|")
    for lead in C.LEADS:
        a, b = row(tmax, lead, "m0"), row(tmax, lead, "m2u")
        c, d = row(hi, lead, "m0"), row(hi, lead, "m2u")
        e, f = dif("tmax", lead, "m0_minus_m2u"), dif("himax", lead, "m0_minus_m2u")
        w(f"| {lead} | {fmt(a.mae)} | {fmt(b.mae)} | {fmt(e['diff'])} ({fmt(e.ci_lo)} to {fmt(e.ci_hi)}) | {fmt(c.mae)} | "
          f"{fmt(d.mae)} | {fmt(f['diff'])} ({fmt(f.ci_lo)} to {fmt(f.ci_hi)}) |")
    w("")

    w("## Weeks, not forever\n")
    lead = C.WEEKS_HEADLINE_LEAD
    wk = weeks[weeks.lead == lead]
    w(f"Each station starts from the unseen-station model. A logger is simulated for the first K weeks from 1 Mar 2026; "
      f"an offset per IST hour (and lead) is learned from the residuals with shrinkage, offset = sum / (n + "
      f"{C.WEEKS_SHRINK_N}); then the logger leaves. Every K is scored on the same window, "
      f"{C.WEEKS_SCORE_START} to {C.WEEKS_SCORE_END}, {lead} days ahead "
      f"({int(wk[(wk.series == 'k') & (wk.value == 'himax')].n_station_days.iloc[0]):,} station-days).\n")
    w("| K weeks | Tmax MAE (95% CI) | HImax MAE (95% CI) | HImax danger-day CSI |")
    w("|---|---|---|---|")
    for K in C.WEEKS_K:
        a = wk[(wk.series == "k") & (wk.value == "tmax") & (wk.K_weeks == K)].iloc[0]
        b = wk[(wk.series == "k") & (wk.value == "himax") & (wk.K_weeks == K)].iloc[0]
        w(f"| {K} | {fmt(a.mae)} ({fmt(a.ci_lo)}-{fmt(a.ci_hi)}) | {fmt(b.mae)} ({fmt(b.ci_lo)}-{fmt(b.ci_hi)}) | {b.csi:.2f} |")
    for m, name in (("m0", "public forecast, uncorrected"), ("m1", "logger forever: simple bias correction (2 years of site data)"),
                    ("m2", "logger forever: our model trained with the site")):
        a = wk[(wk.series == m) & (wk.value == "tmax") & (wk.K_weeks == 0)].iloc[0]
        b = wk[(wk.series == m) & (wk.value == "himax") & (wk.K_weeks == 0)].iloc[0]
        w(f"| {name} | {fmt(a.mae)} | {fmt(b.mae)} | |")
    w("")
    w("All leads: `results/tables/weeks_curve.csv`.\n")

    w("## Case study\n")
    w(f"Rule fixed in advance: the station with the most observed danger days in the test season (ties: more valid days). "
      f"Selected: **{case['name'].title()}** ({case['station']}), {case['observed_danger_days_test']} observed danger days "
      f"out of {case['valid_days_test']} valid days (runner-up {case['runner_up']['station']} with "
      f"{case['runner_up']['danger']}). From 1 Apr to 30 Jun 2026 ({case['n_days_plotted']} days with data), 2 days ahead: "
      f"HImax error {fmt(case['mae_himax_raw'])} C for the public forecast (bias {case['bias_himax_raw']:+.2f} C) and "
      f"{fmt(case['mae_himax_corrected'])} C for our corrected forecast (bias {case['bias_himax_corrected']:+.2f} C). "
      f"Danger days caught: {case['danger']['hits']} of {case['danger']['n_obs_events']} (public) and "
      f"{case['danger_corrected']['hits']} of {case['danger_corrected']['n_obs_events']} (ours); false alarms "
      f"{case['danger']['false_alarms']} and {case['danger_corrected']['false_alarms']}.\n")

    w("## Other findings\n")
    dg = pd.read_csv(T / "diagnostics_bias.csv")
    raw = dg[dg.what.str.startswith("raw")].sort_values("year")
    w(f"- **The public forecast's own errors drift from year to year.** Mean raw error (forecast minus observed) on "
      f"Mar-Jun afternoons, 11:00-17:59 IST, {C.WEEKS_HEADLINE_LEAD} days ahead: temperature "
      + ", ".join(f"{r.t_bias:+.2f} C ({r.year})" for r in raw.itertuples())
      + "; dew point " + ", ".join(f"{r.td_bias:+.2f} C ({r.year})" for r in raw.itertuples())
      + ". A correction learned on 2024-25 is therefore partly out of date in 2026; in a product the "
        "correction would be retrained on a rolling window.")
    te = dg[dg.what.str.startswith("test")].set_index("what")
    m2row = te[te.index.str.contains("our corrected")].iloc[0]
    m0row = te[te.index.str.contains("uncorrected")].iloc[0]
    w(f"- **Hourly bias is not daily-maximum bias.** On 2026 test afternoons our correction brings the hourly "
      f"temperature bias from {m0row.t_bias:+.2f} C to {m2row.t_bias:+.2f} C, yet the daily maximum of the corrected "
      f"hours is biased {row(tmax, C.WEEKS_HEADLINE_LEAD, 'm2').bias:+.2f} C (public forecast "
      f"{row(tmax, C.WEEKS_HEADLINE_LEAD, 'm0').bias:+.2f} C). Correcting each hour toward its expected value smooths "
      f"the peak. A model that targets the daily maximum directly may remove this; it was not tried here, because "
      f"nothing may be changed after seeing the test season.")
    h0 = hz[(hz.lead == 2) & (hz.method == "m0")].iloc[0]
    h2 = hz[(hz.lead == 2) & (hz.method == "m2")].iloc[0]
    if h2.csi < h0.csi:
        w(f"- **Hot days (Tmax >= 40 C) are a weak point.** CSI 2 days ahead: public {h0.csi:.2f}, ours {h2.csi:.2f} "
          f"(hit rate {h0.hit_rate:.0%} vs {h2.hit_rate:.0%}; {int(h0.n_obs_events)} observed hot station-days). The low "
          f"daily-maximum bias above makes the corrected forecast miss borderline 40 C days.")
    else:
        w(f"- **Hot days (Tmax >= 40 C):** CSI 2 days ahead: public {h0.csi:.2f}, ours {h2.csi:.2f} "
          f"({int(h0.n_obs_events)} observed hot station-days).")
    w("")
    w("## Limits\n")
    for c in CAVEATS:
        w(f"- {c}")
    w("")
    w("## Data sources\n")
    for s in SOURCES:
        w(f"- {s['name']}: {s['url']} (accessed {s['accessed']})" + (f"; model `{s['model']}`" if s.get("model") else ""))
    w("")
    w("## Files\n")
    w("- Figures: `results/figures/poc_lead_mae_tmax.png`, `poc_lead_mae_hi.png`, `poc_danger_days.png`, `poc_weeks.png`, "
      "`poc_case_study.png`, `poc_stations.png`")
    w("- Numbers behind each figure: `results/tables/*.csv`; everything in `results/summary.json`.")
    w("- How to re-run: `src/README.md`.")
    (C.RESULTS_DIR / "RESULTS.md").write_text("\n".join(L), encoding="utf8")
    print("wrote summary.json and RESULTS.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
