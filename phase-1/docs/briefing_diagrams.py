"""Diagrams for the SiteHeat idea briefing (called by build_briefing.py, or run on its own).

    python briefing_diagrams.py      -> docs/figures/*.png

Drawn with matplotlib on a white background in Segoe UI, 2400 px wide (8 in at 300 dpi).
Colours: orange #d9480f = the site layer (what the project adds; planned), blue #1f6fd0 = the
public / area layer that exists today, ink #0b0b0b and grey #6b6964 for everything else.

The diagrams show structure and plans, never results. Every label comes from the project's
fact sheet, the proposal deck or the proof-of-concept design; the source line on each figure
says which.
"""
import datetime as dt
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch, Polygon, Rectangle  # noqa: E402

HERE = Path(__file__).resolve().parent
FIG_DIR = HERE / "figures"

ORANGE, BLUE, INK, GREY = "#d9480f", "#1f6fd0", "#0b0b0b", "#6b6964"
ORANGE_T, BLUE_T, SOFT, LINE = "#fbe3d6", "#e4edfb", "#f1f2f4", "#d6d8dc"
ORANGE_INK, BLUE_INK = "#9a3209", "#164f96"
DPI, W = 300, 2400
FONT = "Segoe UI"
PT = DPI / 72.0                     # pixels per point

plt.rcParams.update({"font.family": FONT, "font.size": 10})


# ----------------------------------------------------------------------------- primitives
def _canvas(h):
    fig = plt.figure(figsize=(W / DPI, h / DPI), dpi=DPI, facecolor="white")
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, W)
    ax.set_ylim(h, 0)
    ax.axis("off")
    return fig, ax


def _box(ax, x, y, w, h, fc="white", ec=LINE, lw=1.4, r=16, ls="-", z=2):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle=f"round,pad=0,rounding_size={r}",
                                fc=fc, ec=ec, lw=lw, ls=ls, zorder=z))


def _t(ax, x, y, s, size=10, color=INK, bold=False, ha="left", va="top", italic=False, ls=1.22, z=6,
       rotation=0):
    return ax.text(x, y, s, fontsize=size, color=color, fontweight="bold" if bold else "normal",
                   ha=ha, va=va, fontstyle="italic" if italic else "normal", linespacing=ls, zorder=z,
                   family=FONT, rotation=rotation)


def _arrow(ax, p0, p1, color=GREY, lw=2.2, ms=16, z=3, cs=None, style="-|>"):
    kw = dict(arrowstyle=style, mutation_scale=ms, color=color, lw=lw, zorder=z, shrinkA=0, shrinkB=0)
    if cs:
        kw["connectionstyle"] = cs
    ax.add_patch(FancyArrowPatch(p0, p1, **kw))


def _badge(ax, x, y, n, color=INK, r=25, size=10):
    ax.add_patch(Circle((x, y), r, fc=color, ec="none", zorder=8))
    _t(ax, x, y + 1, str(n), size=size, color="white", bold=True, ha="center", va="center", z=9)


def _measure(fig, s, size, bold=False):
    r = fig.canvas.get_renderer()
    t = fig.text(0, 0, s, fontsize=size, fontweight="bold" if bold else "normal", family=FONT)
    w = t.get_window_extent(renderer=r).width
    t.remove()
    return w


def _wrap(fig, s, size, max_px, bold=False):
    """Greedy word wrap by measured width (pixels at 300 dpi)."""
    out = []
    for para in s.split("\n"):
        line = ""
        for wd in para.split():
            cand = (line + " " + wd).strip()
            if line and _measure(fig, cand, size, bold) > max_px:
                out.append(line)
                line = wd
            else:
                line = cand
        out.append(line)
    return "\n".join(out)


def _lines_h(text, size, ls=1.22):
    return (text.count("\n") + 1) * size * ls * PT


def _header(ax, title, subtitle=None):
    _t(ax, 80, 52, title, size=15, bold=True)
    if subtitle:
        _t(ax, 80, 132, subtitle, size=10.5, color=GREY)


def _footer(fig, ax, y, text, size=8.6):
    _t(ax, 80, y, _wrap(fig, text, size, W - 160), size=size, color=GREY, ls=1.25)


def _save(fig, name):
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    path = FIG_DIR / name
    fig.savefig(path, dpi=DPI, facecolor="white")
    plt.close(fig)
    return path


STYLE = {  # chip kind -> (fill, edge, line width, title colour, line style)
    "blue": (BLUE_T, BLUE, 1.6, BLUE_INK, "-"),
    "orange": (ORANGE_T, ORANGE, 2.8, ORANGE_INK, "-"),
    "grey": ("white", GREY, 1.3, INK, (0, (4, 3))),
    "ink": ("white", INK, 1.6, INK, "-"),
}


def _card(fig, ax, x, y, w, kind, title, body, h=None, pad=20, tsize=10.5, bsize=9.2, badge=None):
    """A rounded card with a bold title and a grey body; returns its height."""
    fc, ec, lw, tc, ls = STYLE[kind]
    left = x + pad + (50 if badge is not None else 0)
    inner = w - (left - x) - pad
    tt = _wrap(fig, title, tsize, inner, bold=True)
    bb = _wrap(fig, body, bsize, inner) if body else ""
    need = pad + _lines_h(tt, tsize) + (8 + _lines_h(bb, bsize) if bb else 0) + pad
    h = max(h or 0, need)
    _box(ax, x, y, w, h, fc=fc, ec=ec, lw=lw, ls=ls)
    if badge is not None:
        _badge(ax, x + pad + 22, y + pad + 24, badge, color=ORANGE if kind == "orange" else INK)
    _t(ax, left, y + pad, tt, size=tsize, color=tc, bold=True)
    if bb:
        _t(ax, left, y + pad + _lines_h(tt, tsize) + 8, bb, size=bsize, color=GREY if kind != "orange" else INK)
    return h


def _card_height(fig, w, title, body, pad=20, tsize=10.5, bsize=9.2, badge=False):
    inner = w - 2 * pad - (50 if badge else 0)
    tt = _wrap(fig, title, tsize, inner, bold=True)
    bb = _wrap(fig, body, bsize, inner) if body else ""
    return pad + _lines_h(tt, tsize) + (8 + _lines_h(bb, bsize) if bb else 0) + pad


def _legend(ax, x, y, items):
    """items: (kind, label). Drawn right to left from x (right edge)."""
    for kind, label in reversed(items):
        fc, ec, lw, _, ls = STYLE[kind]
        t = _t(ax, x, y, label, size=9.2, color=GREY, ha="right", va="center")
        fig = ax.figure
        wpx = _measure(fig, label, 9.2)
        _box(ax, x - wpx - 62, y - 17, 46, 34, fc=fc, ec=ec, lw=min(lw, 2.0), ls=ls, r=8)
        x = x - wpx - 110
        del t


# ----------------------------------------------------------------------------- a. scale ladder
LADDER = [
    ("Country", "all of India", [
        ("blue", "ILO and Lancet Countdown estimates", "modelled working hours lost, as national totals"),
        ("blue", "NDMA advisory for gig platforms", "national advice; applies during IMD orange and red alerts"),
    ]),
    ("State", "or meteorological sub-division", [
        ("blue", "IMD heat-wave declaration", "per sub-division, from station maximum air temperature only"),
        ("blue", "Odisha clock rule, 2026", "no work in harsh sun 11 am to 3 pm, 1 April to 15 June"),
    ]),
    ("District", "", [
        ("blue", "IMD district warnings", "district-wise heat-wave warnings from state centres"),
        ("blue", "SHRAM (UC Berkeley IECC)", "worker heat forecasts 1, 3 and 7 days ahead, over 700 districts"),
        ("blue", "CEEW heat-risk index", "734 districts ranked by risk; an index, not a forecast"),
    ]),
    ("City ward", "", [
        ("blue", "CHAITRA atlas (UC Berkeley IECC)", "ward-level heat-risk support for city officials"),
        ("blue", "CEEW ward-level assessments", "stated aim: help enable 300+ local heat plans by 2027"),
    ]),
    ("Building", "", [
        ("blue", "Sunny Lives (SEEDS and Microsoft)", "heat-risk scores for homes in slums, Delhi and Nagpur"),
    ]),
    ("Workplace", "where the work happens", [
        ("orange", "This project: planned, not built", "a logger at the site, a 1–5 day site forecast and a work-rest plan"),
        ("grey", "Research campaigns only", "site WBGT measured at 18 Indian workplaces, 2012–13"),
        ("grey", "Not found in the sources opened", "routine site measurement, or a forecast checked on site"),
    ]),
]


def draw_scale_ladder():
    fig, ax = _canvas(1700)
    _header(ax, "Where each heat tool works, from country to workplace",
            "Heat information for India found in the project's fact review, placed by the smallest area each "
            "one covers")
    _legend(ax, W - 80, 228, [("blue", "public or area information, exists today"),
                              ("orange", "site layer this project adds (planned)"),
                              ("grey", "other")])
    x_chip0, x_chip1, gap = 600, W - 80, 26
    cw = (x_chip1 - x_chip0 - 2 * gap) / 3
    y = 290
    rail_x = 118
    centres = []
    for i, (name, sub, chips) in enumerate(LADDER):
        h = max(_card_height(fig, cw, c[1], c[2]) for c in chips)
        h = max(h, 132)
        last = i == len(LADDER) - 1
        if last:   # the target rung: a light orange band behind it
            ax.add_patch(Rectangle((60, y - 18), W - 120, h + 36, fc="#fdf1ea", ec="none", zorder=0))
        cy = y + h / 2
        centres.append(cy)
        _t(ax, 160, cy - (16 if sub else 0), name, size=12.5, bold=True, va="center",
           color=ORANGE_INK if last else INK)
        if sub:
            _t(ax, 160, cy + 30, sub, size=9.2, color=GREY, va="center")
        for j, (kind, title, body) in enumerate(chips):
            _card(fig, ax, x_chip0 + j * (cw + gap), y, cw, kind, title, body, h=h)
        y += h + 40
    # the rail: a line through the rung markers, an arrow pointing to the finer end
    ax.plot([rail_x, rail_x], [centres[0], centres[-1]], color=LINE, lw=5, zorder=1, solid_capstyle="round")
    for k, cy in enumerate(centres):
        last = k == len(centres) - 1
        ax.add_patch(Circle((rail_x, cy), 17 if not last else 21, fc=ORANGE if last else "white",
                            ec=ORANGE if last else GREY, lw=2.2, zorder=4))
    _t(ax, 58, (centres[0] + centres[-1]) / 2, "smaller area  →", size=9.2, color=GREY, ha="center",
       va="center", rotation=-90)
    _footer(fig, ax, y + 6,
            "Placed by the smallest area each tool covers, from the sources opened in the project's fact review "
            "(24 Nov 2026). A gap on a rung is absence in those sources, not proof that nothing exists. Sources: "
            "ILO 2019; Lancet Countdown 2025; Mongabay-India 2025; IMD FAQ on heat wave; OrissaPOST 2026; UC "
            "Berkeley IECC (SHRAM, CHAITRA); CEEW 2025; Microsoft Source Asia 2022; Venugopal et al. 2015.")
    return _save(fig, "scale_ladder.png")


# ----------------------------------------------------------------------------- b. proof-of-concept pipeline
def draw_poc_pipeline():
    H = 1500
    fig, ax = _canvas(H)
    _header(ax, "Proof of concept: correcting a free forecast at Indian weather stations",
            "A backtest on public data. The 2026 test season was kept out of training, and the corrected "
            "forecast is compared with two baselines.")
    x0, x1 = 560, W - 90                       # time axis: 1 Jan 2024 to 1 Jul 2026
    d0, d1 = dt.date(2024, 1, 1), dt.date(2026, 7, 1)

    def X(d):
        return x0 + (x1 - x0) * (d - d0).days / (d1 - d0).days

    # time header
    yh = 240
    for yr, a, b in ((2024, dt.date(2024, 1, 1), dt.date(2025, 1, 1)),
                     (2025, dt.date(2025, 1, 1), dt.date(2026, 1, 1)),
                     (2026, dt.date(2026, 1, 1), dt.date(2026, 7, 1))):
        _box(ax, X(a) + 3, yh, X(b) - X(a) - 6, 52, fc=SOFT, ec="none", r=8)
        _t(ax, (X(a) + X(b)) / 2, yh + 26, str(yr) if yr != 2026 else "2026 (Jan–Jun)", size=9.6, color=GREY,
           ha="center", va="center", bold=True)
    for d in (dt.date(2025, 1, 1), dt.date(2026, 1, 1)):
        ax.plot([X(d), X(d)], [yh + 58, 1010], color=LINE, lw=1.2, ls=(0, (3, 3)), zorder=0)

    # lanes 1 and 2: the public data
    lanes = [("Observed", "NOAA GHCNh, hourly",
              "air temperature and dew point at Indian weather stations, every hour"),
             ("Forecast", "Open-Meteo Previous Runs",
              "archived forecasts for the same hours, made 1, 2, 3, 4 and 5 days ahead")]
    y = 330
    for name, src, desc in lanes:
        _t(ax, 80, y + 8, name, size=11, bold=True)
        _t(ax, 80, y + 58, src, size=9.2, color=BLUE_INK)
        _box(ax, x0, y, x1 - x0, 96, fc=BLUE_T, ec=BLUE, lw=1.6, r=12)
        _t(ax, x0 + 24, y + 48, desc, size=9.8, color=INK, va="center")
        y += 126
    # step 1: join by hour
    yj = y + 6
    _badge(ax, x0 + 32, yj + 46, 1)
    _box(ax, x0, yj, x1 - x0, 92, fc="white", ec=INK, lw=1.6, r=12)
    _t(ax, x0 + 74, yj + 46, "Join by hour:", size=10.5, bold=True, va="center")
    _t(ax, x0 + 74 + _measure(fig, "Join by hour: ", 10.5, True), yj + 46,
       "each observed hour is paired with the forecasts made for it, one to five days earlier", size=9.8,
       va="center")
    _t(ax, 80, yj + 22, "Joined", size=11, bold=True)
    _arrow(ax, (W / 2, y - 26), (W / 2, yj - 4), color=GREY, lw=2.0)
    # lane 3: train and test bands
    yb = yj + 150
    hb = 210
    _t(ax, 80, yb + 8, "Used for", size=11, bold=True)
    tr_a, tr_b = X(dt.date(2024, 1, 1)), X(dt.date(2026, 1, 1))
    te_a, te_b = X(dt.date(2026, 3, 1)), X(dt.date(2026, 7, 1))
    _box(ax, tr_a, yb, tr_b - tr_a - 8, hb, fc=ORANGE_T, ec=ORANGE, lw=2.4, r=14)
    _badge(ax, tr_a + 44, yb + 46, 2, color=ORANGE)
    _t(ax, tr_a + 86, yb + 24, "Train on 2024–2025", size=11.5, bold=True, color=ORANGE_INK)
    _t(ax, tr_a + 86, yb + 80, _wrap(fig, "learn how the forecast misses at each station: by hour of day, "
                                          "season and how many days ahead", 9.8, tr_b - tr_a - 140),
       size=9.8)
    _box(ax, te_a, yb, te_b - te_a, hb, fc="white", ec=INK, lw=2.2, r=14)
    _badge(ax, te_a + 36, yb + 46, 4)
    _t(ax, te_a + 70, yb + 24, "Test", size=11.5, bold=True)
    _t(ax, te_a + 20, yb + 86, "1 Mar–30 Jun\n2026", size=9.8, ls=1.15)
    _t(ax, te_a + 20, yb + 152, "never seen in\ntraining", size=8.8, color=GREY, ls=1.1)
    _arrow(ax, (W / 2, yj + 92), (W / 2, yb - 6), color=GREY, lw=2.0)
    # step 3: the learned correction is applied to the test-season forecasts
    yc = yb + hb + 64
    _arrow(ax, ((tr_a + tr_b) / 2 + 300, yb + hb), ((te_a + te_b) / 2, yb + hb + 4), color=ORANGE, lw=2.6,
           ms=20, cs="arc,angleA=-90,angleB=-90,armA=56,armB=56,rad=18")
    _badge(ax, (tr_a + tr_b) / 2 + 380, yc - 8, 3, color=ORANGE)
    _t(ax, (tr_a + tr_b) / 2 + 420, yc - 8, "Correct: the learned errors are applied to the 2026 forecasts",
       size=10, color=ORANGE_INK, bold=True, va="center")
    # step 5: compare
    ycmp = yc + 70
    _box(ax, 80, ycmp, W - 160, 230, fc="white", ec=INK, lw=1.6, r=14)
    _badge(ax, 132, ycmp + 50, 5)
    _t(ax, 176, ycmp + 28, "Compare errors on the test season, for each lead time (1 to 5 days ahead)", size=11,
       bold=True)
    chips = [("orange", "The corrected forecast", "the method being tested"),
             ("blue", "The uncorrected public forecast", "what anyone can get for free today"),
             ("grey", "Persistence", "assume the day repeats the one observed that many days earlier")]
    cw = (W - 160 - 2 * 40 - 2 * 24) / 3
    for j, (kind, title, body) in enumerate(chips):
        _card(fig, ax, 120 + j * (cw + 24), ycmp + 92, cw, kind, title, body, h=112, pad=16, tsize=10,
              bsize=9)
    _footer(fig, ax, ycmp + 262,
            "Data: NOAA NCEI Global Historical Climatology Network hourly (GHCNh); Open-Meteo Previous Runs API. "
            "This is a diagram of the method, not a result. Stations are not workplaces, and the heat index (air "
            "temperature and humidity) is not WBGT, which needs a globe temperature. One test season.")
    return _save(fig, "poc_pipeline.png")


# ----------------------------------------------------------------------------- c. suggested plan (timeline)
DEFAULT_PLAN = [
    ("Build and check loggers", [(dt.date(2026, 12, 1), dt.date(2026, 12, 26),
                                  "Build 10–20 loggers, then 1 week side by side with a reference meter")]),
    ("Measure at sites", [(dt.date(2026, 12, 28), dt.date(2027, 2, 8),
                           "About 15 winter-hot sites for 6 weeks: kitchens, bakeries, laundries, workshops")]),
    ("'Weeks, not forever' test", [(dt.date(2027, 1, 4), dt.date(2027, 2, 15),
                                    "Calibrate 3–4 weeks, then forecast the next weeks without the logger")]),
    ("User testing", [(dt.date(2027, 1, 11), dt.date(2027, 2, 15),
                       "20–30 workers, 2–3 supervisors, 1 civic contact; aim for a letter of intent")]),
]
DEFAULT_DATES = [(dt.date(2026, 12, 15), "Phase 1 results\n(mid-December)"),
                 (dt.date(2027, 2, 22), "Phase 2 due\n22 Feb"),
                 (dt.date(2027, 3, 15), "South Asia final,\nMumbai (March)"),
                 (dt.date(2027, 5, 20), "Global Finale\n20–21 May")]


def draw_plan_timeline(plan=None, dates=None):
    plan = plan or DEFAULT_PLAN
    dates = dates or DEFAULT_DATES
    rows = len(plan)
    H = 330 + rows * 150 + 330
    fig, ax = _canvas(H)
    _header(ax, "Suggested plan, December 2026 to May 2027",
            "Milestones suggested in the proposal deck for the team to confirm or change. Competition dates are "
            "fixed by the organisers.")
    x0, x1 = 600, W - 80
    d0, d1 = dt.date(2026, 12, 1), dt.date(2027, 6, 1)

    def X(d):
        return x0 + (x1 - x0) * (d - d0).days / (d1 - d0).days

    yh = 230
    m = d0
    while m < d1:
        n = dt.date(m.year + (m.month == 12), m.month % 12 + 1, 1)
        _box(ax, X(m) + 3, yh, X(n) - X(m) - 6, 52, fc=SOFT, ec="none", r=8)
        _t(ax, (X(m) + X(n)) / 2, yh + 26, m.strftime("%b %Y"), size=9.6, color=GREY, ha="center",
           va="center", bold=True)
        ax.plot([X(n), X(n)], [yh + 58, yh + 70 + rows * 150 + 150], color=LINE, lw=1, ls=(0, (3, 3)),
                zorder=0)
        m = n
    y = yh + 92
    for name, bars in plan:
        _t(ax, 80, y + 34, name.replace("'", "‘", 1).replace("'", "’", 1), size=10.5, bold=True, va="center")
        for a, b, lab in bars:
            _box(ax, X(a), y + 8, max(X(b) - X(a), 20), 54, fc=ORANGE_T, ec=ORANGE, lw=1.8, r=12)
            _t(ax, X(b) + 18, y + 35, _wrap(fig, lab, 9.2, x1 - X(b) - 30), size=9.2, color=INK, va="center",
               ls=1.15)
        y += 150
    # fixed competition dates
    _t(ax, 80, y + 30, "Competition dates", size=10.5, bold=True, va="center")
    for d, lab in dates:
        xd = X(d)
        ax.add_patch(Polygon([(xd, y + 6), (xd + 22, y + 30), (xd, y + 54), (xd - 22, y + 30)], closed=True,
                             fc=INK, ec="none", zorder=5))
        ha = "center"
        xt = xd
        if xd > x1 - 140:
            ha, xt = "right", xd + 22
        _t(ax, xt, y + 74, lab, size=9, color=GREY, ha=ha, ls=1.15)
    _footer(fig, ax, y + 190,
            "Bars: suggested milestones from the proposal deck (deck/build_deck.py), to be confirmed by the team. "
            "Diamonds: competition dates from the project brief; the March final and the mid-December results are "
            "shown mid-month because no exact day is given.")
    return _save(fig, "plan_timeline.png")


# ----------------------------------------------------------------------------- d. why it persists
CHAIN = [
    ("Heat builds at the site", "Stoves, ovens, furnaces, tin roofs and sun. Measured hotter-season WBGT reached "
     "34.8 °C in hotels and 34.0 °C in bakeries.", "Venugopal et al. 2015"),
    ("Nobody measures it there", "Heat-wave warnings stop at the district. IMD declares a heat wave from station "
     "maximum air temperature only.", "IMD FAQ on heat wave"),
    ("Rules follow the clock or the district", "Odisha: no work in harsh sun 11 am–3 pm, outdoors only. 42% of the "
     "workers measured were above the limit even in the cooler season.", "OrissaPOST 2026; Venugopal 2015"),
    ("The employer sets the hours", "54.2% of outdoor and 64.4% of indoor workers never adjust their hours; the "
     "authors attribute this to employer-set schedules.", "IIED 2026"),
    ("Rest costs pay, so work goes on", "In Delhi, each 1 °C of wet-bulb cut net earnings by 19 percentage points, "
     "but going to work fell by only 2.", "Das and Somanathan 2024"),
]


def draw_root_causes():
    H = 1180
    fig, ax = _canvas(H)
    _header(ax, "Why heat at a workplace goes unmanaged: a chain of causes",
            "Each link is a checked fact from the project's fact sheet. The planned project acts on links 2 to 4; "
            "it does not fix pay.")
    n = len(CHAIN)
    gap = 64
    bw = (W - 160 - (n - 1) * gap) / n
    y = 240
    hs = [_card_height(fig, bw, t, b + "\n" + s, pad=22, tsize=11, bsize=9.2, badge=True) for t, b, s in CHAIN]
    h = max(hs) + 10
    for i, (title, body, src) in enumerate(CHAIN):
        x = 80 + i * (bw + gap)
        kind = "ink"
        _box(ax, x, y, bw, h, fc="white", ec=INK if i in (1, 2, 3) else GREY, lw=1.6, r=16)
        _badge(ax, x + 44, y + 46, i + 1)
        tt = _wrap(fig, title, 11, bw - 110, bold=True)
        _t(ax, x + 84, y + 24, tt, size=11, bold=True)
        ty = y + 24 + max(_lines_h(tt, 11), 60) + 14
        bb = _wrap(fig, body, 9.2, bw - 44)
        _t(ax, x + 22, ty, bb, size=9.2, color=INK)
        _t(ax, x + 22, y + h - 22, src, size=8.4, color=GREY, va="bottom", italic=True)
        if i < n - 1:
            _arrow(ax, (x + bw + 6, y + h / 2), (x + bw + gap - 6, y + h / 2), color=GREY, lw=2.4, ms=18)
        del kind
    # brackets underneath
    yb = y + h + 40
    xa, xb = 80 + 1 * (bw + gap), 80 + 3 * (bw + gap) + bw
    ax.plot([xa, xa, xb, xb], [yb, yb + 26, yb + 26, yb], color=ORANGE, lw=3, zorder=3)
    _box(ax, xa, yb + 56, xb - xa, 140, fc=ORANGE_T, ec=ORANGE, lw=2.4, r=14)
    _t(ax, xa + 28, yb + 80, "Where the planned project acts", size=11, bold=True, color=ORANGE_INK)
    _t(ax, xa + 28, yb + 134, _wrap(fig, "Measure heat at the site, forecast it 1–5 days ahead, and send a work-rest "
                                         "plan to whoever sets the shift.", 9.8, xb - xa - 56), size=9.8)
    xc, xd = 80 + 4 * (bw + gap), 80 + 4 * (bw + gap) + bw
    ax.plot([xc, xc, xd, xd], [yb, yb + 26, yb + 26, yb], color=GREY, lw=2.2, ls=(0, (4, 3)), zorder=3)
    _box(ax, xc, yb + 56, xd - xc, 140, fc="white", ec=GREY, lw=1.4, ls=(0, (4, 3)), r=14)
    _t(ax, xc + 22, yb + 80, "Not fixed by a forecast", size=11, bold=True, color=INK)
    _t(ax, xc + 22, yb + 134, _wrap(fig, "The pilot will record whether rest costs workers pay.", 9.8,
                                    xd - xc - 44), size=9.8)
    _footer(fig, ax, yb + 232,
            "Sources: Venugopal et al. 2015 (18 workplaces, fieldwork 2012–13, US ACGIH limit); IMD FAQ on heat "
            "wave; OrissaPOST 2026; IIED 2026 (Agra, Ajmer, Delhi survey); Das and Somanathan 2024 (Delhi, one "
            "month of 2019). The chain is a reading of these sources, not a measured causal model.")
    return _save(fig, "why_it_persists.png")


def draw_all(plan=None, dates=None):
    return [draw_scale_ladder(), draw_poc_pipeline(), draw_plan_timeline(plan, dates), draw_root_causes()]


if __name__ == "__main__":
    for p in draw_all():
        print("saved", p)
