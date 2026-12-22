"""Step 4a. Fit the corrections on 2024-25 only and predict the 2026 test season.

M0  raw forecast (ICON, as served by Open-Meteo), uncorrected.
M1  simple bias correction: mean (observed - forecast) per station x lead x IST hour x
    season (hot Mar-Jun / rest of year), training period only, added back.
M2  LightGBM, one model per target (hourly temperature residual, dew-point residual), all
    stations pooled, lead as a feature. Hyperparameters fixed in config.py before any test
    data was read; early stopping only on Nov-Dec 2025 (inside the training period).
M2u "unseen station": 5-fold GroupKFold by station; each station is predicted by a model
    that never saw it.

Resumable: each fitted model's test predictions are cached in <data>/derived/models/.
Usage: python 06_models.py            (re-run until it prints "all models done")
"""
import json
import sys
import time
import warnings

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.model_selection import GroupKFold

import config as C
from heatlib import add_time_columns

warnings.filterwarnings("ignore", message=".*eval_set.*")

FEATURES = ["f_t", "f_td", "f_rh", "f_ws", "f_sw", "f_cc", "hsin", "hcos", "dsin", "dcos",
            "lat", "lon", "elev", "lead"]
TARGETS = {"t": "f_t", "td": "f_td"}
MDIR = C.DERIVED_DIR / "models"


def load():
    df = pd.read_parquet(C.DERIVED_DIR / "joined.parquet")
    df = add_time_columns(df)
    df["split"] = "none"
    tr = (df.date >= C.TRAIN_START) & (df.date <= C.TRAIN_END)
    va = (df.date >= C.VALID_START) & (df.date <= C.VALID_END)
    te = (df.date >= C.TEST_START) & (df.date <= C.TEST_END)
    df.loc[tr & ~va, "split"] = "fit"
    df.loc[va, "split"] = "valid"
    df.loc[te, "split"] = "test"
    return df[df.split != "none"].reset_index(drop=True)


def fit_lgb(train, valid, target):
    fc = TARGETS[target]
    tr = train[train[target].notna()]
    va = valid[valid[target].notna()]
    params = dict(C.LGB_PARAMS)
    params["random_state"] = C.RANDOM_SEED
    model = lgb.LGBMRegressor(objective="regression", **params)
    model.fit(tr[FEATURES], tr[target] - tr[fc], eval_set=[(va[FEATURES], va[target] - va[fc])],
              eval_metric="l1", callbacks=[lgb.early_stopping(C.LGB_EARLY_STOP_ROUNDS, verbose=False)])
    return model


def main():
    MDIR.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    df = load()
    test = df[df.split == "test"]
    keys = test[["station", "time", "lead"]].reset_index(drop=True)
    print(f"rows: fit {int((df.split == 'fit').sum()):,}, valid {int((df.split == 'valid').sum()):,}, "
          f"test {len(test):,}; {df.station.nunique()} stations", flush=True)

    # ---- M1: simple bias table (training period = fit + valid)
    p = MDIR / "m1.parquet"
    if not p.exists():
        trn = df[df.split.isin(["fit", "valid"])]
        out = keys.copy()
        for tgt, fc in TARGETS.items():
            g = trn[trn[tgt].notna()].assign(res=lambda x: x[tgt] - x[fc])
            bias = g.groupby(["station", "lead", "ist_hour", "hot"], as_index=False).res.mean()
            m = test[["station", "lead", "ist_hour", "hot"]].merge(bias, how="left",
                                                                     on=["station", "lead", "ist_hour", "hot"])
            out[f"m1_{tgt}"] = (test[fc].to_numpy() + m.res.fillna(0.0).to_numpy()).astype("float32")
            out[f"m1_{tgt}_cell"] = m.res.notna().to_numpy()
        out.to_parquet(p, index=False)
        print(f"M1 done ({time.time() - t0:.0f} s)", flush=True)

    # ---- M2: pooled LightGBM, all stations
    fit, valid = df[df.split == "fit"], df[df.split == "valid"]
    info_p = MDIR / "m2_info.json"
    info = json.loads(info_p.read_text()) if info_p.exists() else {}
    for tgt, fc in TARGETS.items():
        p = MDIR / f"m2_{tgt}.parquet"
        if p.exists():
            continue
        m = fit_lgb(fit, valid, tgt)
        pred = m.predict(test[FEATURES], num_iteration=m.best_iteration_)
        out = keys.copy()
        out[f"m2_{tgt}"] = (test[fc].to_numpy() + pred).astype("float32")
        out.to_parquet(p, index=False)
        imp = dict(zip(FEATURES, m.booster_.feature_importance("gain").round(1).tolist()))
        info[tgt] = dict(best_iteration=int(m.best_iteration_ or C.LGB_PARAMS["n_estimators"]),
                         n_fit=int(fit[tgt].notna().sum()), n_valid=int(valid[tgt].notna().sum()),
                         gain_importance=imp)
        info_p.write_text(json.dumps(info, indent=1))
        print(f"M2 {tgt} done, best iteration {info[tgt]['best_iteration']} ({time.time() - t0:.0f} s)", flush=True)
        if time.time() - t0 > 7 * 60:
            print("time budget for this call used; re-run to continue", flush=True)
            return 2

    # ---- M2u: unseen stations, GroupKFold by station
    stations = np.array(sorted(df.station.unique()))
    gkf = GroupKFold(n_splits=C.N_FOLDS_UNSEEN)
    folds = {}
    for k, (_, te_idx) in enumerate(gkf.split(stations, groups=stations)):
        folds[k] = stations[te_idx].tolist()
    (MDIR / "unseen_folds.json").write_text(json.dumps(folds, indent=1))
    for k, held in folds.items():
        for tgt, fc in TARGETS.items():
            p = MDIR / f"m2u_{tgt}_fold{k}.parquet"
            if p.exists():
                continue
            ftr = fit[~fit.station.isin(held)]
            fva = valid[~valid.station.isin(held)]
            m = fit_lgb(ftr, fva, tgt)
            sel = test.station.isin(held).to_numpy()
            pred = m.predict(test.loc[sel, FEATURES], num_iteration=m.best_iteration_)
            out = keys[sel].copy()
            out[f"m2u_{tgt}"] = (test.loc[sel, fc].to_numpy() + pred).astype("float32")
            out.to_parquet(p, index=False)
            print(f"M2u fold {k} {tgt} done, best iteration {m.best_iteration_} ({time.time() - t0:.0f} s)", flush=True)
            if time.time() - t0 > 7 * 60:
                print("time budget for this call used; re-run to continue", flush=True)
                return 2

    # ---- assemble test predictions
    out = test[["station", "time", "lead", "date", "ist_hour", "t", "td", "f_t", "f_td"]].reset_index(drop=True)
    m1 = pd.read_parquet(MDIR / "m1.parquet")
    out = out.merge(m1, on=["station", "time", "lead"], how="left")
    for tgt in TARGETS:
        out = out.merge(pd.read_parquet(MDIR / f"m2_{tgt}.parquet"), on=["station", "time", "lead"], how="left")
        u = pd.concat([pd.read_parquet(MDIR / f"m2u_{tgt}_fold{k}.parquet") for k in folds], ignore_index=True)
        out = out.merge(u, on=["station", "time", "lead"], how="left")
    out.to_parquet(C.DERIVED_DIR / "pred_test.parquet", index=False)
    print(f"all models done: {len(out):,} test rows, {out.station.nunique()} stations ({time.time() - t0:.0f} s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
