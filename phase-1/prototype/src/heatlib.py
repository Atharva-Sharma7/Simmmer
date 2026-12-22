"""Shared helpers: humidity, NWS heat index, time features, daily aggregation, scores."""
import numpy as np
import pandas as pd

import config as C


def rh_magnus(t, td):
    """Relative humidity (%) from air temperature and dew point (C), Magnus form
    (Alduchov and Eskridge 1996 coefficients)."""
    a, b = 17.625, 243.04
    t = np.asarray(t, float)
    td = np.minimum(np.asarray(td, float), t)
    return np.clip(100.0 * np.exp(a * td / (b + td) - a * t / (b + t)), 0.0, 100.0)


def heat_index_c(t_c, td_c):
    """NWS heat index (Rothfusz regression with the standard low/high humidity adjustments;
    the simple Steadman-type formula when its average with T is below 80 F). Input and output
    in C; the computation is in F as in the NWS algorithm."""
    rh = rh_magnus(t_c, td_c)
    T = np.asarray(t_c, float) * 9.0 / 5.0 + 32.0
    simple = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + rh * 0.094)
    hi = (-42.379 + 2.04901523 * T + 10.14333127 * rh - 0.22475541 * T * rh
          - 6.83783e-3 * T * T - 5.481717e-2 * rh * rh + 1.22874e-3 * T * T * rh
          + 8.5282e-4 * T * rh * rh - 1.99e-6 * T * T * rh * rh)
    low = (rh < 13) & (T >= 80) & (T <= 112)
    adj_low = ((13 - rh) / 4.0) * np.sqrt(np.clip((17 - np.abs(T - 95.0)) / 17.0, 0, None))
    hi = np.where(low, hi - adj_low, hi)
    high = (rh > 85) & (T >= 80) & (T <= 87)
    hi = np.where(high, hi + ((rh - 85) / 10.0) * ((87 - T) / 5.0), hi)
    use_simple = (simple + T) / 2.0 < 80.0
    out_f = np.where(use_simple, simple, hi)
    return (out_f - 32.0) * 5.0 / 9.0


def add_time_columns(df):
    ist = df["time"] + pd.Timedelta(hours=C.IST_OFFSET_HOURS)
    df["date"] = ist.dt.normalize()
    df["ist_hour"] = ist.dt.hour.astype("int8")
    hfrac = ist.dt.hour + ist.dt.minute / 60.0
    df["hsin"] = np.sin(2 * np.pi * hfrac / 24).astype("float32")
    df["hcos"] = np.cos(2 * np.pi * hfrac / 24).astype("float32")
    doy = ist.dt.dayofyear
    df["dsin"] = np.sin(2 * np.pi * doy / 365.25).astype("float32")
    df["dcos"] = np.cos(2 * np.pi * doy / 365.25).astype("float32")
    df["hot"] = ist.dt.month.isin(C.HOT_MONTHS)
    return df


def daily_from_hourly(h, cols):
    """Daily max of T and heat index per station x IST day x lead, using only the rows given
    (hours with an observation and a forecast). cols: {name: (t_col, td_col)}. A day is kept
    only if it has >= DAY_MIN_OBS such hours, >= DAY_MIN_AFTERNOON_OBS of them 11:00-17:59 IST."""
    h = h[h.td.notna()].copy()
    aft = (h.ist_hour >= C.AFTERNOON_IST[0]) & (h.ist_hour <= C.AFTERNOON_IST[1])
    h["aft"] = aft.astype("int8")
    agg = {"n": ("t", "size"), "n_aft": ("aft", "sum")}
    for name, (tc, tdc) in cols.items():
        h[f"{name}__T"] = h[tc]
        h[f"{name}__HI"] = heat_index_c(h[tc].to_numpy(float), np.minimum(h[tdc].to_numpy(float), h[tc].to_numpy(float)))
        agg[f"{name}_tmax"] = (f"{name}__T", "max")
        agg[f"{name}_himax"] = (f"{name}__HI", "max")
    d = h.groupby(["station", "lead", "date"], as_index=False).agg(**agg)
    d = d[(d.n >= C.DAY_MIN_OBS) & (d.n_aft >= C.DAY_MIN_AFTERNOON_OBS)].reset_index(drop=True)
    return d


def contingency(obs_event, fc_event):
    o = np.asarray(obs_event, bool)
    f = np.asarray(fc_event, bool)
    hits = int((o & f).sum())
    misses = int((o & ~f).sum())
    fa = int((~o & f).sum())
    cn = int((~o & ~f).sum())
    pod = hits / (hits + misses) if hits + misses else np.nan
    far = fa / (hits + fa) if hits + fa else np.nan
    csi = hits / (hits + misses + fa) if hits + misses + fa else np.nan
    return dict(hits=hits, misses=misses, false_alarms=fa, correct_negatives=cn,
                hit_rate=pod, false_alarm_ratio=far, csi=csi, n_obs_events=hits + misses, n=len(o))


def station_bootstrap_mae(err_by_method, station, n_boot, seed):
    """err_by_method: {method: abs errors array}, station: array of station ids (same order).
    Returns {method: (mae, lo, hi)} and the draws, resampling stations with replacement."""
    st = pd.Series(station)
    codes, uniq = pd.factorize(st)
    ns = len(uniq)
    cnt = np.bincount(codes, minlength=ns).astype(float)
    rng = np.random.default_rng(seed)
    W = rng.multinomial(ns, np.full(ns, 1.0 / ns), size=n_boot).astype(float)  # draws x stations
    out, draws = {}, {}
    for m, e in err_by_method.items():
        s = np.bincount(codes, weights=np.asarray(e, float), minlength=ns)
        mae = s.sum() / cnt.sum()
        d = (W @ s) / (W @ cnt)
        draws[m] = d
        out[m] = (float(mae), float(np.percentile(d, 2.5)), float(np.percentile(d, 97.5)))
    return out, draws
