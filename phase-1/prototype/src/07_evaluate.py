"""Step 4b-6. Score every method on the 2026 test season and run the "weeks, not forever"
and case-study analyses. Writes CSV tables to results/tables/ and results/summary.json.

Daily values per IST day use only hours with both an observation (T and dew point) and a
forecast; a day counts only if it has >= 8 such hours, >= 2 of them 11:00-17:59 IST.
All methods are scored on the same station-days (those where persistence also exists).
"""
import json
import sys

import numpy as np
import pandas as pd

import config as C
from heatlib import (add_time_columns, contingency, daily_from_hourly, heat_index_c,
                     station_bootstrap_mae)

T = C.RESULTS_DIR / "tables"
METHODS = {"m0": ("f_t", "f_td"), "m1": ("m1_t", "m1_td"), "m2": ("m2_t", "m2_td"),
           "m2u": ("m2u_t", "m2u_td")}
LABEL = {"m0": "public forecast, uncorrected", "m1": "simple bias correction",
         "m2": "our corrected forecast", "m2u": "our corrected forecast, unseen station",
         "p": "persistence"}


def obs_daily():
    """Observed daily Tmax / HImax per station x IST day from all valid observed hours."""
    o = pd.concat([pd.read_parquet(C.DERIVED_DIR / f"obs_hourly_{y}.parquet") for y in C.GHCNH_YEARS],
                  ignore_index=True)
    o = o[o.td.notna()]
    o = add_time_columns(o)
    o["lead"] = 0
    d = daily_from_hourly(o, {"obs": ("t", "td")})
    return o, d[["station", "date", "obs_tmax", "obs_himax"]]


def score_block(d, methods, value, n_boot, seed, extra_pairs=()):
    """MAE (with station-bootstrap CI), bias and n for one metric on a common sample."""
    errs = {m: np.abs(d[f"{m}_{value}"] - d[f"obs_{value}"]).to_numpy() for m in methods}
    res, draws = station_bootstrap_mae(errs, d.station.to_numpy(), n_boot, seed)
    rows = []
    for m in methods:
        rows.append(dict(method=m, label=LABEL[m], mae=res[m][0], ci_lo=res[m][1], ci_hi=res[m][2],
                         bias=float((d[f"{m}_{value}"] - d[f"obs_{value}"]).mean()),
                         n_station_days=int(len(d)), n_stations=int(d.station.nunique())))
    diffs = {}
    for a, b in (("m0", "m2"),) + tuple(extra_pairs):
        if a in draws and b in draws:
            dd = draws[a] - draws[b]
            diffs[f"{a}_minus_{b}"] = dict(diff=res[a][0] - res[b][0], ci_lo=float(np.percentile(dd, 2.5)),
                                          ci_hi=float(np.percentile(dd, 97.5)),
                                          improvement_pct=100 * (res[a][0] - res[b][0]) / res[a][0])
    return rows, diffs


def main():
    T.mkdir(parents=True, exist_ok=True)
    pred = pd.read_parquet(C.DERIVED_DIR / "pred_test.parquet")
    obs_h, od = obs_daily()
    n_st = pred.station.nunique()
    summary = {}

    # ------------------------------------------------------------ hourly temperature
    ph = obs_h[["station", "time", "t"]].rename(columns={"t": "p_t"})
    hourly_rows = []
    for lead in C.LEADS:
        h = pred[pred.lead == lead].copy()
        h["time_back"] = h.time - pd.Timedelta(days=lead)
        h = h.merge(ph.rename(columns={"time": "time_back"}), on=["station", "time_back"], how="left")
        h = h[h.p_t.notna()]
        for m, col in [("m0", "f_t"), ("m1", "m1_t"), ("m2", "m2_t"), ("m2u", "m2u_t"), ("p", "p_t")]:
            e = h[col] - h.t
            hourly_rows.append(dict(lead=lead, method=m, label=LABEL[m], mae=float(e.abs().mean()),
                                    bias=float(e.mean()), n_hours=int(len(h)), n_stations=int(h.station.nunique())))
    hourly = pd.DataFrame(hourly_rows)
    hourly.to_csv(T / "hourly_temperature_by_lead.csv", index=False, float_format="%.4f")

    # ------------------------------------------------------------ daily values
    daily = daily_from_hourly(pred, {"obs": ("t", "td"), **METHODS})
    daily["date_back"] = daily.date - pd.to_timedelta(daily.lead, unit="D")
    daily = daily.merge(od.rename(columns={"date": "date_back", "obs_tmax": "p_tmax", "obs_himax": "p_himax"}),
                        on=["station", "date_back"], how="left")
    daily.to_parquet(C.DERIVED_DIR / "daily_test.parquet", index=False)
    common = daily[daily.p_tmax.notna()].reset_index(drop=True)

    lead_tabs, diffs_all = {}, {}
    for value, fname in (("tmax", "lead_mae_tmax.csv"), ("himax", "lead_mae_hi.csv")):
        rows = []
        for lead in C.LEADS:
            d = common[common.lead == lead]
            r, diffs = score_block(d, ["m0", "m1", "m2", "m2u", "p"], value, C.N_BOOT, C.RANDOM_SEED + lead,
                                   extra_pairs=(("m1", "m2"), ("m0", "m2u"), ("p", "m2")))
            for x in r:
                x["lead"] = lead
            rows += r
            diffs_all[f"{value}_lead{lead}"] = diffs
        tab = pd.DataFrame(rows)[["lead", "method", "label", "mae", "ci_lo", "ci_hi", "bias", "n_station_days", "n_stations"]]
        tab.to_csv(T / fname, index=False, float_format="%.4f")
        lead_tabs[value] = tab
    pd.DataFrame([dict(key=k, pair=p, **v) for k, dd in diffs_all.items() for p, v in dd.items()]).to_csv(
        T / "mae_differences_ci.csv", index=False, float_format="%.4f")

    # ------------------------------------------------------------ danger days and hot days
    dd_rows = []
    for lead in C.LEADS:
        d = common[common.lead == lead]
        for m in ["m0", "m1", "m2", "m2u", "p"]:
            c = contingency(d.obs_himax >= C.HI_DANGER_C, d[f"{m}_himax"] >= C.HI_DANGER_C)
            dd_rows.append(dict(event="danger_day_HImax>=41C", lead=lead, method=m, label=LABEL[m], **c))
            c = contingency(d.obs_tmax >= C.HOT_DAY_TMAX_C, d[f"{m}_tmax"] >= C.HOT_DAY_TMAX_C)
            dd_rows.append(dict(event="hot_day_Tmax>=40C", lead=lead, method=m, label=LABEL[m], **c))
    danger = pd.DataFrame(dd_rows)
    danger.to_csv(T / "danger_days.csv", index=False, float_format="%.4f")

    # ------------------------------------------------------------ weeks, not forever
    test_start = pd.Timestamp(C.TEST_START)
    ws, we = pd.Timestamp(C.WEEKS_SCORE_START), pd.Timestamp(C.WEEKS_SCORE_END)
    hp = pred[pred.td.notna()].copy()
    score_rows = hp[(hp.date >= ws) & (hp.date <= we)]
    wk_rows = []
    wk_daily = None
    for K in C.WEEKS_K:
        cols = {}
        s = score_rows.copy()
        for tgt in ("t", "td"):
            if K == 0:
                s[f"k_{tgt}"] = s[f"m2u_{tgt}"]
                continue
            win = hp[(hp.date >= test_start) & (hp.date < test_start + pd.Timedelta(days=7 * K))]
            win = win[win[tgt].notna()]
            r = (win[tgt] - win[f"m2u_{tgt}"]).rename("r")
            g = pd.concat([win[["station", "lead", "ist_hour"]], r], axis=1).groupby(
                ["station", "lead", "ist_hour"], as_index=False).agg(s=("r", "sum"), n=("r", "size"))
            g["off"] = g.s / (g.n + C.WEEKS_SHRINK_N)
            s = s.merge(g[["station", "lead", "ist_hour", "off"]], on=["station", "lead", "ist_hour"], how="left")
            s[f"k_{tgt}"] = s[f"m2u_{tgt}"] + s.off.fillna(0.0)
            s = s.drop(columns="off")
        d = daily_from_hourly(s, {"obs": ("t", "td"), "k": ("k_t", "k_td"), "m0": ("f_t", "f_td"),
                                  "m1": ("m1_t", "m1_td"), "m2": ("m2_t", "m2_td")})
        for lead in C.LEADS:
            dl = d[d.lead == lead]
            for value in ("tmax", "himax"):
                errs = {m: np.abs(dl[f"{m}_{value}"] - dl[f"obs_{value}"]).to_numpy() for m in ("k", "m0", "m1", "m2")}
                res, _ = station_bootstrap_mae(errs, dl.station.to_numpy(), C.N_BOOT, C.RANDOM_SEED + 100 + lead)
                for m in ("k", "m0", "m1", "m2"):
                    wk_rows.append(dict(K_weeks=K, lead=lead, value=value, series=m, mae=res[m][0],
                                        ci_lo=res[m][1], ci_hi=res[m][2],
                                        bias=float((dl[f"{m}_{value}"] - dl[f"obs_{value}"]).mean()),
                                        n_station_days=int(len(dl)), n_stations=int(dl.station.nunique())))
                c = contingency(dl.obs_himax >= C.HI_DANGER_C, dl.k_himax >= C.HI_DANGER_C) if value == "himax" else None
                if c:
                    wk_rows[-4].update(csi=c["csi"], hit_rate=c["hit_rate"], false_alarm_ratio=c["false_alarm_ratio"])
    weeks = pd.DataFrame(wk_rows)
    weeks.to_csv(T / "weeks_curve.csv", index=False, float_format="%.4f")

    # ------------------------------------------------------------ case study
    l2 = daily[daily.lead == 2]
    cnt = l2.assign(dz=l2.obs_himax >= C.HI_DANGER_C).groupby("station").agg(danger=("dz", "sum"), days=("dz", "size"))
    cnt = cnt.sort_values(["danger", "days"], ascending=False)
    case_id = cnt.index[0]
    st = pd.read_csv(T / "stations.csv").set_index("id")
    cs = l2[(l2.station == case_id) & (l2.date >= "2026-04-01") & (l2.date <= "2026-06-30")]
    cs_tab = cs[["date", "obs_himax", "m0_himax", "m2_himax", "obs_tmax", "m0_tmax", "m2_tmax"]].rename(
        columns={"m0_himax": "raw_lead2_himax", "m2_himax": "corrected_lead2_himax",
                 "m0_tmax": "raw_lead2_tmax", "m2_tmax": "corrected_lead2_tmax"})
    cs_tab.to_csv(T / "case_study.csv", index=False, float_format="%.3f")
    cnt.reset_index().to_csv(T / "case_study_selection.csv", index=False)
    csd = cs_tab
    case = dict(rule="qualifying station with the most observed danger days (daily HImax >= 41 C, lead-2 matched "
                     "hours) in 2026-03-01..2026-06-30; ties broken by more valid days",
                station=case_id, name=st.loc[case_id, "name"], observed_danger_days_test=int(cnt.iloc[0].danger),
                valid_days_test=int(cnt.iloc[0].days), runner_up=dict(station=cnt.index[1], danger=int(cnt.iloc[1].danger)),
                window="2026-04-01..2026-06-30", n_days_plotted=int(len(csd)),
                mae_himax_raw=float((csd.raw_lead2_himax - csd.obs_himax).abs().mean()),
                mae_himax_corrected=float((csd.corrected_lead2_himax - csd.obs_himax).abs().mean()),
                bias_himax_raw=float((csd.raw_lead2_himax - csd.obs_himax).mean()),
                bias_himax_corrected=float((csd.corrected_lead2_himax - csd.obs_himax).mean()),
                danger=contingency(csd.obs_himax >= C.HI_DANGER_C, csd.raw_lead2_himax >= C.HI_DANGER_C),
                danger_corrected=contingency(csd.obs_himax >= C.HI_DANGER_C, csd.corrected_lead2_himax >= C.HI_DANGER_C))

    # ------------------------------------------------------------ per-station improvement (lead 2)
    c2 = common[common.lead == 2]
    rows = []
    for sid, g in c2.groupby("station"):
        r = dict(id=sid, name=st.loc[sid, "name"], lat=st.loc[sid, "lat"], lon=st.loc[sid, "lon"],
                 elevation_m=st.loc[sid, "elevation_m"], n_days=len(g))
        for value in ("tmax", "himax"):
            for m in ("m0", "m1", "m2", "m2u", "p"):
                r[f"mae_{value}_{m}"] = float((g[f"{m}_{value}"] - g[f"obs_{value}"]).abs().mean())
            r[f"bias_{value}_m0"] = float((g[f"m0_{value}"] - g[f"obs_{value}"]).mean())
            r[f"improvement_pct_{value}"] = 100 * (r[f"mae_{value}_m0"] - r[f"mae_{value}_m2"]) / r[f"mae_{value}_m0"]
        r["observed_danger_days"] = int((g.obs_himax >= C.HI_DANGER_C).sum())
        rows.append(r)
    per_st = pd.DataFrame(rows)
    per_st.to_csv(T / "station_improvement_lead2.csv", index=False, float_format="%.4f")

    # ------------------------------------------------------------ diagnostics (reported, never used for any choice)
    j = pd.read_parquet(C.DERIVED_DIR / "joined.parquet", filters=[("lead", "==", C.WEEKS_HEADLINE_LEAD)])
    j = add_time_columns(j)
    aft = j[j.hot & (j.ist_hour >= C.AFTERNOON_IST[0]) & (j.ist_hour <= C.AFTERNOON_IST[1])]
    diag = []
    for yr, g in aft.groupby(aft.date.dt.year):
        diag.append(dict(what="raw forecast minus observed, Mar-Jun afternoons (11-17 IST)", year=int(yr),
                         lead=C.WEEKS_HEADLINE_LEAD, t_bias=float((g.f_t - g.t).mean()),
                         td_bias=float((g.f_td - g.td).mean()), n_hours=int(len(g))))
    pa = pred[(pred.lead == C.WEEKS_HEADLINE_LEAD) & (pred.ist_hour >= C.AFTERNOON_IST[0])
              & (pred.ist_hour <= C.AFTERNOON_IST[1])]
    for m, (tc, tdc) in (("m0", ("f_t", "f_td")), ("m1", ("m1_t", "m1_td")), ("m2", ("m2_t", "m2_td"))):
        diag.append(dict(what=f"test 2026 afternoons, {LABEL[m]} minus observed", year=2026,
                         lead=C.WEEKS_HEADLINE_LEAD, t_bias=float((pa[tc] - pa.t).mean()),
                         td_bias=float((pa[tdc] - pa.td).mean()), n_hours=int(len(pa))))
    diag = pd.DataFrame(diag)
    diag.to_csv(T / "diagnostics_bias.csv", index=False, float_format="%.4f")
    summary["diagnostics_bias"] = diag.to_dict("records")

    # ------------------------------------------------------------ summary
    used = (C.DERIVED_DIR / "stations_used.txt").read_text().split()
    sinfo = json.loads((C.DERIVED_DIR / "stations.json").read_text())
    m2info = json.loads((C.DERIVED_DIR / "models" / "m2_info.json").read_text())
    folds = json.loads((C.DERIVED_DIR / "models" / "unseen_folds.json").read_text())
    summary["stations"] = dict(n_station_files_screened=sinfo["n_station_files_screened_2026"],
                               n_passing_2026_screen=sinfo["n_passing_2026_screen"],
                               n_qualifying=sinfo["n_qualifying"], n_with_forecasts=len(used),
                               n_in_test=int(n_st), completeness_threshold=sinfo["completeness_threshold"],
                               relaxed=sinfo["relaxed"], dedup_dropped=sinfo["dedup_dropped"])
    summary["periods"] = dict(train=[C.TRAIN_START, C.TRAIN_END], early_stopping_block=[C.VALID_START, C.VALID_END],
                              test=[C.TEST_START, C.TEST_END], weeks_scoring_window=[C.WEEKS_SCORE_START, C.WEEKS_SCORE_END],
                              forecast_chunks=C.OM_CHUNKS)
    summary["forecast_model"] = C.OM_MODEL
    summary["m2_training"] = m2info
    summary["unseen_folds"] = folds
    summary["hourly_temperature"] = hourly.to_dict("records")
    summary["daily_tmax"] = lead_tabs["tmax"].to_dict("records")
    summary["daily_himax"] = lead_tabs["himax"].to_dict("records")
    summary["mae_differences"] = diffs_all
    summary["danger_days"] = danger.to_dict("records")
    summary["weeks_curve"] = weeks.to_dict("records")
    summary["case_study"] = case
    summary["per_station_lead2"] = dict(
        n=len(per_st), n_improved_himax=int((per_st.improvement_pct_himax > 0).sum()),
        n_improved_tmax=int((per_st.improvement_pct_tmax > 0).sum()),
        median_improvement_pct_himax=float(per_st.improvement_pct_himax.median()),
        median_improvement_pct_tmax=float(per_st.improvement_pct_tmax.median()))
    summary["test_events"] = dict(
        observed_danger_station_days_lead2=int((c2.obs_himax >= C.HI_DANGER_C).sum()),
        observed_hot_station_days_lead2=int((c2.obs_tmax >= C.HOT_DAY_TMAX_C).sum()),
        station_days_lead2=int(len(c2)),
        stations_with_any_danger_day=int((per_st.observed_danger_days > 0).sum()))
    (C.RESULTS_DIR / "summary_core.json").write_text(json.dumps(summary, indent=1, default=str))
    print(json.dumps({k: summary[k] for k in ("stations", "case_study", "per_station_lead2", "test_events")},
                     indent=1, default=str))
    print(lead_tabs["tmax"].round(3).to_string())
    print(lead_tabs["himax"].round(3).to_string())
    return 0


if __name__ == "__main__":
    sys.exit(main())
