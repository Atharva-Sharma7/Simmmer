"""Step 1a. Download NOAA GHCNh hourly station files for India, one year at a time.

Unlike 01_download_ghcnh.py (which fetches every Indian file for every year), this
script follows the screening order of the brief:
  1. python 02_download_obs.py 2026            -> every Indian station file for 2026
  2. python 03_parse_screen.py 2026            -> hot-season screen on 2026
  3. python 02_download_obs.py 2024 2025 --pass-list
                                               -> 2024 and 2025 only for stations that
                                                  passed the 2026 screen
Parquet files are used (they are listed for every year; psv is the fallback).
Bucket listings were cached on 23 Nov 2026 in <data>/isd/meta/ghcnh_plist_<year>.xml
(parquet) and ghcnh_list_<year>.xml (psv).

Resumable: a file already on disk with the listed size is skipped.
"""
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests

import config as C

FILE_URL = C.GHCNH_BASE + "/{key}"
HEADERS = {"User-Agent": C.USER_AGENT}
KEY_RE = re.compile(r"<Key>([^<]+)</Key><LastModified>([^<]+)</LastModified>.*?<Size>(\d+)</Size>")
ID_RE = re.compile(r"GHCNh_([A-Z0-9-]+)_(\d{4})\.(parquet|psv)$")


def listing(year):
    """[(key, size, station_id, fmt)] for Indian files of one year, parquet preferred."""
    out = {}
    for fname, fmt in ((f"ghcnh_list_{year}.xml", "psv"), (f"ghcnh_plist_{year}.xml", "parquet")):
        p = C.ISD_META_DIR / fname
        if not p.exists():
            continue
        for key, _, size in KEY_RE.findall(p.read_text(encoding="utf8")):
            m = ID_RE.search(key)
            if m:
                out[m.group(1)] = (key, int(size), m.group(1), fmt)  # parquet overwrites psv
    return list(out.values())


def fetch(key, size):
    year = key.split("/")[3]
    dest = C.GHCNH_DIR / year / key.rsplit("/", 1)[1]
    if dest.exists() and dest.stat().st_size == size:
        return "skip"
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_name(dest.name + ".part")
    err = None
    for attempt in range(6):
        try:
            with requests.get(FILE_URL.format(key=key), headers=HEADERS, timeout=(30, 180), stream=True) as r:
                r.raise_for_status()
                with open(tmp, "wb") as f:
                    for chunk in r.iter_content(1 << 16):
                        f.write(chunk)
            if tmp.stat().st_size != size:
                raise IOError(f"size mismatch {tmp.stat().st_size} != {size}")
            tmp.replace(dest)
            return "ok"
        except Exception as e:  # network errors: back off and retry
            err = e
            time.sleep(3 * (attempt + 1))
    return f"FAILED {err}"


def main(argv):
    years = [int(a) for a in argv if a.isdigit()]
    only = None
    if "--pass-list" in argv:
        only = set((C.DERIVED_DIR / "screen_2026_pass.txt").read_text().split())
        print(f"restricting to {len(only)} stations that passed the 2026 screen")
    jobs = []
    for year in years:
        files = listing(year)
        if only is not None:
            files = [f for f in files if f[2] in only]
        fmts = {f[3] for f in files}
        print(f"{year}: {len(files)} station files ({', '.join(sorted(fmts))}), "
              f"{sum(f[1] for f in files) / 1e6:.1f} MB", flush=True)
        jobs += [(f[0], f[1]) for f in files]
    done = failed = 0
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(fetch, k, sz): k for k, sz in jobs}
        for fut in as_completed(futs):
            res = fut.result()
            done += 1
            if res.startswith("FAILED"):
                failed += 1
                print(futs[fut], res, flush=True)
            if done % 50 == 0:
                print(f"{done}/{len(jobs)} files, {time.time() - t0:.0f} s", flush=True)
    print(f"finished: {done} files, {failed} failed, {time.time() - t0:.0f} s", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
