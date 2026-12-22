"""Step 3a. Join archived forecasts to station observations at the same UTC hours.

Output <data>/derived/joined.parquet, one row per station x UTC hour x lead (1-5 days ahead)
where an observation (valid T) and a forecast (T at that lead) both exist:
  station, time (UTC), lead, t, td (observed), f_t, f_td, f_rh, f_ws, f_sw, f_cc (forecast at
  that lead), plus station lat, lon, elevation and the forecast grid elevation.
Only stations with every forecast chunk on disk are used (the list is written to
<data>/derived/stations_used.txt).
"""
import json
import sys

import numpy as np
import pandas as pd

import config as C

SHORT = {"temperature_2m": "f_t", "dew_point_2m": "f_td", "relative_humidity_2m": "f_rh",
         "wind_speed_10m": "f_ws", "shortwave_radiation": "f_sw", "cloud_cover": "f_cc"}


def load_station_forecasts(sid):
    d = C.OM_DIR / (C.OM_MODEL or "best_match")
    parts, elev = [], None
    for s, e in C.OM_CHUNKS:
        p = d / f"{sid}_{s}_{e}.json"
        if not p.exists():
            return None, None
        j = json.loads(p.read_text())
        elev = j.get("elevation")
        h = j["hourly"]
        df = pd.DataFrame({k: v for k, v in h.items()})
        df["time"] = pd.to_datetime(df.pop("time"), format="%Y-%m-%dT%H:%M")
        parts.append(df)
    f = pd.concat(parts, ignore_index=True).drop_duplicates("time")
    longs = []
    for lead in C.LEADS:
        cols = {f"{v}_previous_day{lead}": SHORT[v] for v in C.OM_VARS}
        x = f[["time"] + list(cols)].rename(columns=cols)
        x["lead"] = lead
        longs.append(x)
    out = pd.concat(longs, ignore_index=True)
    for c in SHORT.values():
        out[c] = pd.to_numeric(out[c], errors="coerce").astype("float32")
    return out[out.f_t.notna() & out.f_td.notna()], elev


def main():
    st = pd.read_csv(C.RESULTS_DIR / "tables" / "stations.csv")
    obs = pd.concat([pd.read_parquet(C.DERIVED_DIR / f"obs_hourly_{y}.parquet") for y in C.GHCNH_YEARS],
                    ignore_index=True)
    obs = obs[obs.station.isin(st.id)]
    parts, used, missing, grid = [], [], [], {}
    for _, r in st.iterrows():
        f, elev = load_station_forecasts(r.id)
        if f is None:
            missing.append(r.id)
            continue
        o = obs[obs.station == r.id][["time", "t", "td"]]
        j = f.merge(o, on="time", how="inner")
        j["station"] = r.id
        j["lat"], j["lon"], j["elev"] = np.float32(r.lat), np.float32(r.lon), np.float32(r.elevation_m)
        j["grid_elev"] = np.float32(elev if elev is not None else np.nan)
        grid[r.id] = elev
        parts.append(j)
        used.append(r.id)
    joined = pd.concat(parts, ignore_index=True)
    joined["t"] = joined.t.astype("float32")
    joined["td"] = joined.td.astype("float32")
    joined["lead"] = joined.lead.astype("int8")
    joined.to_parquet(C.DERIVED_DIR / "joined.parquet", index=False)
    (C.DERIVED_DIR / "stations_used.txt").write_text("\n".join(used))
    (C.DERIVED_DIR / "grid_elev.json").write_text(json.dumps(grid, indent=1))
    print(f"joined rows {len(joined):,}; stations used {len(used)}; without full forecasts {len(missing)}: {missing}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
