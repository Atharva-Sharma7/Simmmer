"""Step 7. Slide-ready figures (2400 x 1500 px) from the CSV tables in results/tables/."""
import json
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.dates as mdates
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm

import config as C

T = C.RESULTS_DIR / "tables"
F = C.FIG_DIR
INK, MUTED, GRID, AXIS = "#0b0b0b", "#52514e", "#e3e5e8", "#c9ccd1"
COL = {"m0": "#1f6fd0", "m2": "#d9480f", "m1": "#7048e8", "p": "#6b6964", "m2u": "#d9480f", "obs": "#0b0b0b"}
THRESH = "#d03b3b"
NAME = {"m0": "public forecast, uncorrected", "m1": "simple bias correction", "m2": "our corrected forecast",
        "p": "persistence", "m2u": "our corrected forecast, new site"}

plt.rcParams.update({
    "font.family": ["Segoe UI", "Arial", "DejaVu Sans"], "font.size": 12,
    "axes.edgecolor": AXIS, "axes.labelcolor": MUTED, "axes.labelsize": 13,
    "xtick.color": MUTED, "ytick.color": MUTED, "xtick.labelsize": 12, "ytick.labelsize": 12,
    "axes.spines.top": False, "axes.spines.right": False, "axes.grid": True, "axes.grid.axis": "y",
    "grid.color": GRID, "grid.linewidth": 0.9, "axes.axisbelow": True, "figure.facecolor": "white",
    "axes.facecolor": "white", "savefig.facecolor": "white", "lines.linewidth": 2.2, "lines.markersize": 7,
    "xtick.major.size": 0, "ytick.major.size": 0,
})


def frame(title, note, n_axes=1, right=0.78, wspace=0.28):
    fig = plt.figure(figsize=(8, 5), dpi=300)
    axes = [fig.add_axes([0.1, 0.17, right - 0.1, 0.66])] if n_axes == 1 else list(
        fig.subplots(1, n_axes, gridspec_kw=dict(left=0.09, right=right, bottom=0.17, top=0.83, wspace=wspace)))
    fig.text(0.035, 0.925, title, fontsize=17, fontweight="bold", color=INK, ha="left", va="center")
    fig.text(0.035, 0.035, note, fontsize=10, color=MUTED, ha="left", va="center")
    return fig, axes


def end_labels(ax, items, x, min_gap_frac=0.075, dx=0.12):
    """items: [(y, text)]; place neutral-colour labels at line ends without overlap."""
    lo, hi = ax.get_ylim()
    gap = (hi - lo) * min_gap_frac
    items = sorted(items, key=lambda t: t[0])
    ys = [it[0] for it in items]
    for i in range(1, len(ys)):
        ys[i] = max(ys[i], ys[i - 1] + gap)
    shift = max(0.0, ys[-1] - (hi - gap * 0.3)) if ys else 0
    ys = [y - shift for y in ys]
    for (y0, text), y in zip(items, ys):
        ax.annotate(text, xy=(x, y0), xytext=(x + dx, y), textcoords="data", fontsize=11.5, color=INK,
                    va="center", ha="left", annotation_clip=False,
                    arrowprops=dict(arrowstyle="-", color=AXIS, lw=0.8, shrinkA=0, shrinkB=3) if abs(y - y0) > gap * 0.3 else None)


def n_stations():
    return json.loads((C.RESULTS_DIR / "summary_core.json").read_text())["stations"]["n_in_test"]


def note_text(extra=""):
    return f"NOAA GHCNh obs vs Open-Meteo ICON forecasts. Test Mar-Jun 2026, {n_stations()} stations{extra}."


NAME2 = {"m0": "public forecast,\nuncorrected", "m1": "simple bias\ncorrection", "m2": "our corrected\nforecast",
         "p": "persistence"}


def lead_figure(csv, title, ylab, out):
    tab = pd.read_csv(T / csv)
    n = tab[(tab.method == "m0") & (tab.lead == 2)].n_station_days.iloc[0]
    fig, (ax,) = frame(title, note_text(f", {n:,} station-days per lead"), right=0.76)
    labels = []
    for m in ("m0", "m1", "p", "m2"):
        d = tab[tab.method == m].sort_values("lead")
        ls = "--" if m == "p" else "-"
        if m in ("m0", "m2"):
            ax.fill_between(d.lead, d.ci_lo, d.ci_hi, color=COL[m], alpha=0.15, lw=0)
        ax.plot(d.lead, d.mae, ls, color=COL[m], marker="o", ms=7, lw=2.2, zorder=3)
        labels.append((d.mae.iloc[-1], NAME2[m]))
    ax.set_xticks(list(C.LEADS))
    ax.set_xlim(0.8, 5.2)
    ymax = tab[tab.method.isin(["m0", "m1", "m2", "p"])][["mae", "ci_hi"]].max().max()
    ax.set_ylim(0, ymax * 1.12)
    ax.set_xlabel("days ahead")
    ax.set_ylabel(ylab)
    end_labels(ax, labels, 5.0, min_gap_frac=0.145, dx=0.15)
    fig.savefig(F / out, dpi=300)
    plt.close(fig)


def danger_figure():
    tab = pd.read_csv(T / "danger_days.csv")
    tab = tab[tab.event.str.startswith("danger")]
    nobs = tab[(tab.method == "m0") & (tab.lead == 2)].n_obs_events.iloc[0]
    fig, axes = frame("Catching danger days (heat index of 41 °C or more)",
                      note_text(f", {nobs:,} observed danger days per lead"), n_axes=2, right=0.97, wspace=0.3)
    for ax, col, lab in zip(axes, ("hit_rate", "false_alarm_ratio"),
                            ("hit rate (danger days caught)", "false alarm ratio (alerts that were wrong)")):
        for m in ("m0", "m2"):
            d = tab[tab.method == m].sort_values("lead")
            ax.plot(d.lead, d[col], "-", color=COL[m], marker="o", ms=7, lw=2.2)
        ax.set_xticks(list(C.LEADS))
        ax.set_xlim(0.8, 5.2)
        ax.set_ylim(0, 1.0)
        ax.yaxis.set_major_formatter(matplotlib.ticker.PercentFormatter(1.0))
        ax.set_xlabel("days ahead")
        ax.set_title(lab, loc="left", fontsize=12.5, color=MUTED)
    # direct labels on the left panel at lead 1 values
    d0 = tab[(tab.method == "m0") & (tab.lead == 1)].hit_rate.iloc[0]
    d2 = tab[(tab.method == "m2") & (tab.lead == 1)].hit_rate.iloc[0]
    for m, y in (("m0", d0), ("m2", d2)):
        other = d2 if m == "m0" else d0
        off = 0.07 if y >= other else -0.07
        axes[0].text(1.1, y + off, NAME[m], fontsize=11, color=INK, va="center")
    fig.savefig(F / "poc_danger_days.png", dpi=300)
    plt.close(fig)


def weeks_figure():
    w = pd.read_csv(T / "weeks_curve.csv")
    lead = C.WEEKS_HEADLINE_LEAD
    w = w[w.lead == lead]
    n = int(w[(w.series == "k") & (w.value == "himax")].n_station_days.iloc[0])
    fig, axes = frame("A few weeks of site data: how much does it add?",
                      f"Stations held out of training. Scored 13 Apr-30 Jun 2026, {lead} days ahead, "
                      f"{n_stations()} stations, {n:,} station-days.",
                      n_axes=2, right=0.77, wspace=0.32)
    for i, (ax, value, lab) in enumerate(zip(axes, ("tmax", "himax"), ("daily max temperature", "daily max heat index"))):
        d = w[w.value == value]
        k = d[d.series == "k"].sort_values("K_weeks")
        ax.fill_between(k.K_weeks, k.ci_lo, k.ci_hi, color=COL["m2"], alpha=0.15, lw=0)
        ax.plot(k.K_weeks, k.mae, "-", color=COL["m2"], marker="o", ms=7, lw=2.2, zorder=3)
        refs = []
        for m, ls, text in (("m0", "-", "public forecast,\nuncorrected"),
                            ("m1", (0, (5, 2, 1, 2)), "logger forever:\nsimple bias corr."),
                            ("m2", (0, (5, 2, 1, 2)), "logger forever:\nour model")):
            y = d[d.series == m].mae.iloc[0]
            ax.axhline(y, color=COL[m], lw=1.6, ls=ls)
            refs.append((y, text))
        refs.append((k.mae.iloc[-1], "our forecast +\nK weeks on site"))
        ax.set_xticks(list(C.WEEKS_K))
        ax.set_xlim(-0.3, 6.3)
        allv = pd.concat([d.mae, k.ci_hi])
        ax.set_ylim(0, allv.max() * 1.18)
        ax.set_xlabel("weeks of site data (K)")
        ax.set_title(lab + ", MAE (°C)", loc="left", fontsize=12.5, color=MUTED)
        if i == 1:   # same lines in both panels: label once, on the right
            end_labels(ax, refs, 6.3, min_gap_frac=0.14, dx=0.35)
    fig.savefig(F / "poc_weeks.png", dpi=300)
    plt.close(fig)


def case_figure():
    cs = pd.read_csv(T / "case_study.csv", parse_dates=["date"])
    s = json.loads((C.RESULTS_DIR / "summary_core.json").read_text())["case_study"]
    name = s["name"].title()
    fig, (ax,) = frame(f"{name}: daily max heat index, spring 2026",
                       f"{s['station']}, chosen by rule: most observed danger days. Forecasts 2 days ahead. "
                       f"NOAA GHCNh; Open-Meteo ICON.", right=0.80)
    full = pd.DataFrame({"date": pd.date_range("2026-04-01", "2026-06-30")}).merge(cs, on="date", how="left")
    ax.plot(full.date, full.raw_lead2_himax, color=COL["m0"], lw=2.2)
    ax.plot(full.date, full.corrected_lead2_himax, color=COL["m2"], lw=2.2)
    ax.plot(full.date, full.obs_himax, color=COL["obs"], lw=1.3)
    ax.axhline(C.HI_DANGER_C, color=THRESH, lw=1.6, ls=":")
    ax.xaxis.set_major_locator(mdates.MonthLocator())
    ax.xaxis.set_minor_locator(mdates.DayLocator(bymonthday=(15,)))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%d %b"))
    ax.set_ylabel("heat index (°C)")
    vals = pd.concat([full.raw_lead2_himax, full.corrected_lead2_himax, full.obs_himax]).dropna()
    ax.set_ylim(np.floor(vals.min() - 2), np.ceil(vals.max() + 2))
    last = full.dropna(subset=["obs_himax"]).iloc[-1]
    end_labels(ax, [(last.raw_lead2_himax, "public forecast,\nuncorrected"),
                    (last.corrected_lead2_himax, "our corrected\nforecast"),
                    (last.obs_himax, "observed"), (C.HI_DANGER_C, "danger line, 41 °C")],
               full.date.iloc[-1], min_gap_frac=0.135, dx=pd.Timedelta(days=2))
    fig.savefig(F / "poc_case_study.png", dpi=300)
    plt.close(fig)


def station_figure():
    p = pd.read_csv(T / "station_improvement_lead2.csv")
    fig, (ax,) = frame("Where the correction helps: change in error by station",
                       note_text(", daily max heat index, 2 days ahead"), right=0.80)
    ax.grid(False)
    cmap = LinearSegmentedColormap.from_list("bo", ["#1f6fd0", "#f1f1f1", "#d9480f"])
    lim = max(5.0, float(np.nanpercentile(np.abs(p.improvement_pct_himax), 95)))
    norm = TwoSlopeNorm(vcenter=0.0, vmin=-lim, vmax=lim)
    sc = ax.scatter(p.lon, p.lat, c=p.improvement_pct_himax.clip(-lim, lim), cmap=cmap, norm=norm, s=70,
                    edgecolor="#52514e", linewidth=0.6, zorder=3)
    ax.set_xlabel("longitude (°E)")
    ax.set_ylabel("latitude (°N)")
    ax.set_aspect("equal", adjustable="datalim")
    ax.spines["left"].set_visible(True)
    cax = fig.add_axes([0.84, 0.22, 0.02, 0.55])
    cb = fig.colorbar(sc, cax=cax)
    cb.outline.set_visible(False)
    cb.set_label("error reduction (%)\nblue = worse, orange = better", color=MUTED, fontsize=11)
    cb.ax.tick_params(colors=MUTED, labelsize=11)
    fig.savefig(F / "poc_stations.png", dpi=300)
    plt.close(fig)


def main(argv):
    F.mkdir(parents=True, exist_ok=True)
    which = argv or ["tmax", "hi", "danger", "weeks", "case", "stations"]
    if "tmax" in which:
        lead_figure("lead_mae_tmax.csv", "Daily max temperature: forecast error by lead time",
                    "mean absolute error (°C)", "poc_lead_mae_tmax.png")
    if "hi" in which:
        lead_figure("lead_mae_hi.csv", "Daily max heat index: forecast error by lead time",
                    "mean absolute error (°C)", "poc_lead_mae_hi.png")
    if "danger" in which:
        danger_figure()
    if "weeks" in which:
        weeks_figure()
    if "case" in which:
        case_figure()
    if "stations" in which:
        station_figure()
    print("figures written to", F)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
