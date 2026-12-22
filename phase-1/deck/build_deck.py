"""Builds the Phase 1 proposal deck (PPTX) from the evidence, the proof of concept and the team's own words.

    python build_deck.py            -> deck/out/SiteHeat_Phase1_Proposal.pptx
    powershell -File export_pdf.ps1 -> PDF (and PNG previews) through PowerPoint

Inputs (all optional except the mockups; anything missing shows as a clearly marked gap):
    data/team_text.json   the team's own words, one entry per yellow box (empty = yellow prompt box)
    data/poc.json         headline numbers from prototype/results (filled after the backtest)
    data/bom.json         parts list with prices (filled after the price check)
    ../mockups/*.png, figures/evidence/*.png, ../prototype/results/figures/*.png

Competition rule: generative AI may not write substantive parts of the deliverable. Everything this
script writes is sourced evidence, data, results of the AI-assisted prototype, structure, or labels.
The sentences that state the team's problem framing, idea, plan, impact and scaling are the team's,
and come only from data/team_text.json.
"""
import json
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.dml import MSO_LINE_DASH_STYLE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / "out"
DATA = HERE / "data"
MOCK = ROOT / "mockups"
EVID = HERE / "figures" / "evidence"
POCF = ROOT / "prototype" / "results" / "figures"

FONT, FONT_SB = "Segoe UI", "Segoe UI Semibold"
INK, INK2, MUTED, LINE, SOFT = "0B0B0B", "52514E", "6B6964", "D6D8DC", "F1F2F4"
ACCENT, BLUE, RED = "D9480F", "1F6FD0", "D03B3B"
TEAM_FILL, TEAM_LINE, TEAM_INK = "FFF6DC", "E0A100", "7A5300"
SW, SH = 13.333, 7.5
LM, RM = 0.55, 0.55
CW = SW - LM - RM


def load(name, default):
    p = DATA / name
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return default


TEAM = load("team_text.json", {})
OUTLINE = load("outline.json", {})   # AI-made bullet outlines: shown in yellow, never as finished text
POC = load("poc.json", {})
BOM = load("bom.json", {})
GAPS = []          # team boxes still empty, reported at the end
PROMPTS = {}       # key -> (page, prompt), for the writing sheet
FIELDS = {}        # key -> where the box sits, so harvest_team_text.py can read a team-edited copy back
PAGE = [0]


# ----------------------------------------------------------------------------- primitives
def rgb(h):
    return RGBColor.from_string(h)


def _run(p, text, size=12, color=INK, bold=False, italic=False, font=FONT):
    r = p.add_run()
    r.text = text
    f = r.font
    f.size, f.bold, f.italic, f.name = Pt(size), bold, italic, font
    f.color.rgb = rgb(color)
    return r


def para(tf, runs, first=False, align=PP_ALIGN.LEFT, after=0, before=0, line=None, bullet=False, indent=0.17):
    """runs: str, or list of (text, dict(size, color, bold, italic, font))."""
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    p.space_after, p.space_before = Pt(after), Pt(before)
    if line:
        p.line_spacing = line
    if isinstance(runs, str):
        runs = [(runs, {})]
    for text, st in runs:
        _run(p, text, **st)
    if bullet:
        pPr = p._p.get_or_add_pPr()
        pPr.set("marL", str(int(Inches(indent))))
        pPr.set("indent", str(-int(Inches(indent))))
        buClr = etree.SubElement(pPr, qn("a:buClr"))
        etree.SubElement(buClr, qn("a:srgbClr"), val=MUTED)
        etree.SubElement(pPr, qn("a:buFont"), typeface="Arial")
        etree.SubElement(pPr, qn("a:buChar"), char="•")
    return p


def textbox(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP, margin=0.0, name=None):
    s = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = s.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = anchor
    if name:
        s.name = name
    return s, tf


def text(slide, x, y, w, h, s, size=12, color=INK, bold=False, italic=False, font=FONT,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, line=None):
    shp, tf = textbox(slide, x, y, w, h, anchor=anchor)
    for i, chunk in enumerate(s.split("\n")):
        para(tf, [(chunk, dict(size=size, color=color, bold=bold, italic=italic, font=font))],
             first=(i == 0), align=align, line=line)
    return shp


def shape(slide, x, y, w, h, fill=None, line=None, lw=0.75, dash=False, radius=0.06,
          kind=MSO_SHAPE.ROUNDED_RECTANGLE, name=None):
    s = slide.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    if kind == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = radius
    if fill:
        s.fill.solid()
        s.fill.fore_color.rgb = rgb(fill)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = rgb(line)
        s.line.width = Pt(lw)
        if dash:
            s.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    else:
        s.line.fill.background()
    s.shadow.inherit = False
    if name:
        s.name = name
    tf = s.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    return s


def picture(slide, path, x, y, w=None, h=None):
    path = Path(path)
    if not path.exists():
        hh = h or (w * 0.625 if w else 3)
        ww = w or hh / 0.625
        s = shape(slide, x, y, ww, hh, fill=SOFT, line=LINE, dash=True)
        tf = s.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        para(tf, [(f"Figure pending: {path.name}", dict(size=11, color=MUTED, italic=True))], first=True,
             align=PP_ALIGN.CENTER)
        return s
    kw = {}
    if w:
        kw["width"] = Inches(w)
    if h:
        kw["height"] = Inches(h)
    return slide.shapes.add_picture(str(path), Inches(x), Inches(y), **kw)


def caption(slide, x, y, w, main, source=None, h=0.6, size=9.5):
    shp, tf = textbox(slide, x, y, w, h)
    para(tf, [(main, dict(size=size, color=INK2))], first=True, line=1.05)
    if source:
        para(tf, [(source, dict(size=8.5, color=MUTED))], before=1)
    return shp


# ----------------------------------------------------------------------------- page furniture
def new_slide(prs, kicker, title, subtitle=None, n=None):
    PAGE[0] = n
    s = prs.slides.add_slide(prs.slide_layouts[6])
    bg = s.background.fill
    bg.solid()
    bg.fore_color.rgb = rgb("FFFFFF")
    shp, tf = textbox(s, LM, 0.32, CW, 0.3)
    r = para(tf, [(kicker.upper(), dict(size=10, color=ACCENT, bold=True))], first=True)
    for run in r.runs:
        run.font._element.set("spc", "120")
    text(s, LM, 0.55, CW, 0.6, title, size=26, font=FONT_SB, color=INK)
    if subtitle:
        text(s, LM, 1.08, CW, 0.4, subtitle, size=14, color=INK2)
    # footer
    text(s, LM, SH - 0.38, 8, 0.25, "Global Sustainability Challenge 2026–27  ·  Phase 1 proposal  ·  "
         "Adaptation & Resilience: heat", size=8.5, color=MUTED)
    if n is not None:
        text(s, SW - RM - 1, SH - 0.38, 1, 0.25, str(n), size=8.5, color=MUTED, align=PP_ALIGN.RIGHT)
    return s


def label(slide, x, y, w, s, color=INK2):
    shp, tf = textbox(slide, x, y, w, 0.25)
    r = para(tf, [(s.upper(), dict(size=9, color=color, bold=True))], first=True)
    for run in r.runs:
        run.font._element.set("spc", "80")
    return shp


REDUNDANT_HEADINGS = {"executive summary", "use of generative ai", "resources and partners",
                      "steps to bring it to users", "who benefits and what changes", "what success looks like",
                      "our scaling plan", "what is new"}


def _fit(lines, w, h, size, floor=8.5):
    """Shrink the font until the estimated text height fits the box (Segoe UI, about 0.5 em per character)."""
    import math
    while size > floor:
        cpl = max(8, (w - 0.05) / (0.5 * size / 72))
        rows = sum(max(1, math.ceil(len(t) / cpl)) for t in lines)
        need = rows * 1.2 * size / 72 + len(lines) * 3 / 72
        if need <= h - 0.05:
            break
        size -= 0.5
    return size


def _runs(body, size, first, leadins):
    import re
    if first and len(body.split()) <= 7 and not body.rstrip().endswith((".", ":", ";")):
        return [(body, dict(size=size, color=INK, bold=True))]
    if leadins:
        m = re.match(r"^(\d+\.\s+[^.:]{1,40}[.:])\s+(.*)$", body) or re.match(r"^([^.:]{2,48}:)\s+(.*)$", body)
        if not m:
            m = re.match(r"^([^.:]{2,48}\.)\s+(.*)$", body)
            if m and len(m.group(1).split()) > 5:
                m = None
        if m:
            return [(m.group(1) + " ", dict(size=size, color=INK, bold=True)), (m.group(2), dict(size=size, color=INK))]
    return [(body, dict(size=size, color=INK))]


def team(slide, key, x, y, w, h, prompt, size=11, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, leadins=True):
    """The team's own words. Empty -> yellow prompt box. Filled -> plain text, same place."""
    PROMPTS.setdefault(key, (PAGE[0], prompt))
    FIELDS[key] = {"kind": "shape", "slide": PAGE[0], "shape": f"TEAM_{key}", "prompt": prompt}
    val = TEAM.get(key, "")
    if isinstance(val, list):
        val = "\n".join(val)
    if val.strip():
        shp, tf = textbox(slide, x, y, w, h, anchor=anchor, name=f"TEAM_{key}")
        lines = [t for t in val.strip().split("\n") if t.strip()]
        if len(lines) > 1 and lines[0].strip().lower() in REDUNDANT_HEADINGS:
            lines = lines[1:]
        size = _fit(lines, w, h, size)
        for i, chunk in enumerate(lines):
            bullet = chunk.startswith("- ")
            body = chunk[2:] if bullet else chunk
            para(tf, _runs(body, size, i == 0 and len(lines) > 1, leadins), first=(i == 0), align=align,
                 after=3, line=1.06, bullet=bullet)
        return shp
    GAPS.append(key)
    s = shape(slide, x, y, w, h, fill=TEAM_FILL, line=TEAM_LINE, lw=1.1, dash=True, radius=0.04,
              name=f"TEAM_{key}")
    tf = s.text_frame
    tf.vertical_anchor = MSO_ANCHOR.TOP
    tf.margin_left = tf.margin_right = Inches(0.1)
    tf.margin_top = tf.margin_bottom = Inches(0.07)
    out = OUTLINE.get(key, "").strip()
    if out:
        para(tf, [(OUTLINE_LABEL, dict(size=8.5, color=TEAM_INK, bold=True))], first=True)
        for chunk in out.split("\n"):
            b = chunk.startswith("- ")
            para(tf, [(chunk[2:] if b else chunk, dict(size=min(size, 10.5) - (0.5 if w < 2 else 0),
                                                        color=INK2))], before=2, line=1.04, bullet=b,
                 indent=0.14)
        return s
    para(tf, [("✍ YOUR WORDS", dict(size=8.5, color=TEAM_INK, bold=True))], first=True)
    para(tf, [(prompt, dict(size=min(size, 10.5), color=MUTED, italic=True))], before=2, line=1.05)
    return s


OUTLINE_LABEL = "✍ OUTLINE · REWRITE IN YOUR OWN WORDS"


def stat(slide, x, y, w, h, number, lab, source, num_size=26, accent=ACCENT):
    shape(slide, x, y + 0.04, 0.055, h - 0.08, fill=accent, kind=MSO_SHAPE.RECTANGLE)
    shp, tf = textbox(slide, x + 0.15, y, w - 0.15, h)
    para(tf, [(number, dict(size=num_size, color=INK, bold=True))], first=True, line=0.95)
    para(tf, [(lab, dict(size=10.5, color=INK2))], before=2, line=1.05)
    para(tf, [(source, dict(size=8, color=MUTED))], before=3)
    return shp


# ----------------------------------------------------------------------------- tables
NO_STYLE = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}"


def _cell_border(cell, color=LINE, w_pt=0.75):
    tcPr = cell._tc.get_or_add_tcPr()
    for tag in ("a:lnL", "a:lnR", "a:lnT", "a:lnB"):
        for e in tcPr.findall(qn(tag)):
            tcPr.remove(e)
    for i, tag in enumerate(("a:lnL", "a:lnR", "a:lnT", "a:lnB")):
        ln = etree.Element(qn(tag), w=str(int(w_pt * 12700)), cap="flat", cmpd="sng", algn="ctr")
        sf = etree.SubElement(ln, qn("a:solidFill"))
        etree.SubElement(sf, qn("a:srgbClr"), val=color)
        etree.SubElement(ln, qn("a:prstDash"), val="solid")
        tcPr.insert(i, ln)


def table(slide, x, y, col_w, rows, size=9.5, head=True, row_h=0.28, fills=None, team_cells=None,
          bold_col0=False, head_h=0.32, name=None):
    """rows: list of lists of str or list-of-runs. team_cells: {(r, c): (key, prompt)}."""
    nr, nc = len(rows), len(col_w)
    gf = slide.shapes.add_table(nr, nc, Inches(x), Inches(y), Inches(sum(col_w)), Inches(row_h * nr))
    if name:
        gf.name = name
    tbl = gf.table
    tblPr = tbl._tbl.tblPr
    tblPr.set("firstRow", "0")
    tblPr.set("bandRow", "0")
    sid = tblPr.find(qn("a:tableStyleId"))
    if sid is None:
        sid = etree.SubElement(tblPr, qn("a:tableStyleId"))
    sid.text = NO_STYLE
    for j, wv in enumerate(col_w):
        tbl.columns[j].width = Inches(wv)
    for i in range(nr):
        tbl.rows[i].height = Inches(head_h if (head and i == 0) else row_h)
        for j in range(nc):
            c = tbl.cell(i, j)
            c.margin_left = c.margin_right = Inches(0.06)
            c.margin_top = c.margin_bottom = Inches(0.035)
            c.vertical_anchor = MSO_ANCHOR.TOP
            fill = None
            if head and i == 0:
                fill = SOFT
            if fills and (i, j) in fills:
                fill = fills[(i, j)]
            tf = c.text_frame
            tf.word_wrap = True
            key = team_cells.get((i, j)) if team_cells else None
            if key:
                k, prompt = key
                PROMPTS.setdefault(k, (PAGE[0], f"{rows[i][0]}: {prompt}"))
                FIELDS[k] = {"kind": "cell", "slide": PAGE[0], "shape": name, "r": i, "c": j, "prompt": prompt}
                val = TEAM.get(k, "")
                out = OUTLINE.get(k, "").strip()
                if val.strip():
                    para(tf, [(val.strip(), dict(size=size, color=INK))], first=True, line=1.03)
                elif out:
                    GAPS.append(k)
                    fill = TEAM_FILL
                    para(tf, [("✍ OUTLINE", dict(size=size - 1.5, color=TEAM_INK, bold=True))], first=True)
                    for chunk in out.split("\n"):
                        b = chunk.startswith("- ")
                        para(tf, [(chunk[2:] if b else chunk, dict(size=size - 1, color=INK2))], line=1.02,
                             bullet=b, indent=0.12)
                else:
                    GAPS.append(k)
                    fill = TEAM_FILL
                    para(tf, [("✍ ", dict(size=size - 0.5, color=TEAM_INK, bold=True)),
                              (prompt, dict(size=size - 0.5, color=MUTED, italic=True))], first=True, line=1.03)
            else:
                v = rows[i][j]
                runs = v if isinstance(v, list) else [(v, {})]
                runs2 = []
                for t, st in runs:
                    st = dict(st)
                    st.setdefault("size", size)
                    st.setdefault("color", INK if (head and i == 0) or j == 0 else INK2)
                    st.setdefault("bold", (head and i == 0) or (bold_col0 and j == 0))
                    runs2.append((t, st))
                para(tf, runs2, first=True, line=1.03)
            if fill:
                c.fill.solid()
                c.fill.fore_color.rgb = rgb(fill)
            else:
                c.fill.background()
            _cell_border(c)
    return gf


# ----------------------------------------------------------------------------- content helpers
def poc(key, fmt="{}", missing="…"):
    v = POC.get(key)
    return fmt.format(v) if v is not None else missing


def build():
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(SW), Inches(SH)
    n = 0

    # ======================================================================= 1 TITLE
    n += 1
    PAGE[0] = n
    s = prs.slides.add_slide(prs.slide_layouts[6])
    shape(s, 0, 0, SW, 0.12, fill=ACCENT, kind=MSO_SHAPE.RECTANGLE)
    text(s, LM, 0.55, 8, 0.3, "GLOBAL SUSTAINABILITY CHALLENGE 2026–27  ·  PHASE 1 PROPOSAL", size=10.5,
         color=ACCENT, bold=True)
    team(s, "project_title", LM, 1.35, 8.1, 1.15,
         "Project title. \"SiteHeat\" is only a working name: keep it or choose your own.", size=40)
    team(s, "tagline", LM, 2.65, 8.1, 0.75, "One line under the title: what it does, and for whom.", size=17)
    label(s, LM, 3.75, 6, "Theme")
    text(s, LM, 4.0, 8, 0.45, "Adaptation & Resilience  ·  focus area: heat resilience", size=17, color=INK)
    label(s, LM, 4.75, 6, "Team")
    team(s, "team_block", LM, 5.0, 8.1, 1.25, "Team name, university, and members (name, year, discipline).",
         size=13)
    picture(s, MOCK / "alert_phone_only.png", 9.35, 0.55, h=6.15)
    text(s, 9.05, 6.75, 4.0, 0.3, "Design mockup of the planned alert (example values)", size=8.5,
         color=MUTED, align=PP_ALIGN.CENTER)

    # ======================================================================= 2 EXECUTIVE SUMMARY
    n += 1
    s = new_slide(prs, "Executive summary", "Executive Summary",
                  "The important points of the project, in brief", n)
    team(s, "exec_summary", LM, 1.65, 7.0, 5.1,
         "Five or six sentences: the problem in one sentence and whom it hurts; what you will build; "
         "what the proof of concept on pages 13–14 shows; what you will have tested by February; why it "
         "matters beyond your city. Use the numbers on the right.", size=13)
    xR, wR = 7.95, SW - RM - 7.95
    stat(s, xR, 1.6, wR, 1.22, "82% and 42%",
         "of measured workers were above the recommended WBGT heat-stress limit in the hotter and the cooler "
         "season (18 Indian workplaces, 442 workers)",
         "Venugopal et al. 2015 · fieldwork 2012–13 · different workers each season")
    stat(s, xR, 2.92, wR, 1.1, "700+ districts",
         "get worker heat forecasts from SHRAM, at district level. None of the Indian heat tools we reviewed "
         "measures heat at the workplace.", "UC Berkeley IECC · our review of sources, page 5 (absence, not proof)")
    stat(s, xR, 4.12, wR, 1.22, poc("exec_poc_number"),
         poc("exec_poc_label", missing="Proof of concept result pending (pages 13–14)."),
         poc("exec_poc_source", missing="Our proof of concept · NOAA station data · Open-Meteo forecast archive"),
         accent=BLUE)
    stat(s, xR, 5.44, wR, 1.15, BOM.get("tile_number", "…"),
         BOM.get("tile_label", "Parts cost per logger pending (page 12)."),
         BOM.get("tile_source", "Indian online prices, seen 24 Nov 2026"), accent=BLUE)

    # ======================================================================= 3 PROBLEM 1/3
    n += 1
    s = new_slide(prs, "Problem statement  ·  1 of 3", "Problem Statement",
                  "The problem, its root causes and its scale", n)
    label(s, LM, 1.6, 6, "The problem and its root causes")
    team(s, "problem", LM, 1.88, 5.9, 2.85,
         "Four or five sentences. Who, where, what happens to them, and why it keeps happening. Ask "
         "yourselves: who measures the heat at your site today? Who sets the hours? What happens to pay when "
         "work stops? Name your city and site type.", size=12)
    picture(s, EVID / "ev_winter_hot_workplaces.png", 6.75, 1.55, w=6.03)
    caption(s, 6.75, 5.33, 6.0,
            "Hotter-season WBGT measured indoors reached 34.8 °C in hotels and 34.0 °C in bakeries (construction: "
            "up to 31.9 °C). Even in the cooler season, 42% of the workers measured were above the limit.",
            "Venugopal et al. 2015, IJERPH 13(1):89 · 442 workers, 18 workplaces in Chennai, Tiruchirapalli, "
            "Bengaluru, Mumbai · limit = US ACGIH TLV · selected workplaces, not a national rate", h=0.75)
    y = 4.95
    w4 = 5.9 / 2 - 0.1
    stat(s, LM, y, w4, 1.3, "247 billion",
         "potential labour hours lost to heat in India in 2024; agriculture 66%, construction 20%",
         "Lancet Countdown India Data Sheet 2025 · modelled · 2024 was a record-hot year", num_size=22)
    stat(s, LM + w4 + 0.2, y, w4, 1.3, "5.8%",
         "of India's working hours projected lost to heat in 2030, equivalent to 34 million full-time jobs",
         "ILO 2019 · projection, work assumed in shade · not jobs lost", num_size=22)

    # ======================================================================= 4 PROBLEM 2/3
    n += 1
    s = new_slide(prs, "Problem statement  ·  2 of 3", "Problem Statement",
                  "Who it affects: user segments, persona, journey and market size", n)
    label(s, LM, 1.6, 4, "Persona" if TEAM.get("persona", "").strip() else "Persona (from your interviews)")
    team(s, "persona", LM, 1.88, 3.85, 2.55,
         "A real person you interviewed (change the name): age, job, site, hours, how they are paid, and "
         "the exact pain point in their own words. Who decides their schedule?", size=11)
    label(s, 4.6, 1.6, 8, "User journey on a hot day (illustrative, to be checked at the pilot sites)"
          if TEAM.get("journey_1", "").strip() else "User journey on a hot day (from your interviews or site visit)")
    stages = ["Before the shift", "Morning", "Hottest hours", "Afternoon", "Evening / end"]
    cw = (SW - RM - 4.6 - 0.05 * 4) / 5
    for i, st in enumerate(stages):
        xx = 4.6 + i * (cw + 0.05)
        sh = shape(s, xx, 1.88, cw, 0.36, fill=INK, kind=MSO_SHAPE.CHEVRON if i else MSO_SHAPE.PENTAGON)
        tf = sh.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        para(tf, [(st, dict(size=9.5, color="FFFFFF", bold=True))], first=True, align=PP_ALIGN.CENTER)
        team(s, f"journey_{i + 1}", xx, 2.3, cw, 2.13,
             f"{st}: what happens and where the heat builds; one decision that could change, and who makes it",
             size=10, leadins=False)
    label(s, LM, 4.62, 6, "User segments and market size")
    picture(s, EVID / "ev_district_risk.png", LM, 4.88, w=3.3)
    caption(s, LM + 3.42, 4.9, 2.85,
            "417 of 734 Indian districts are at high or very high heat risk, home to 76% of the population.",
            "CEEW 2025 · composite risk index, not a forecast or a workplace measurement", h=1.2)
    stat(s, 6.95, 4.9, 2.8, 1.45, "2.4 billion",
         "workers (71%) are likely exposed to excessive heat at some point at work; Asia–Pacific 74.7%",
         "ILO 2024 · modelled, 2020 · exposed is not harmed", num_size=20)
    team(s, "market", 9.95, 4.88, SW - RM - 9.95, 1.95,
         "Your own estimate for your area: how many kitchens, eateries, workshops or sites, and roughly how "
         "many workers. Say how you counted.", size=10)

    # ======================================================================= 5 PROBLEM 3/3
    n += 1
    s = new_slide(prs, "Problem statement  ·  3 of 3", "Problem Statement",
                  "Research: what exists today and where it falls short", n)
    rows = [
        ["Approach (source)", "Scale", "What it gives", "Measures at the workplace?", "Indoor workplaces?"],
        ["IMD heat-wave warnings (IMD FAQ)", "District, sub-division", "5-day heat-wave warnings, colour tiers; "
         "location temperature forecasts", "No", "Not designed for them"],
        ["SHRAM (UC Berkeley IECC)", "District, 700+", "Worker heat-stress forecasts 1, 3 and 7 days ahead, by "
         "work intensity, sun or shade", "No (none described)", "Not described"],
        ["CEEW heat-risk assessment (CEEW 2025)", "District, 734", "Composite risk ranking; not a forecast",
         "No", "No"],
        ["CHAITRA atlas (UC Berkeley IECC)", "City ward", "Heat-risk decision support for city officials", "No",
         "No"],
        ["Sunny Lives (SEEDS–Microsoft 2022)", "Building (homes)", "Heat-risk scores from roof type, density, "
         "vegetation", "No", "Homes, not workplaces"],
        ["HEAT-SHIELD, Europe (Morabito 2019)", "Europe, ~1,800 stations", "WBGT forecasts with personal "
         "work-break advice, up to 46 days", "No", "Sun or shade only"],
        ["Clock rules (Odisha 2026; NDMA advisory)", "State, platform", "No outdoor work 11 AM–3 PM (Odisha, "
         "1 Apr–15 Jun)", "No", "Outdoor sun only"],
        ["Singapore rule (Ministry of Manpower)", "Large outdoor sites", "On-site WBGT meter at construction "
         "sites of S$5 million+, shipyards, process plants; hourly checks; rest at WBGT 32 °C+", "Yes, large sites",
         "Outdoor work only"],
        [[("This project (planned)", dict(bold=True, color=ACCENT))], "Workplace",
         "Site forecast 1–5 days ahead and a work-rest plan, checked against an on-site logger",
         "Yes (planned)", "Yes (planned)"],
    ]
    table(s, LM, 1.55, [2.85, 1.6, 4.55, 1.6, 1.63], rows, size=9, row_h=0.27)
    label(s, LM, 5.0, 6, "What the secondary research shows")
    shp, tf = textbox(s, LM, 5.26, 6.6, 1.6)
    facts = [
        ("Nine in ten workers exposed to excessive heat were exposed outside a heatwave. ", "ILO 2024, global"),
        ("54.2% of outdoor and 64.4% of indoor workers never adjust their working hours; the authors attribute "
         "this to employer-set schedules. ", "IIED 2026, Agra, Ajmer, Delhi"),
        ("Only 3 of 37 Indian heat action plans explicitly acknowledge indoor workers. ", "CPR 2023 review"),
        ("No Indian study was found that measures the gap between the public forecast and on-site WBGT. ",
         "our review; absence, not proof"),
    ]
    for i, (a, b) in enumerate(facts):
        para(tf, [(a, dict(size=10, color=INK)), ("(" + b + ")", dict(size=8.5, color=MUTED))], first=(i == 0),
             bullet=True, after=3, line=1.04)
    label(s, 7.4, 5.0, 6, "Our primary research: interviews and survey")
    team(s, "interviews", 7.4, 5.26, SW - RM - 7.4, 1.7,
         "How many people you spoke to (workers, supervisors, owners), where and when; two or three insights "
         "in their words. Only what you actually did.", size=10)

    # ======================================================================= 6 OVERVIEW
    n += 1
    s = new_slide(prs, "Proposed idea", "Proposed Idea – Overview",
                  "What it is and how it improves the resilience of workers", n)
    picture(s, MOCK / "system_diagram.png", LM, 1.55, w=9.15)
    caption(s, LM, 6.72, 9.1, "System diagram of the planned system (not built yet). Bars and dots inside it "
            "are sketches, not data.", None, h=0.3)
    label(s, 9.95, 1.6, 3, "The idea")
    team(s, "overview", 9.95, 1.88, SW - RM - 9.95, 4.95,
         "Three or four sentences: what the solution is, how it works step by step, and how it makes the "
         "people you interviewed more resilient to heat. Point to the numbered steps in the diagram.",
         size=11.5)

    # ======================================================================= 7 INNOVATION 1/3
    n += 1
    s = new_slide(prs, "Proposed idea  ·  innovation and solution design  ·  1 of 3",
                  "Proposed Idea – Innovation and Solution Design",
                  "What is new, and the evidence behind each design choice", n)
    label(s, LM, 1.6, 4, "What is fresh about it")
    team(s, "innovation", LM, 1.88, 4.1, 4.95,
         "How your idea differs from the tools on page 5, in your words, without claiming to be first. "
         "Which disciplines it draws on (for example instrumentation, forecasting and machine learning, "
         "occupational health, labour economics, communication design, labour law) and how.", size=11.5)
    rows = [
        ["Design choice (see pages 6, 8, 9)", "Evidence behind it"],
        ["Measure where the work happens, hourly", "US safety agencies: WBGT is most reliable measured at or "
         "near the work area; NIOSH advises hourly readings at the worker's position in the hottest part of the "
         "shift (NIOSH 2016; OSHA Technical Manual)."],
        ["A 50 mm matte-black metal globe, not a table-tennis ball", "Best of 17 small globes in a one-day test "
         "(radiant temperature error 0.95 K); table-tennis-ball globes erred 1.84–3.24 K, all reading low "
         "(Sulzer et al. 2022)."],
        ["Learn each site's offset, then move the logger on", "Adding one cheap on-site logger cut WBGT error at "
         "2 of 3 US sites and raised it at the third (Carter et al. 2020). Our own test: page 14."],
        ["Send the plan to whoever sets the shift", "54.2% of outdoor and 64.4% of indoor workers never adjust "
         "their hours; the authors attribute this to employer-set schedules (IIED 2026)."],
        ["Voice note and picture board, not text alone", "31.6% of outdoor-worker household heads cannot read "
         "(IIED 2026); phone advisories miss low-literacy readers and phone ownership is gendered (CPR 2023)."],
        ["Check every forecast against the logger, publish the score", "No source we opened validates a "
         "workplace forecast against on-site readings (page 5); our proof of concept shows the method on "
         "pages 13–14."],
    ]
    table(s, 4.85, 1.6, [2.75, SW - RM - 4.85 - 2.75], rows, size=11, row_h=0.36, bold_col0=True)

    # ======================================================================= 8 INNOVATION 2/3 (alert)
    n += 1
    s = new_slide(prs, "Proposed idea  ·  innovation and solution design  ·  2 of 3",
                  "Proposed Idea – Innovation and Solution Design",
                  "What the person who sets the shift receives, and what workers see (design mockup)", n)
    picture(s, MOCK / "alert_mockup.png", (SW - 9.9) / 2, 1.48, w=9.9)

    # ======================================================================= 9 INNOVATION 3/3 (logger)
    n += 1
    s = new_slide(prs, "Proposed idea  ·  innovation and solution design  ·  3 of 3",
                  "Proposed Idea – Innovation and Solution Design",
                  "The low-cost logger, and the published evidence for its design (concept sketch)", n)
    picture(s, MOCK / "logger_sketch.png", LM, 1.5, w=8.0)
    shp_y = 1.5 + 8.0 * 9 / 16 + 0.08
    caption(s, LM, shp_y, 8.0, "Concept sketch of the logger, not built yet. Natural wet-bulb is estimated, "
            "so every logger will first be checked side by side against a reference instrument.", None, h=0.5)
    picture(s, EVID / "ev_globe_choice.png", 8.7, 1.5, w=4.08)
    picture(s, EVID / "ev_onsite_logger_effect.png", 8.7, 4.2, w=4.08)

    # ======================================================================= 10 IMPLEMENTATION 1/4
    n += 1
    s = new_slide(prs, "Proposed idea  ·  implementation plan  ·  1 of 4", "Proposed Idea – Implementation Plan",
                  "Steps, milestones and resources, December 2026 to May 2027", n)
    timeline(s)
    label(s, LM, 5.2, 6, "Resources and partners")
    team(s, "resources", LM, 5.46, 6.0, 1.45,
         "Who on the team does what; which sites or employers have agreed; what you will borrow (for example a "
         "reference WBGT meter); which experts or departments you will ask.", size=10.5)
    label(s, 6.8, 5.2, 6, "Steps to bring it to users")
    team(s, "steps", 6.8, 5.46, SW - RM - 6.8, 1.45,
         "Confirm or change the suggested plan above, and add how a supervisor first gets the plan (setup, "
         "language, phone or board).", size=10.5)

    # ======================================================================= 11 IMPLEMENTATION 2/4 (risks)
    n += 1
    s = new_slide(prs, "Proposed idea  ·  implementation plan  ·  2 of 4", "Proposed Idea – Implementation Plan",
                  "Risks and barriers, the evidence for each, and how we will address them", n)
    risks = [
        ("Winter test window (Dec–Feb)", "42% of measured workers were above the limit even in the cooler "
         "season; cooler-season maxima reached 32.2 °C in hotels and 37.2 °C in die casting (Venugopal et al. "
         "2015)."),
        ("Cheap sensors read low (the unsafe direction)", "Table-tennis-ball globes erred 1.84–3.24 K, all low "
         "(Sulzer 2022); the three cheapest commercial meters under-read (Cooper 2017)."),
        ("Supervisors may not act on the plan", "54.2% of outdoor and 64.4% of indoor workers never adjust "
         "their hours (IIED 2026). No study shows supervisors act on such plans."),
        ("Rest can become unpaid time", "Daily-wage workers earn less when work halts; one worker had six days' "
         "wages deducted after medically advised rest (IIED 2026)."),
        ("Site data used against workers", "Workers worry about tracking and data used against them; a privacy "
         "lawyer warned a boss could refuse a break because readings look normal (AP report on US wearables, "
         "2024)."),
        ("Limits made for other populations", "NIOSH limits assume a 70 kg reference worker; NIOSH dropped its "
         "ceiling limits in 2016 (NIOSH 2016)."),
    ]
    rows = [["Risk or barrier", "Evidence", "How we will address it"]]
    tc = {}
    for i, (r, e) in enumerate(risks, start=1):
        rows.append([r, e, ""])
        tc[(i, 2)] = (f"risk_{i}", "your plan for this risk")
    table(s, LM, 1.55, [2.6, 5.2, SW - RM - LM - 7.8], rows, size=10.5, row_h=0.72, team_cells=tc,
          bold_col0=True, name="TABLE_risks")

    # ======================================================================= 12 IMPLEMENTATION 3/4 (tested + money)
    n += 1
    s = new_slide(prs, "Proposed idea  ·  implementation plan  ·  3 of 4", "Proposed Idea – Implementation Plan",
                  "What we have tested so far, and a brief financial analysis", n)
    label(s, LM, 1.6, 6, "Tested so far: proof of concept on real data")
    shp, tf = textbox(s, LM, 1.88, 6.0, 1.9)
    for i, line in enumerate(POC.get("tested_lines", ["Proof of concept results pending (pages 13–14)."])):
        para(tf, [(line, dict(size=10.5, color=INK))], first=(i == 0), bullet=True, after=3, line=1.05)
    label(s, LM, 4.02, 6, "Tested with stakeholders: interviews and feedback")
    team(s, "tested_stakeholders", LM, 4.3, 6.0, 2.6,
         "Whom you showed the idea or the mockups to (workers, supervisors, an owner, an official), what they "
         "said, and what you changed because of it. Only what you actually did.", size=10.5)
    label(s, 6.85, 1.6, 6, "Parts for one logger (Indian online prices)")
    bom_rows = BOM.get("rows")
    if bom_rows:
        rows = [["Part", "Role", "₹"]] + [[r[0], r[1], r[2]] for r in bom_rows]
        rows.append([[("Total per logger", dict(bold=True, color=INK))], "", [(BOM.get("per_logger", "…"),
                                                                                dict(bold=True, color=INK))]])
        table(s, 6.85, 1.88, [2.35, 2.75, 0.83], rows, size=8.5, row_h=0.24)
    else:
        shp2 = shape(s, 6.85, 1.88, 5.93, 2.6, fill=SOFT, line=LINE, dash=True)
        para(shp2.text_frame, [("Parts list with prices pending", dict(size=11, color=MUTED, italic=True))],
             first=True, align=PP_ALIGN.CENTER)
    caption(s, 6.85, 5.08, 5.93, BOM.get("note", ""), BOM.get("source", "Prices seen on public seller pages, "
            "24 Nov 2026; shipping extra"), h=1.0, size=9)
    team(s, "other_costs", 6.85, 6.15, 5.93, 0.75,
         "Other costs: travel to sites, reference-meter loan, phone messages, printing boards. Who pays?",
         size=9.5)

    # ======================================================================= 13 IMPLEMENTATION 4/4 = POC 1/2
    n += 1
    s = new_slide(prs, "Proposed idea  ·  implementation plan  ·  proof of concept  ·  1 of 2",
                  "Proposed Idea – Implementation Plan",
                  "Proof of concept: can a free public forecast be corrected for local conditions?", n)
    label(s, LM, 1.6, 4, "What we did")
    shp, tf = textbox(s, LM, 1.88, 4.2, 3.6)
    for i, line in enumerate(POC.get("method_lines", ["Method summary pending."])):
        para(tf, [(line, dict(size=10, color=INK))], first=(i == 0), bullet=True, after=4, line=1.05)
    stat(s, LM, 5.35, 4.2, 1.45, poc("hi_number"), poc("hi_label", missing="Headline result pending."),
         poc("hi_source", missing=""), accent=ACCENT, num_size=24)
    picture(s, POCF / "poc_lead_mae_hi.png", 4.95, 1.5, w=7.83)
    caption(s, 4.95, 6.42, 7.83, poc("fig_hi_caption", missing=""), None, h=0.5)

    # ======================================================================= 14 POC 2/2
    n += 1
    s = new_slide(prs, "Proposed idea  ·  implementation plan  ·  proof of concept  ·  2 of 2",
                  "Proposed Idea – Implementation Plan",
                  "Proof of concept: does a few weeks of site data help, and are dangerous days caught?", n)
    picture(s, POCF / "poc_weeks.png", LM, 1.5, w=6.05)
    caption(s, LM, 5.33, 6.05, poc("fig_weeks_caption", missing=""), None, h=0.65)
    picture(s, POCF / "poc_danger_days.png", 6.73, 1.5, w=6.05)
    caption(s, 6.73, 5.33, 6.05, poc("fig_danger_caption", missing=""), None, h=0.65)
    label(s, LM, 6.05, 6, "What this does and does not show")
    shp, tf = textbox(s, LM, 6.3, CW, 0.8)
    para(tf, [(POC.get("limits", "Limits pending."), dict(size=9.5, color=INK2))], first=True, line=1.05)

    # ======================================================================= 15 IMPACT
    n += 1
    s = new_slide(prs, "Proposed idea  ·  impact", "Proposed Idea – Impact",
                  "Who benefits, what we will measure, and who could be harmed", n)
    label(s, LM, 1.6, 6, "Who benefits and what changes")
    team(s, "impact_change", LM, 1.88, 4.6, 1.6,
         "Who benefits (workers, supervisors, owners, the city) and the specific change your solution creates.",
         size=10.5)
    label(s, LM, 3.62, 6, "What success looks like")
    team(s, "success", LM, 3.9, 4.6, 1.15, "One or two measurable statements for February 2027 and for the "
         "next hot season.", size=10.5)
    label(s, LM, 5.2, 6, "Equitable and inclusive by design")
    shp, tf = textbox(s, LM, 5.46, 4.6, 1.45)
    for i, (a, b) in enumerate([
        ("31.6% of outdoor-worker household heads cannot read. The mockup (page 8) adds a voice note and a "
         "picture board to the text message. ", "IIED 2026"),
        ("90.5% of outdoor-worker households are internal migrants. In the mockup the schedule-setter chooses "
         "the language. ", "IIED 2026"),
        ("Mobile phone ownership is gendered. The board at the site can be read without a phone. ",
         "CPR 2023; GSMA 2026"),
    ]):
        para(tf, [(a, dict(size=9.5, color=INK)), ("(" + b + ")", dict(size=8, color=MUTED))], first=(i == 0),
             bullet=True, after=2, line=1.03)
    label(s, 5.4, 1.6, 8, "Impact data we will collect and verify (by February 2027)")
    if not all(TEAM.get(f"target_{i}", "").strip() for i in range(1, 6)):
        tag = shape(s, 10.55, 1.57, 2.23, 0.26, fill=TEAM_FILL, line=TEAM_LINE, dash=True, radius=0.2)
        para(tag.text_frame, [("Suggested: confirm or change", dict(size=8, color=TEAM_INK, bold=True))],
             first=True, align=PP_ALIGN.CENTER)
        tag.text_frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    rows = [["What we will measure", "How we collect and verify it", "Target"]]
    mets = [
        ("Sites and workers getting site-specific heat information (none today, as far as we found)",
         "Logger placement log, signed by the site"),
        ("Forecast error at our sites against the public forecast", "Logger readings vs forecast, every day, on "
         "the public scoreboard"),
        ("Share of high-heat days on which the shift plan changed", "One-tap reply, checked on site visits"),
        ("Rest breaks and water seen on high-heat days", "Spot checks during site visits"),
        ("Workers' reported symptoms and pay on high-heat days", "Short voice survey of workers"),
    ]
    tc = {}
    for i, (a, b) in enumerate(mets, start=1):
        rows.append([a, b, ""])
        tc[(i, 2)] = (f"target_{i}", "your target")
    table(s, 5.4, 1.88, [3.3, 2.65, SW - RM - 5.4 - 5.95], rows, size=9, row_h=0.42, team_cells=tc,
          name="TABLE_impact")
    label(s, 5.4, 4.75, 8, "Possible indirect benefits or harm")
    shp, tf = textbox(s, 5.4, 5.0, 4.2, 1.9)
    for i, (a, b) in enumerate([
        ("Rest can mean lost pay: daily-wage workers earn less when work halts. ", "IIED 2026"),
        ("A logger that reads low gives false safety: cheap globes and meters under-read. ",
         "Sulzer 2022; Cooper 2017"),
        ("Site data could be used against workers: a documented worry with US wearables. ", "AP 2024"),
        ("Indian worksite heat measurements are scarce: the main measured study had fieldwork in 2012–13. ",
         "Venugopal et al. 2015"),
    ]):
        para(tf, [(a, dict(size=9.2, color=INK)), ("(" + b + ")", dict(size=8, color=MUTED))], first=(i == 0),
             bullet=True, after=2, line=1.03)
    team(s, "harm_more", 9.8, 5.0, SW - RM - 9.8, 1.9,
         "What you will do about each of these, and any other benefit or harm you heard in interviews (for "
         "example fewer sick days, or work moved to cooler hours).", size=9.5)

    # ======================================================================= 16 SCALABILITY
    n += 1
    s = new_slide(prs, "Proposed idea  ·  scalability plan", "Proposed Idea – Scalability Plan",
                  "Pathways, cost with scale, funding, policy and long-term benefits", n)
    label(s, LM, 1.6, 6, "Our scaling plan")
    team(s, "scaling", LM, 1.88, 5.9, 4.95,
         "1. Pathways: other cities, climates, site types (kitchens, bakeries, laundries, workshops, "
         "construction) and groups.\n2. Cost with scale: what happens to cost per site when one logger serves "
         "several sites in turn (use the page 12 parts cost and the page 14 result).\n3. Funding, now and "
         "later.\n4. Policy and regulation.\n5. Long-term social and ecological benefits.", size=11)
    xR = 6.75
    wR = SW - RM - xR
    stat(s, xR, 1.6, wR / 2 - 0.1, 1.35, "74.7%", "of the workforce in Asia and the Pacific is exposed to "
         "excessive heat (global 71%)", "ILO 2024 · modelled", num_size=22)
    stat(s, xR + wR / 2 + 0.1, 1.6, wR / 2 - 0.1, 1.35, "417 of 734", "Indian districts at high or very high "
         "heat risk", "CEEW 2025", num_size=22)
    label(s, xR, 3.15, 6, "Policy and funding facts to build on")
    shp, tf = textbox(s, xR, 3.42, wR, 3.45)
    for i, (a, b) in enumerate([
        ("The OSH (Central) Rules 2026 require work-rest cycles and, in some settings, temperature and humidity "
         "measurement, but set no numeric heat limit (by text search). ", "OSH (Central) Rules 2026"),
        ("Heatwaves are now notified disasters for 2026–31, and heatwave mitigation projects are eligible under "
         "the Disaster Mitigation Funds; eligible project types are not listed. ", "Down To Earth, Aug 2026"),
        ("Construction-worker welfare boards hold tens of thousands of crores of unspent cess; listed uses are "
         "worker welfare benefits. ", "GKToday; Drishti IAS, 2025"),
        ("SEWA's parametric heat insurance covered 50,000 women informal workers in 2024–25; in 2023 its "
         "trigger was set so high that some extremely hot days paid nothing. ", "CGAP 2026; IIED 2026"),
        ("None of these is confirmed to pay for site sensors or forecasts: each is a possibility to test. ",
         "fact review"),
    ]):
        para(tf, [(a, dict(size=9.8, color=INK)), ("(" + b + ")", dict(size=8, color=MUTED))], first=(i == 0),
             bullet=True, after=4, line=1.04)

    # ======================================================================= 17 SUPPORTING: evidence charts
    n += 1
    s = new_slide(prs, "Supporting materials  ·  1 of 3", "Supporting Materials",
                  "Further evidence and the proof-of-concept case study", n)
    picture(s, POCF / "poc_case_study.png", LM, 1.5, w=6.05)
    caption(s, LM, 5.33, 6.05, poc("fig_case_caption", missing=""), None, h=0.6)
    picture(s, EVID / "ev_meter_price_error.png", 6.73, 1.5, w=6.05)
    caption(s, 6.73, 5.33, 6.05, "Commercial WBGT meters cost US$99–2,927 (2012 prices) and erred 0.44–1.34 °C "
            "against a reference; the cheapest under-read. One Indian listing of an imported Kestrel 5400: "
            "₹59,849 (seen 24 Nov 2026).", "Cooper et al. 2017; Ubuy India listing", h=0.8)

    # ======================================================================= 18-19 REFERENCES + AI USE
    refs = REFERENCES
    half = (len(refs) + 1) // 2
    for part, chunk in enumerate((refs[:half], refs[half:]), start=1):
        n += 1
        s = new_slide(prs, f"Supporting materials  ·  {part + 1} of 3", "Supporting Materials",
                      "References and citations" + (" (continued)" if part == 2 else ""), n)
        colw = CW / 2 - 0.15
        cols = (chunk[: (len(chunk) + 1) // 2], chunk[(len(chunk) + 1) // 2:])
        for ci, items in enumerate(cols):
            shp, tf = textbox(s, LM + ci * (colw + 0.3), 1.55, colw, 3.8 if part == 2 else 5.4)
            for i, (cite, url) in enumerate(items):
                para(tf, [(cite + " ", dict(size=8.6, color=INK)), (url, dict(size=7.6, color=BLUE))],
                     first=(i == 0), after=3.5, line=1.0)
        if part == 2:
            label(s, LM, 5.38, 6, "Use of generative AI (disclosure)")
            team(s, "ai_use", LM, 5.64, CW, 1.3,
                 "Check and complete: we used Claude (Anthropic) to compare themes and ideas, research and "
                 "fact-check sources, build and run the proof-of-concept code (significant AI assistance, "
                 "reviewed by us), draw the diagrams, mockups and charts, check part prices, and edit and "
                 "translate our own text. The problem, idea, plan and impact text is ours.", size=9.5)
    return prs


def timeline(s):
    """Dec 2026 - May 2027 plan: fixed competition dates (facts) and suggested milestones (to confirm)."""
    import datetime as dt
    x0, x1, ytop = LM + 2.45, SW - RM, 1.6
    d0, d1 = dt.date(2026, 12, 1), dt.date(2027, 5, 31)
    span = (d1 - d0).days

    def X(d):
        return x0 + (x1 - x0) * (d - d0).days / span

    months = [dt.date(2026, 12, 1), dt.date(2027, 1, 1), dt.date(2027, 2, 1), dt.date(2027, 3, 1),
              dt.date(2027, 4, 1), dt.date(2027, 5, 1), dt.date(2027, 6, 1)]
    for a, b in zip(months, months[1:]):
        shape(s, X(a), ytop, X(b) - X(a) - 0.02, 0.28, fill=SOFT, kind=MSO_SHAPE.RECTANGLE)
        text(s, X(a), ytop + 0.03, X(b) - X(a), 0.25, a.strftime("%b %Y"), size=9, color=INK2,
             align=PP_ALIGN.CENTER)
    rows = [
        ("Build and check loggers", [(dt.date(2026, 12, 1), dt.date(2026, 12, 26),
                                      "Build 10–20 loggers, then 1 week side by side with a reference meter")]),
        ("Measure at sites", [(dt.date(2026, 12, 28), dt.date(2027, 2, 8),
                               "About 15 winter-hot sites for 6 weeks: kitchens, bakeries, laundries, workshops")]),
        ("'Weeks, not forever' test", [(dt.date(2027, 1, 4), dt.date(2027, 2, 15),
                                        "Calibrate 3–4 weeks, then forecast the next weeks without the logger")]),
        ("User testing", [(dt.date(2027, 1, 11), dt.date(2027, 2, 15),
                           "20–30 workers, 2–3 supervisors, 1 civic contact; aim for a letter of intent")]),
    ]
    y = ytop + 0.42
    for name, bars in rows:
        text(s, LM, y + 0.06, 2.4, 0.4, name, size=10, color=INK, bold=True)
        for a, b, lab in bars:
            bw = X(b) - X(a)
            sh = shape(s, X(a), y + 0.04, bw, 0.36, fill="FBE3D6", line=ACCENT, lw=0.75, radius=0.2)
            if bw < 2.6:
                text(s, X(b) + 0.06, y + 0.08, 3.6, 0.3, lab, size=8.8, color=INK2)
            else:
                tf = sh.text_frame
                tf.margin_left = Inches(0.06)
                tf.vertical_anchor = MSO_ANCHOR.MIDDLE
                para(tf, [(lab, dict(size=8.8, color=INK))], first=True)
        y += 0.52
    text(s, LM, y + 0.06, 2.4, 0.4, "Competition dates", size=10, color=INK, bold=True)
    for d, lab in [(dt.date(2026, 12, 15), "Phase 1 results\n(mid-December)"),
                   (dt.date(2027, 2, 22), "Phase 2 due\n22 Feb"),
                   (dt.date(2027, 3, 15), "South Asia final,\nMumbai (March)"),
                   (dt.date(2027, 5, 20), "Global Finale\n20–21 May")]:
        shape(s, X(d) - 0.09, y + 0.1, 0.18, 0.18, fill=INK, kind=MSO_SHAPE.DIAMOND)
        text(s, X(d) - 0.8, y + 0.32, 1.6, 0.5, lab, size=8.5, color=INK2, align=PP_ALIGN.CENTER)
    if not TEAM.get("steps", "").strip():   # the team has not yet confirmed the plan
        tag = shape(s, LM, ytop + 0.02, 2.3, 0.28, fill=TEAM_FILL, line=TEAM_LINE, dash=True, radius=0.2)
        para(tag.text_frame, [("Suggested plan: confirm or change", dict(size=8.5, color=TEAM_INK, bold=True))],
             first=True, align=PP_ALIGN.CENTER)
        tag.text_frame.vertical_anchor = MSO_ANCHOR.MIDDLE


REFERENCES = [
    ("AP via WUSF (2024). Sensors can read your sweat and predict overheating: why privacy advocates care.",
     "https://www.wusf.org/health-news-florida/2024-08-31/sensors-can-read-your-sweat-and-predict-overheating-why-privacy-advocates-care"),
    ("Carter A.W. et al. (2020). Improving WBGT estimates with an on-site temperature-humidity logger. "
     "GeoHealth.", "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC7240860/fullTextXML"),
    ("CEEW (2025). How extreme heat is impacting India (press release, 20 May 2025).",
     "https://www.ceew.in/sites/default/files/ceew-how-extreme-heat-is-impacting-india-press-release.pdf"),
    ("CGAP (2026). Case study: SEWA parametric heat insurance.",
     "https://www.cgap.org/sites/default/files/publications/Case%20Study_SEWA_Final.pdf"),
    ("Cooper E. et al. (2017). Accuracy of portable WBGT monitors. Journal of Athletic Training.",
     "https://pmc.ncbi.nlm.nih.gov/articles/PMC5759700"),
    ("CPR (2023). How is India adapting to heatwaves? Review of 37 heat action plans.",
     "https://cprindia.org/wp-content/uploads/2023/03/Heat-Report_Final_27March-23.pdf"),
    ("Das S., Somanathan E. (2024). Heat and informal workers' earnings, Delhi. Environ. Res. Lett. 19:124019.",
     "https://heathealth.info/wp-content/uploads/Das_2024_Environ._Res._Lett._19_124019.pdf"),
    ("Down To Earth (Aug 2026). India updates disaster list to include heatwaves and lightning.",
     "https://www.downtoearth.org.in/climate-change/india-updates-disaster-list-to-include-heatwaves-and-lightning-after-finance-commission-push"),
    ("Drishti IAS (2025). Under-utilisation of funds under the BOCW Act.",
     "https://www.drishtiias.com/daily-updates/daily-news-analysis/underutilization-of-funds-under-the-bocw-act-1996"),
    ("GKToday (2025). Unused cess funds for construction workers in India.",
     "https://www.gktoday.in/unused-cess-funds-for-construction-workers-in-india/"),
    ("GSMA (2026). Mobile gender gap report, press release.", "https://www.gsma.com/newsroom/?p=25938"),
    ("IIED (2026). Too hot to work, too poor to rest.", "https://www.iied.org/sites/default/files/pdfs/2026-07/22750iied.pdf"),
    ("ILO (2019). Working on a warmer planet: the impact of heat stress on labour productivity.",
     "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@dgreports/@dcomm/@publ/documents/publication/wcms_711919.pdf"),
    ("ILO (July 2024). More workers than ever are losing the fight against heat stress.",
     "https://www.ilo.org/resource/news/more-workers-ever-are-losing-fight-against-heat-stress"),
    ("IMD. FAQ on heat wave.", "https://mausam.imd.gov.in/pdfs/heatcolduser/FAQ_heat_wave.pdf"),
    ("IECC, UC Berkeley. Heat stress monitoring for outdoor workers (SHRAM).",
     "https://iecc.gspp.berkeley.edu/resources/heat-stress-monitoring/"),
    ("IECC, UC Berkeley. CHAITRA heat action planning atlas.",
     "https://iecc.gspp.berkeley.edu/resources/heat-action-planning-chaitra/"),
    ("Lancet Countdown (2025). India Data Sheet 2025.",
     "https://lancetcountdown.org/wp-content/uploads/2025/10/India_Lancet-Countdown_2025_Data-Sheet-2.pdf"),
    ("Microsoft Source Asia (2022). AI is helping vulnerable communities in India understand heat-wave dangers "
     "(Sunny Lives).", "https://news.microsoft.com/source/asia/features/ai-is-helping-vulnerable-communities-in-india-better-understand-heat-wave-dangers/"),
    ("Ministry of Manpower, Singapore. Heat stress measures for outdoor work, and FAQs.",
     "https://www.mom.gov.sg/heat-stress-measures-for-outdoor-work"),
    ("Morabito M. et al. (2019). HEAT-SHIELD occupational heat warning platform. IJERPH.",
     "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6718993/fullTextXML"),
    ("NIOSH (2016). Criteria for a recommended standard: occupational exposure to heat and hot environments.",
     "https://www.cdc.gov/niosh/docs/2016-106/pdfs/2016-106.pdf"),
    ("NOAA NCEI. Global Historical Climatology Network hourly (GHCNh), data used in the proof of concept.",
     "https://www.ncei.noaa.gov/products/global-historical-climatology-network-hourly"),
    ("Open-Meteo. Previous Runs API (archived forecasts), data used in the proof of concept.",
     "https://open-meteo.com/en/docs/previous-runs-api"),
    ("OrissaPOST (2026). Heatwave advisory: no outdoor work from 11 am to 3 pm.",
     "https://www.orissapost.com/heatwave-advisory-no-outdoor-work-from-11-am-to-3-pm/amp"),
    ("OSHA Technical Manual, Section III Chapter 4: Heat stress.", "https://osha.gov/otm/section-3-health-hazards/chapter-4"),
    ("OSH (Central) Rules 2026, G.S.R. 345(E), notified 8 May 2026 (PRS copy).",
     "https://prsindia.org/files/bills_acts/bills_parliament/2026/Occupational_Safety_Rules,%202026.pdf"),
    ("Sulzer M., Christen A., Matzarakis A. (2022). Low-cost sensor network for mean radiant temperature. "
     "Sensors 22(5):1828.", "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC8914846/fullTextXML"),
    ("Ubuy India. Kestrel 5400 WBGT heat stress tracker listing (seen 24 Nov 2026).",
     "https://www.ubuy.co.in/product/M72EL5AX4-kestrel-5400-heat-stress-tracker"),
    ("Venugopal V. et al. (2015). Occupational heat stress profiles in selected workplaces in India. IJERPH "
     "13(1):89.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4730480"),
]


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    prs = build()
    path = OUT / "SiteHeat_Phase1_Proposal.pptx"
    prs.save(path)
    gaps = sorted(set(GAPS), key=lambda k: (PROMPTS[k][0] or 0, k))
    (OUT / "team_text_still_empty.txt").write_text("\n".join(gaps), encoding="utf-8")
    # one writing sheet with every question, in page order, for the team
    lines = ["WRITING SHEET - the team's own words for the Phase 1 proposal",
             "Answer each item in plain words, any language, rough is fine. Keep the item code so the words go",
             "to the right box. Facts and numbers are already on the pages: use them, do not invent new ones.",
             "Only write what is true for your team (interviews you did, sites you visited, partners who agreed).",
             ""]
    for k in sorted(PROMPTS, key=lambda k: (PROMPTS[k][0] or 0, list(PROMPTS).index(k))):
        page, prompt = PROMPTS[k]
        done = "" if k in GAPS else "   [already filled]"
        lines += [f"[{k}]  page {page}{done}", f"    {prompt}"]
        if OUTLINE.get(k, "").strip():
            lines += ["    Outline (rewrite in your own words, fill the [ ] from your own work):"]
            lines += ["      " + t for t in OUTLINE[k].strip().split("\n")]
        lines += ["    >", ""]
    (OUT / "WRITING_SHEET.txt").write_text("\n".join(lines), encoding="utf-8-sig")
    (DATA / "team_fields.json").write_text(json.dumps(FIELDS, indent=1, ensure_ascii=False), encoding="utf-8")
    tt = DATA / "team_text.json"
    if not tt.exists():   # first run: an empty entry for every box, in page order
        DATA.mkdir(parents=True, exist_ok=True)
        order = sorted(PROMPTS, key=lambda k: (PROMPTS[k][0] or 0, list(PROMPTS).index(k)))
        tt.write_text(json.dumps({k: "" for k in order}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"saved {path} ({len(prs.slides)} slides); {len(gaps)} team boxes still empty; writing sheet saved")
