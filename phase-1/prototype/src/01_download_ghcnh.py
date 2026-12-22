"""Step 1a. Download NOAA GHCNh hourly station files for India (2024-2026).

Source: NOAA NCEI Global Historical Climatology Network hourly (GHCNh), the
successor to the Integrated Surface Database. One parquet file per station-year.

Why not ISD `global-hourly`: on 23 Nov 2026 the ISD global-hourly archive ends on
24 Aug 2025 (no 2026 folder exists on NOAA's host or its AWS mirror), so it cannot
supply the 2026 test season. Evidence is cached in <data>/isd/meta/.

The script is resumable: a file already on disk with the listed size is skipped.
Usage:  python 01_download_ghcnh.py
"""
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests

import config as C

LIST_URL = C.GHCNH_BASE + "/?prefix=hourly/access/by-year/{year}/parquet/GHCNh_IN&max-keys=1000"
FILE_URL = C.GHCNH_BASE + "/{key}"
HEADERS = {"User-Agent": C.USER_AGENT}
KEY_RE = re.compile(r"<Key>([^<]+)</Key><LastModified>([^<]+)</LastModified>.*?<Size>(\d+)</Size>")


def list_year(year):
    """Return [(key, last_modified, size)] for Indian station files of one year."""
    out_dir = C.GHCNH_DIR / "listings"
    out_dir.mkdir(parents=True, exist_ok=True)
    cache = out_dir / f"listing_{year}.xml"
    if cache.exists():
        text = cache.read_text(encoding="utf8")
    else:
        r = requests.get(LIST_URL.format(year=year), headers=HEADERS, timeout=120)
        r.raise_for_status()
        text = r.text
        if "<IsTruncated>true" in text:
            raise RuntimeError("listing truncated; add paging")
        cache.write_text(text, encoding="utf8")
    return [(k, lm, int(sz)) for k, lm, sz in KEY_RE.findall(text)]


def fetch(key, size):
    year = key.split("/")[3]
    dest = C.GHCNH_DIR / year / key.rsplit("/", 1)[1]
    if dest.exists() and dest.stat().st_size == size:
        return "skip"
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".part")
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


def main():
    jobs = []
    for year in C.GHCNH_YEARS:
        keys = list_year(year)
        print(f"{year}: {len(keys)} Indian station files, {sum(k[2] for k in keys) / 1e6:.1f} MB", flush=True)
        jobs += [(k, sz) for k, _, sz in keys]
    done = failed = 0
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=12) as ex:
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
    sys.exit(main())
