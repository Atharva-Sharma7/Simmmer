"""Step 1b. Parse GHCNh files to hourly 2 m temperature and dew point, apply QC, screen stations.

Usage:
  python 03_parse_screen.py 2026            parse 2026, screen -> <data>/derived/screen_2026_pass.txt
  python 03_parse_screen.py 2024 2025 --final
                                            parse 2024+2025 (pass-list stations), screen all three
                                            years, write results/tables/stations.csv

Column names, units and flags follow the GHCNh documentation (cached in <data>/isd/meta):
  temperature, dew_point_temperature  : deg C to tenths
  *_Quality_Code : lower-case letters = failed a GHCNh QC test (spike, streak, outlier, ...);
                   legacy codes 2/3/6/7 = suspect/erroneous (ISD-type sources);
                   for sources 220-223, 347, 348: 2 suspect, 3 erroneous, 5 removed.
  Any flagged value is dropped. Blank / 0 / 1 / 4 / 5 (ISD sources) / 9 / A / C / I / M / P / R / U kept.

QC (config.py): plausible ranges; dew point not above temperature (+0.5 C tolerance);
one reading per UTC hour (nearest the top of the hour within +-15 min, a record with both
variables preferred); spike test (> 8 C from both neighbours, each within 3 h).
A station-day (IST calendar day) is valid with >= 8 hourly readings that have both T and
dew point, of which >= 2 fall between 11:00 and 17:59 IST.
"""
import json
import sys

import numpy as np
import pandas as pd
import pyarrow.parquet as pq

import config as C

COLS = ["STATION", "Station_name", "DATE", "LATITUDE", "LONGITUDE", "ELEVATION",
        "temperature", "temperature_Quality_Code", "temperature_Source_Code",
        "dew_point_temperature", "dew_point_temperature_Quality_Code",
        "dew_point_temperature_Source_Code"]
SRC_220 = {"220", "221", "222", "223", "347", "348"}


def flag_bad(code, source):
    code = code.fillna("").astype(str).str.strip()
    source = source.fillna("").astype(str).str.strip()
    lower = code.str.contains(r"[a-z]", regex=True)
    legacy_220 = source.isin(SRC_220) & code.isin(["2", "3", "5"])
    legacy_isd = ~source.isin(SRC_220) & code.isin(["2", "3", "6", "7"])
    return (lower | legacy_220 | legacy_isd).to_numpy()


def spike_mask(t, x):
    """True where x differs by > QC_SPIKE_C from both valid neighbours, each within 3 h."""
    ok = ~np.isnan(x)
    idx = np.flatnonzero(ok)
    bad = np.zeros(len(x), bool)
    if len(idx) < 3:
        return bad
    tv, xv = t[idx], x[idx]
    dprev = np.abs(xv[1:-1] - xv[:-2]) > C.QC_SPIKE_C
    dnext = np.abs(xv[1:-1] - xv[2:]) > C.QC_SPIKE_C
    gprev = (tv[1:-1] - tv[:-2]) <= np.timedelta64(3, "h")
    gnext = (tv[2:] - tv[1:-1]) <= np.timedelta64(3, "h")
    bad[idx[1:-1][dprev & dnext & gprev & gnext]] = True
    return bad


def parse_file(path):
    t = pq.read_table(path, columns=COLS).to_pandas()
    meta = dict(station=t.STATION.iloc[0], name=str(t.Station_name.dropna().iloc[-1]) if t.Station_name.notna().any() else "",
                lat=float(t.LATITUDE.dropna().iloc[-1]), lon=float(t.LONGITUDE.dropna().iloc[-1]),
                elev=float(t.ELEVATION.dropna().iloc[-1]) if t.ELEVATION.notna().any() else np.nan)
    T = t.temperature.to_numpy(float).copy()
    Td = t.dew_point_temperature.to_numpy(float).copy()
    T[flag_bad(t.temperature_Quality_Code, t.temperature_Source_Code)] = np.nan
    Td[flag_bad(t.dew_point_temperature_Quality_Code, t.dew_point_temperature_Source_Code)] = np.nan
    T[(T < C.QC_T_MIN) | (T > C.QC_T_MAX)] = np.nan
    Td[(Td < C.QC_TD_MIN) | (Td > C.QC_TD_MAX)] = np.nan
    Td[Td > T + C.QC_TD_ABOVE_T_TOL] = np.nan          # also NaN where T is missing
    dt = pd.to_datetime(t.DATE, format="%Y-%m-%dT%H:%M:%S", errors="coerce")
    hr = dt.dt.round("h")
    off = (dt - hr).abs().dt.total_seconds().to_numpy() / 60.0
    d = pd.DataFrame({"time": hr, "off": off, "t": T, "td": Td})
    d = d[(d.off <= C.HOUR_WINDOW_MIN) & d.t.notna() & d.time.notna()]
    # nearest record to the top of the hour; a record with both variables beats one with T only
    d["key"] = d.off + np.where(d.td.notna(), 0.0, C.HOUR_WINDOW_MIN + 0.5)
    d = d.sort_values(["time", "key"]).drop_duplicates("time", keep="first")
    tt = d.time.to_numpy()
    x = d.t.to_numpy().copy()
    y = d.td.to_numpy().copy()
    sx = spike_mask(tt, x)
    x[sx] = np.nan
    y[sx] = np.nan
    y[spike_mask(tt, y)] = np.nan
    out = pd.DataFrame({"station": meta["station"], "time": tt, "t": x, "td": y})
    out = out[out.t.notna()]
    return out, meta


def day_table(h):
    """Per station x IST day: readings with both T and Td, and afternoon readings."""
    ist = h.time + pd.Timedelta(hours=C.IST_OFFSET_HOURS)
    both = h.t.notna() & h.td.notna()
    hh = ist.dt.hour
    aft = both & (hh >= C.AFTERNOON_IST[0]) & (hh <= C.AFTERNOON_IST[1])
    g = pd.DataFrame({"station": h.station, "date": ist.dt.normalize(), "both": both, "aft": aft})
    d = g.groupby(["station", "date"], as_index=False).agg(n_obs=("both", "sum"), n_aft=("aft", "sum"))
    d["valid"] = (d.n_obs >= C.DAY_MIN_OBS) & (d.n_aft >= C.DAY_MIN_AFTERNOON_OBS)
    return d


def hot_completeness(days, year):
    start, end = pd.Timestamp(year, C.HOT_MONTHS[0], 1), pd.Timestamp(year, C.HOT_MONTHS[-1] + 1, 1) - pd.Timedelta(days=1)
    n_days = (end - start).days + 1
    sel = days[(days.date >= start) & (days.date <= end) & days.valid]
    return (sel.groupby("station").size() / n_days).rename(f"hot_{year}")


def parse_year(year, only=None):
    files = sorted((C.GHCNH_DIR / str(year)).glob("*.parquet"))
    parts, metas = [], []
    for f in files:
        sid = f.name.split("_")[1]
        if only is not None and sid not in only:
            continue
        try:
            h, m = parse_file(f)
        except Exception as e:  # a malformed file is reported and skipped
            print("skip", f.name, e)
            continue
        parts.append(h)
        metas.append(m)
    hourly = pd.concat(parts, ignore_index=True)
    C.DERIVED_DIR.mkdir(parents=True, exist_ok=True)
    hourly.to_parquet(C.DERIVED_DIR / f"obs_hourly_{year}.parquet", index=False)
    pd.DataFrame(metas).to_csv(C.DERIVED_DIR / f"meta_{year}.csv", index=False)
    days = day_table(hourly)
    days.to_parquet(C.DERIVED_DIR / f"obs_days_{year}.parquet", index=False)
    print(f"{year}: parsed {len(metas)} station files, {len(hourly):,} hourly readings", flush=True)
    return hourly, days, pd.DataFrame(metas)


def haversine_km(lat1, lon1, lat2, lon2):
    p = np.pi / 180
    a = np.sin((lat2 - lat1) * p / 2) ** 2 + np.cos(lat1 * p) * np.cos(lat2 * p) * np.sin((lon2 - lon1) * p / 2) ** 2
    return 2 * 6371 * np.arcsin(np.sqrt(a))


def main(argv):
    years = [int(a) for a in argv if a.isdigit()]
    if "--final" not in argv:
        year = years[0]
        _, days, meta = parse_year(year)
        comp = hot_completeness(days, year).reindex(meta.station).fillna(0.0)
        passed = sorted(comp[comp >= C.STATION_MIN_HOT_COMPLETENESS].index)
        relaxed = sorted(comp[comp >= C.RELAXED_HOT_COMPLETENESS].index)
        comp.to_csv(C.DERIVED_DIR / f"screen_{year}.csv")
        (C.DERIVED_DIR / f"screen_{year}_pass.txt").write_text("\n".join(passed))
        (C.DERIVED_DIR / f"screen_{year}_relaxed.txt").write_text("\n".join(relaxed))
        print(f"{year} screen: {len(meta)} station files screened; {len(passed)} reach "
              f"{C.STATION_MIN_HOT_COMPLETENESS:.2f} hot-season completeness, {len(relaxed)} reach "
              f"{C.RELAXED_HOT_COMPLETENESS:.2f}")
        return 0

    only = set((C.DERIVED_DIR / "screen_2026_pass.txt").read_text().split())
    comps, metas = [], []
    for y in years:
        _, days, meta = parse_year(y, only)
        comps.append(hot_completeness(days, y))
        metas.append(meta)
    d26 = pd.read_parquet(C.DERIVED_DIR / "obs_days_2026.parquet")
    comps.append(hot_completeness(d26, 2026))
    m26 = pd.read_csv(C.DERIVED_DIR / "meta_2026.csv")
    n_screened = len(m26)
    comp = pd.concat(comps, axis=1).reindex(sorted(only)).fillna(0.0)
    comp["min_share"] = comp.min(axis=1)
    threshold = C.STATION_MIN_HOT_COMPLETENESS
    q = comp[comp.min_share >= threshold]
    relaxed = False
    if len(q) < C.MIN_QUALIFYING_STATIONS:
        threshold, relaxed = C.RELAXED_HOT_COMPLETENESS, True
        q = comp[comp.min_share >= threshold]
    meta = m26.set_index("station").loc[q.index].reset_index()
    meta = meta.merge(q.reset_index().rename(columns={"index": "station"}), on="station")
    # de-duplicate co-located records of the same site (keep the more complete one)
    meta = meta.sort_values("min_share", ascending=False).reset_index(drop=True)
    keep, dropped = [], []
    for i, r in meta.iterrows():
        twin = [k for k in keep if haversine_km(r.lat, r.lon, meta.lat[k], meta.lon[k]) < C.STATION_DEDUP_KM]
        if twin:
            dropped.append((r.station, meta.station[twin[0]]))
        else:
            keep.append(i)
    st = meta.loc[keep].sort_values("station").reset_index(drop=True)
    tables = C.RESULTS_DIR / "tables"
    tables.mkdir(parents=True, exist_ok=True)
    out = st.rename(columns={"station": "id", "elev": "elevation_m"})
    out = out[["id", "name", "lat", "lon", "elevation_m", "hot_2024", "hot_2025", "hot_2026"]]
    out.to_csv(tables / "stations.csv", index=False, float_format="%.4f")
    info = dict(n_station_files_screened_2026=int(n_screened),
                n_passing_2026_screen=int((comp["hot_2026"] >= threshold).sum()),
                completeness_threshold=threshold, relaxed=relaxed,
                n_qualifying_before_dedup=int(len(q)), dedup_dropped=dropped,
                n_qualifying=int(len(st)), stations=out.id.tolist())
    (C.DERIVED_DIR / "stations.json").write_text(json.dumps(info, indent=1))
    print(json.dumps({k: v for k, v in info.items() if k != "stations"}, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
