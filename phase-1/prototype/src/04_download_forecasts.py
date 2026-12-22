"""Step 2. Download archived forecasts (1-5 days ahead) from the Open-Meteo Previous Runs API.

For every qualifying station (results/tables/stations.csv) and every chunk in
config.OM_CHUNKS, one request for six hourly variables x previous_day1..5, timezone GMT,
model config.OM_MODEL. Each response is cached as JSON in <data>/openmeteo/<model>/.

"previous_dayN" = the value for the valid hour taken from the model run made N days
earlier, i.e. a forecast issued about N to N+1 days ahead. We call it "N days ahead".

Polite use of the free API: one request at a time, at least 2.5 s between requests,
back-off on 429/5xx. If the hourly or daily limit is reached the script stops and says so
(re-run later: finished chunks are skipped). Stations are visited in a fixed random order
(seed from config) so a partial download is still an unbiased sample of stations.

Usage: python 04_download_forecasts.py [max_minutes]
"""
import json
import sys
import time

import numpy as np
import pandas as pd
import requests

import config as C

HEADERS = {"User-Agent": C.USER_AGENT}
OUT = C.OM_DIR / (C.OM_MODEL or "best_match")
MIN_GAP_S = 2.5


def hourly_vars():
    return [f"{v}_previous_day{n}" for v in C.OM_VARS for n in C.LEADS]


def fetch(lat, lon, start, end):
    params = dict(latitude=f"{lat:.4f}", longitude=f"{lon:.4f}", hourly=",".join(hourly_vars()),
                  timezone="GMT", start_date=start, end_date=end)
    if C.OM_MODEL:
        params["models"] = C.OM_MODEL
    wait = 10
    for attempt in range(8):
        try:
            r = requests.get(C.OM_URL, params=params, headers=HEADERS, timeout=(20, 120))
        except requests.RequestException as e:
            print("   network error", e, "- retry in", wait, "s", flush=True)
            time.sleep(wait)
            wait = min(wait * 2, 120)
            continue
        if r.status_code == 200:
            return r.json()
        reason = r.text[:200]
        if r.status_code == 429:
            if "Minutely" in reason or "minute" in reason.lower():
                print("   minutely limit; sleeping 65 s", flush=True)
                time.sleep(65)
                continue
            raise SystemExit(f"THROTTLED (stop and re-run later): {reason}")
        if r.status_code >= 500:
            print(f"   HTTP {r.status_code}; retry in {wait} s", flush=True)
            time.sleep(wait)
            wait = min(wait * 2, 120)
            continue
        raise SystemExit(f"HTTP {r.status_code}: {reason}")
    raise SystemExit("giving up after repeated errors")


def main(argv):
    max_min = float(argv[0]) if argv else 8.5
    t_stop = time.time() + max_min * 60
    st = pd.read_csv(C.RESULTS_DIR / "tables" / "stations.csv")
    order = np.random.default_rng(C.RANDOM_SEED).permutation(len(st))
    st = st.iloc[order].reset_index(drop=True)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "_station_order.txt").write_text("\n".join(st.id))
    todo = [(r, s, e) for _, r in st.iterrows() for s, e in C.OM_CHUNKS
            if not (OUT / f"{r.id}_{s}_{e}.json").exists()]
    print(f"{len(todo)} chunks to fetch for {len(st)} stations (model {C.OM_MODEL})", flush=True)
    last = 0.0
    n = 0
    for r, s, e in todo:
        if time.time() > t_stop:
            print("time budget for this call used; re-run to continue", flush=True)
            return 2
        gap = time.time() - last
        if gap < MIN_GAP_S:
            time.sleep(MIN_GAP_S - gap)
        last = time.time()
        j = fetch(r.lat, r.lon, s, e)
        h = j.get("hourly", {})
        nn = np.mean([np.mean([x is not None for x in h[v]]) for v in hourly_vars()])
        dest = OUT / f"{r.id}_{s}_{e}.json"
        tmp = dest.with_name(dest.name + ".part")
        tmp.write_text(json.dumps(j))
        tmp.replace(dest)
        n += 1
        print(f"{r.id} {s}..{e}: {len(h.get('time', []))} h, non-missing {nn:.3f}, "
              f"grid elev {j.get('elevation')}", flush=True)
    print(f"done: {n} chunks fetched this call", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
