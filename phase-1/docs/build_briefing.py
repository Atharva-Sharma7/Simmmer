"""Builds docs/SiteHeat_Idea_Briefing.docx: a detailed briefing of the SiteHeat idea, with diagrams.

Team reference, prepared with AI assistance from the fact sheet (evidence/FACT_SHEET.md), the mockups, the
deck's evidence tables (deck/build_deck.py) and the proof-of-concept results (prototype/results/RESULTS.md).
Not proposal text. Re-run after any of those change:  python build_briefing.py
"""
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT  # noqa: F401  (kept for easy landscape pages later)
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "deck"))
from build_deck import REFERENCES  # noqa: E402  (same reference list as the proposal deck)

OUT = HERE / "SiteHeat_Idea_Briefing.docx"
MOCK, EVID, POCF = ROOT / "mockups", ROOT / "deck" / "figures" / "evidence", ROOT / "prototype" / "results" / "figures"
INK, INK2, MUTED = RGBColor(0x0B, 0x0B, 0x0B), RGBColor(0x52, 0x51, 0x4E), RGBColor(0x6B, 0x69, 0x64)
ACCENT = RGBColor(0xD9, 0x48, 0x0F)
FIG = [0]

doc = Document()


# ------------------------------------------------------------------ helpers
def setup():
    s = doc.sections[0]
    s.page_width, s.page_height = Cm(21.0), Cm(29.7)
    s.left_margin = s.right_margin = Cm(2.0)
    s.top_margin, s.bottom_margin = Cm(1.8), Cm(1.8)
    st = doc.styles["Normal"]
    st.font.name, st.font.size = "Segoe UI", Pt(10.5)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Segoe UI")
    st.paragraph_format.space_after = Pt(5)
    st.paragraph_format.line_spacing = 1.12
    for name, size, color in (("Heading 1", 16, ACCENT), ("Heading 2", 12.5, INK)):
        h = doc.styles[name]
        h.font.name, h.font.size, h.font.bold, h.font.color.rgb = "Segoe UI Semibold", Pt(size), True, color
        h.element.rPr.rFonts.set(qn("w:eastAsia"), "Segoe UI Semibold")
        h.paragraph_format.space_before = Pt(14 if name == "Heading 1" else 10)
        h.paragraph_format.space_after = Pt(5)
    fp = s.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run("SiteHeat idea briefing · team reference prepared with AI assistance · not proposal text · page ")
    r.font.size, r.font.color.rgb = Pt(8), MUTED
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), "PAGE")
    rr = OxmlElement("w:r")
    rpr = OxmlElement("w:rPr")
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), "16")
    rpr.append(sz)
    rr.append(rpr)
    t = OxmlElement("w:t")
    t.text = "1"
    rr.append(t)
    fld.append(rr)
    fp._p.append(fld)


def H1(t):
    doc.add_heading(t, level=1)


def H2(t):
    doc.add_heading(t, level=2)


def P(t, size=None, color=None, italic=False, bold=False, after=None):
    p = doc.add_paragraph()
    r = p.add_run(t)
    if size:
        r.font.size = Pt(size)
    if color:
        r.font.color.rgb = color
    r.italic, r.bold = italic, bold
    if after is not None:
        p.paragraph_format.space_after = Pt(after)
    return p


def B(items, size=10.5):
    for it in items:
        p = doc.add_paragraph(style="List Bullet")
        if isinstance(it, tuple):
            r = p.add_run(it[0])
            r.bold = True
            r.font.size = Pt(size)
            r2 = p.add_run(it[1])
            r2.font.size = Pt(size)
        else:
            r = p.add_run(it)
            r.font.size = Pt(size)
        p.paragraph_format.space_after = Pt(2)


def fig(path, caption, width=17.0):
    path = Path(path)
    if not path.exists():
        P(f"[Figure pending: {path.name}]", italic=True, color=MUTED)
        return
    doc.add_picture(str(path), width=Cm(width))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    FIG[0] += 1
    c = P(f"Figure {FIG[0]}. {caption}", size=9, color=INK2, italic=True, after=10)
    c.alignment = WD_ALIGN_PARAGRAPH.LEFT


def _shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def table(rows, widths, size=9, header=True):
    t = doc.add_table(rows=len(rows), cols=len(widths))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    tblPr = t._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:color"), "D6D8DC")
        b.append(el)
    tblPr.append(b)
    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            c = t.cell(i, j)
            c.width = Cm(widths[j])
            c.paragraphs[0].paragraph_format.space_after = Pt(0)
            r = c.paragraphs[0].add_run(str(val))
            r.font.size = Pt(size)
            if header and i == 0:
                r.bold = True
                _shade(c, "F1F2F4")
            elif j == 0:
                r.bold = True
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


# ------------------------------------------------------------------ content
def cover():
    p = P("GLOBAL SUSTAINABILITY CHALLENGE 2026–27 · ADAPTATION & RESILIENCE: HEAT", size=9.5, color=ACCENT,
          bold=True)
    p.paragraph_format.space_before = Pt(60)
    P("SiteHeat", size=34, bold=True, color=INK, after=0)
    P("Site-level heat-stress forecasts for workers, checked against low-cost loggers at the workplace",
      size=15, color=INK2, after=18)
    P("Idea briefing for the team · 24 November 2026", size=11, color=INK2, after=24)
    t = doc.add_table(rows=1, cols=1)
    c = t.cell(0, 0)
    _shade(c, "FFF6DC")
    c.width = Cm(17)
    r = c.paragraphs[0].add_run("Team briefing, internal. ")
    r.bold, r.font.size = True, Pt(10)
    r2 = c.paragraphs[0].add_run(
        "Prepared with AI assistance (Claude) from the team's fact sheet, mockups and proof-of-concept results. "
        "It explains the idea in detail so the team can understand it, pitch it and answer questions. It is not "
        "proposal text: the competition does not allow generative AI to write substantive parts of the "
        "deliverables. Write the proposal in your own words and declare this assistance in your AI-use "
        "statement. \"SiteHeat\" is a working name. Nothing described here is built yet, except the proof of "
        "concept on public weather data (section 7).")
    r2.font.size = Pt(10)
    doc.add_paragraph()
    P("Contents", size=12, bold=True, after=2)
    for line in ["1. The idea at a glance", "2. The problem", "3. Who is affected", "4. What exists and where it stops",
                 "5. How the idea works", "6. Design details", "7. Proof of concept on real data",
                 "8. Feasibility: plan, cost and risks", "9. Impact", "10. Scaling, policy and funding",
                 "11. Honest limits", "12. What the team still has to do", "13. References"]:
        P(line, size=10.5, color=INK2, after=0)
    doc.add_page_break()


def s1():
    H1("1. The idea at a glance")
    table([
        ["Item", "Summary"],
        ["Theme", "Adaptation & Resilience · focus area: heat resilience"],
        ["Who it serves", "Workers in workplaces that get dangerously hot (hotel and restaurant kitchens, bakeries, "
         "laundries, workshops, outdoor sites), through the person who sets the shift: supervisor, contractor "
         "or owner"],
        ["What it does", "Measures heat at the workplace with a low-cost logger, corrects the free public weather "
         "forecast for that site, and sends a 1–5 day site forecast with a work-rest plan. Workers see a colour "
         "board and hear a voice note."],
        ["What is different", "Works at the workplace, where none of the Indian heat tools reviewed measures; covers "
         "indoor and winter-hot sites; checks every forecast against the logger; a logger is needed at a site for "
         "weeks, not forever"],
        ["Status", "Planned, not built. A proof of concept of the forecast correction on public weather data is "
         "done (section 7)."],
        ["Proof so far", "At 27 Indian stations in the 2026 hot season, the error of the daily maximum heat index "
         "forecast was 18–22% lower after correction, 1–5 days ahead. At a station the model had never seen, one "
         "week of local data cut that error from 2.42 to 2.09 °C."],
        ["Cost", "About ₹2,761 in parts per logger (₹47,619 for 15 including 15% for shipping), against ₹59,849 for "
         "one Indian listing of an imported WBGT meter"],
    ], [3.6, 13.4], size=9.5)
    P("WBGT (wet-bulb globe temperature) is the standard measure of heat stress at work. It combines air "
      "temperature, humidity, wind and radiant heat (from the sun, stoves or hot roofs) into one number, and "
      "safety limits for work and rest are set in WBGT.", size=10, color=INK2)


def s2():
    H1("2. The problem")
    H2("2.1 How big it is")
    B([
        ("Workers worldwide. ", "More than 2.4 billion of the world's 3.4 billion workers (71%) are likely to be "
         "exposed to excessive heat at some point in their work; in Asia and the Pacific the share is 74.7% "
         "(ILO 2024, modelled for 2020). Exposed is not the same as harmed."),
        ("Lost work in India. ", "Heat cost India an estimated 247 billion potential labour hours in 2024, 66% of "
         "them in agriculture and 20% in construction, and US$194 billion in potential income (Lancet Countdown "
         "India Data Sheet 2025, modelled; 2024 was a record-hot year)."),
        ("The trend. ", "The ILO projects India will lose 5.8% of its working hours to heat in 2030, equivalent to "
         "34 million full-time jobs (ILO 2019, a projection with work assumed in shade; it is hours lost, not jobs "
         "lost)."),
    ])
    H2("2.2 What measurements at Indian workplaces show")
    P("The largest measured study found that among 442 workers at 18 workplaces in Chennai, Tiruchirapalli, "
      "Bengaluru and Mumbai, 82% were above the recommended WBGT limit in the hotter season and 42% in the cooler "
      "season (different workers in each season; the limit is the US ACGIH threshold limit value; selected "
      "workplaces, not a national rate). Indoor units were among the hottest: hotter-season WBGT reached 34.8 °C "
      "in hotels and 34.0 °C in bakeries, against up to 31.9 °C on construction sites, and cooler-season maxima "
      "reached 32.2 °C in hotels and 37.2 °C in die casting (Venugopal et al. 2015, fieldwork 2012–13).")
    fig(EVID / "ev_winter_hot_workplaces.png", "Workers above the recommended WBGT limit, by season. Source: "
        "Venugopal et al. 2015. Different groups of workers each season; not a national rate.", 14)
    H2("2.3 What heat does to pay and output")
    B([
        "In daily surveys of 396 informal workers in Delhi (2019), each 1 °C rise in wet-bulb temperature was "
        "associated with a 13 percentage point fall in gross earnings and 19 points net of work costs (Das and "
        "Somanathan 2024; one city, one month).",
        "In Indian manufacturing plants, annual output falls about 2% per °C, and climate control removes the "
        "productivity loss (Somanathan et al., 1998–2012 data).",
        "Outdoor informal workers in Agra, Ajmer and Delhi lose an estimated 24.29 workdays a year to heat and "
        "indoor workers 14.78; lost wages are estimated at US$151.20 and US$89.23 per worker per year (IIED "
        "2026, modelled from a survey of 538 households).",
    ])
    fig(EVID / "ev_iied_losses.png", "Estimated workdays and wages lost to heat per worker per year, outdoor and "
        "indoor informal workers. Source: IIED 2026 (modelled from survey answers).", 14)
    H2("2.4 Why it keeps happening")
    B([
        ("Warnings stop at the district and assume outdoor sun. ", "IMD declares heat waves from station air "
         "temperature and issues heat-wave warnings by district; its only worker instruction is clock-based "
         "(avoid work outside 12 noon to 3 pm). Clock rules such as Odisha's (no outdoor work 11 am–3 pm, "
         "1 April–15 June 2026) cover outdoor sun only."),
        ("Nobody measures heat at the workplace. ", "None of the sources reviewed describes routine site-level "
         "measurement in India. The authors of SHRAM, India's district worker forecast, note that standards based "
         "on work intensity need on-site measurement and enforcement that the informal workforce lacks."),
        ("Employers set the schedule. ", "54.2% of outdoor and 64.4% of indoor workers never adjust their working "
         "hours; the authors attribute this to employer-set schedules (IIED 2026)."),
        ("Rest can cost pay. ", "Daily-wage workers earn less when work halts; one worker had six days' wages "
         "deducted after medically advised rest (IIED 2026)."),
        ("The law sets duties without a number. ", "The OSH (Central) Rules 2026 require work-rest cycles and, in "
         "some settings, temperature and humidity measurement, but a text search found no numeric heat limit."),
        ("Plans overlook indoor workers. ", "Only 3 of 37 Indian heat action plans reviewed explicitly acknowledge "
         "indoor workers (CPR 2023)."),
    ])


def s3():
    H1("3. Who is affected")
    B([
        ("Indoor process-heat workplaces: ", "hotel and restaurant kitchens, bakeries, snack units, laundries and "
         "workshops, which stay hot even in the cooler season."),
        ("Outdoor workers: ", "construction, loading and street work."),
        ("The decision-maker: ", "whoever sets the shift (supervisor, contractor or owner). This is the user who "
         "receives the plan."),
        ("City heat officers: ", "who need site-level data that district warnings do not give."),
    ])
    H2("Equity facts that shape the design")
    B([
        "31.6% of household heads in outdoor-worker households cannot read (17.2% in indoor-worker households), so "
        "the plan also goes out as a voice note and a picture board (IIED 2026).",
        "90.5% of outdoor-worker households and 77.2% of indoor-worker households are internal migrants, so the "
        "language is chosen per site, not assumed (IIED 2026).",
        "Mobile phone ownership is gendered, and phone advisories miss low-literacy readers, so a board at the "
        "site matters (CPR 2023; GSMA 2026).",
    ])
    fig(EVID / "ev_district_risk.png", "How CEEW rates 734 Indian districts for heat risk: 417 high or very high "
        "(57%, home to 76% of the population), 201 moderate, 116 low. Source: CEEW 2025, a composite risk index.",
        13)
    P("The persona, the user journey and the interview findings must come from the team's own interviews; they "
      "are deliberately not written here.", size=10, color=INK2, italic=True)


def s4():
    H1("4. What exists and where it stops")
    table([
        ["Approach (source)", "Scale", "What it gives", "Measures at workplace?", "Indoor workplaces?"],
        ["IMD heat-wave warnings (IMD FAQ)", "District, sub-division", "5-day heat-wave warnings, colour tiers; "
         "location temperature forecasts", "No", "Not designed for them"],
        ["SHRAM (UC Berkeley IECC)", "District, 700+", "Worker heat-stress forecasts 1, 3 and 7 days ahead, by work "
         "intensity, sun or shade", "No (none described)", "Not described"],
        ["CEEW heat-risk assessment (2025)", "District, 734", "Composite risk ranking; not a forecast", "No", "No"],
        ["CHAITRA atlas (UC Berkeley IECC)", "City ward", "Heat-risk decision support for city officials", "No", "No"],
        ["Sunny Lives (SEEDS–Microsoft 2022)", "Building (homes)", "Heat-risk scores from roof type, density, "
         "vegetation", "No", "Homes, not workplaces"],
        ["HEAT-SHIELD, Europe (Morabito 2019)", "Europe, ~1,800 stations", "WBGT forecasts with personal work-break "
         "advice, up to 46 days", "No", "Sun or shade only"],
        ["Clock rules (Odisha 2026; NDMA advisory)", "State, platform", "No outdoor work 11 am–3 pm (Odisha)", "No",
         "Outdoor sun only"],
        ["Singapore rule (Ministry of Manpower)", "Large outdoor sites", "On-site WBGT meter at construction sites of "
         "S$5 million+, shipyards, process plants; hourly checks; rest at WBGT 32 °C+", "Yes, large sites",
         "Outdoor work only"],
        ["SiteHeat (planned)", "Workplace", "Site forecast 1–5 days ahead and a work-rest plan, checked against an "
         "on-site logger", "Yes (planned)", "Yes (planned)"],
    ], [3.6, 2.4, 6.0, 2.5, 2.5], size=8.5)
    P("Across the sources reviewed, none measures heat at the worksite, covers indoor workplaces, or checks a "
      "forecast against on-site readings. This rests on absence in the sources opened, not on proof that nothing "
      "exists, so the project should not claim to be first.", size=10)


def s5():
    H1("5. How the idea works")
    fig(MOCK / "system_diagram.png", "System diagram of the planned system. Curves, bars and dots inside it are "
        "sketches, not data.", 17)
    B([
        ("1. Measure at the workplace. ", "A low-cost logger reads air temperature, humidity and black-globe "
         "temperature all shift. Together they give an estimate of WBGT."),
        ("2. Learn how this site differs. ", "A model compares the public (area) forecast with the logger readings "
         "hour by hour and learns the gap for this site, for example a kitchen that runs hottest at the lunch and "
         "dinner rush."),
        ("3. Forecast the site and send a plan. ", "Area forecast plus site gap gives a site forecast for the next "
         "1 to 5 days. Whoever sets the shift gets a work-rest plan; workers get a colour board at the site and a "
         "voice note."),
        ("4. Check it every day. ", "While the logger is at a site, the next day shows what really happened. "
         "Forecast and measurement go on a public scoreboard, and a one-tap reply records whether the plan was "
         "used."),
        ("5. Move the logger on. ", "After a few weeks the logger moves to the next site and the daily check there "
         "stops; the learned gap is meant to keep the forecast going. The pilot will test this, and section 7 "
         "shows a first test on weather stations."),
    ])


def s6():
    H1("6. Design details")
    H2("6.1 What the person who sets the shift receives")
    fig(MOCK / "alert_mockup.png", "Design mockup of the evening message and the board at the workplace. The "
        "site, hours, values and levels are examples. The rest rule is borrowed, as an example only, from "
        "Singapore's rule for outdoor work (at least 10 minutes of rest every hour for heavy work at WBGT 32 °C and "
        "above); it is not an Indian rule. Hindi is shown as an example language.", 17)
    H2("6.2 The logger")
    fig(MOCK / "logger_sketch.png", "Concept sketch of the logger, not built yet, not to scale.", 17)
    B([
        "WBGT indoors (no sun) = 0.7 × natural wet-bulb + 0.3 × globe; outdoors in sun = 0.7 × natural wet-bulb + "
        "0.2 × globe + 0.1 × air (US OSHA Technical Manual).",
        "Natural wet-bulb is not measured by the logger; it is estimated from the readings, which is an "
        "approximation whose error the pilot will report.",
        "Accuracy to aim for: ±1 °C air, ±5% humidity, ±2 °C globe, ±2 °C WBGT, and ±1 °C natural wet-bulb, the "
        "figures Singapore's Ministry of Manpower lists for workplace WBGT meters. Every logger will first run side "
        "by side with a reference instrument.",
    ])
    H2("6.3 Design choices and the evidence behind them")
    table([
        ["Design choice", "Evidence"],
        ["Measure where the work happens, hourly", "WBGT is most reliable measured at or near the work area; NIOSH "
         "advises hourly readings at the worker's position in the hottest part of the shift (NIOSH 2016; OSHA)."],
        ["A 50 mm matte-black metal globe, not a table-tennis ball", "Best of 17 small globes in a one-day test in "
         "Germany (radiant temperature error 0.95 K); table-tennis-ball globes erred 1.84–3.24 K, all reading low "
         "(Sulzer et al. 2022)."],
        ["Learn each site's offset, then move the logger on", "One cheap on-site logger cut WBGT error at 2 of 3 US "
         "sites and raised it at the third (Carter et al. 2020). The proof of concept (section 7) adds a first test."],
        ["Send the plan to whoever sets the shift", "54.2% of outdoor and 64.4% of indoor workers never adjust "
         "their hours; schedules are set by employers (IIED 2026)."],
        ["Voice note and picture board, not text alone", "31.6% of outdoor-worker household heads cannot read "
         "(IIED 2026); phone advisories miss low-literacy readers (CPR 2023)."],
        ["Check every forecast and publish the score", "No source reviewed validates a workplace forecast against "
         "on-site readings."],
    ], [5.2, 11.8], size=9)
    fig(EVID / "ev_globe_choice.png", "Mean radiant temperature error of small low-cost globes. Source: Sulzer et "
        "al. 2022 (one day in Germany; radiant temperature, not WBGT).", 13)
    fig(EVID / "ev_onsite_logger_effect.png", "WBGT error with and without one cheap on-site logger at three US "
        "sites. Source: Carter et al. 2020 (three sites; units not labelled in the paper's table).", 13)


def s7():
    H1("7. Proof of concept on real data")
    P("Question: can a free public weather forecast be corrected, using local station records, so that it "
      "predicts the daily maximum temperature and heat index 1 to 5 days ahead more accurately? This tests the "
      "forecast layer of the idea and, with weather stations standing in for sites, the 'weeks, not forever' "
      "step.")
    B([
        ("Observations: ", "NOAA GHCNh hourly reports. 382 Indian station files were screened; 46 stations were "
         "complete in all of 2024, 2025 and 2026; 27 of them entered the test (a random subset: the free forecast "
         "archive's request limit stopped the rest)."),
        ("Forecast: ", "DWD ICON from the Open-Meteo Previous Runs archive, from runs made 1 to 5 days before each "
         "hour. ICON was fixed for the whole run because the archive's default model for India changed in "
         "October 2025."),
        ("Training and test: ", "trained on 2024–25 only; tested on 1 March–30 June 2026, the pre-monsoon hot "
         "season, never used for any choice."),
        ("Compared: ", "the public forecast as issued; a simple bias correction per station; the corrected "
         "forecast (a LightGBM model of temperature and dew-point errors); persistence ('same as N days before')."),
        ("Scored: ", "daily maximum temperature and NWS heat index per day, about 3,100 station-days per lead; "
         "95% intervals from 1,000 station bootstraps."),
    ])
    H2("Main result: error of the daily maximum heat index (°C)")
    table([
        ["Days ahead", "Public forecast", "Simple bias correction", "Corrected forecast", "Persistence", "Error cut"],
        ["1", "2.38", "1.94", "1.87", "1.76", "22%"],
        ["2", "2.36", "2.00", "1.88", "2.18", "20%"],
        ["3", "2.47", "2.13", "1.98", "2.40", "20%"],
        ["4", "2.50", "2.19", "2.04", "2.64", "19%"],
        ["5", "2.58", "2.31", "2.12", "2.78", "18%"],
    ], [2.2, 2.9, 3.4, 3.0, 2.6, 2.4], size=9)
    P("The 95% interval of the cut excludes zero at all five leads (2 days ahead: 0.21 to 0.79 °C); the error "
      "was lower at 20 of the 27 stations. For daily maximum air temperature the cut is 14–19% (2 days ahead: "
      "1.58 → 1.33 °C).", size=10)
    fig(POCF / "poc_lead_mae_hi.png", "Daily maximum heat index: forecast error by lead time, 27 stations, test "
        "1 March–30 June 2026.", 15)
    H2("Weeks, not forever")
    P("Each station was predicted by a model that never saw it, then a logger was simulated for the first K weeks "
      "of the season and the learned offset kept after the logger left. Scored on 13 April–30 June, 2 days ahead: "
      "the heat-index error was 2.42 °C with no site data, 2.09 °C after one week and 1.95 °C after six weeks, "
      "against 2.05 °C for a model with two years of that station's history and 2.48 °C for the public forecast. "
      "The danger-day score (CSI) rose from 0.58 to 0.71. Air temperature changed less (1.50 → 1.42 °C).")
    fig(POCF / "poc_weeks.png", "Error against weeks of site data, with the public forecast and 'logger forever' "
        "reference lines.", 15)
    H2("Danger days and a case study")
    P("Two days ahead, the corrected forecast caught 71% of danger days (heat index of 41 °C or more) against 67% "
      "for the public forecast, with 17% false alarms against 24% (927 observed danger days). At Chennai, the "
      "station with the most danger days (chosen by a rule fixed in advance), the heat-index error 2 days ahead "
      "fell from 5.37 to 3.95 °C and danger days caught rose from 73 to 84 of 85, with 1 false alarm.")
    fig(POCF / "poc_danger_days.png", "Danger-day hit rate and false alarm ratio by lead time.", 15)
    fig(POCF / "poc_case_study.png", "Case study: Chennai, daily maximum heat index, 2 days ahead.", 15)
    H2("What this does and does not show")
    B([
        "Stations are airports and weather stations, not workplaces; the heat index is not WBGT. Nothing here "
        "measures a worksite or health.",
        "One hot season and 27 stations were tested; there is no winter or monsoon test.",
        "1 day ahead, persistence ('same as today') was slightly better (1.76 vs 1.87 °C).",
        "On days of 40 °C+ air temperature the corrected forecast caught fewer than the public forecast (hit rate "
        "53% vs 79%, 2 days ahead), because correcting each hour smooths the daily peak.",
        "For a new site with no local data, the gain was small and not significant (5% for heat index).",
        "Results are for DWD ICON, not the current default model. Full method and tables: prototype/results/"
        "RESULTS.md.",
    ], size=10)


def s8():
    H1("8. Feasibility: plan, cost and risks")
    H2("8.1 Suggested plan (to confirm)")
    table([
        ["When", "Step"],
        ["Early Dec 2026", "Build 10–20 loggers; run them one week side by side with a reference meter"],
        ["Late Dec – early Feb", "About 15 winter-hot sites for 6 weeks: kitchens, bakeries, laundries, workshops"],
        ["Jan – mid-Feb 2027", "'Weeks, not forever' test: calibrate 3–4 weeks, then forecast without the logger"],
        ["Jan – mid-Feb 2027", "User testing with 20–30 workers, 2–3 supervisors and 1 civic contact"],
        ["Competition dates", "Phase 1 results mid-December · Phase 2 due 22 Feb 2027 · South Asia final, Mumbai, "
         "March · Global Finale 20–21 May 2027"],
    ], [4.2, 12.8], size=9)
    H2("8.2 Parts cost for one logger (Indian online prices, 24 Nov 2026)")
    table([
        ["Part", "Role", "₹"],
        ["ESP32 development board", "Reads sensors, logs, uploads over Wi-Fi", "375"],
        ["SHT31-D sensor module", "Air temperature and humidity", "399"],
        ["DS18B20 waterproof probe", "Temperature at the globe centre", "59"],
        ["50 mm stainless ball + matte black paint", "The black globe", "478"],
        ["microSD module + 16 GB card", "Stores readings offline", "548"],
        ["18650 cell, holder, TP4056 charger", "Power", "214"],
        ["DS3231 real-time clock", "Time stamp for each reading", "164"],
        ["IP65 ABS box", "Keeps electronics dry", "110"],
        ["DIY radiation shield", "Shades the air sensor", "327"],
        ["Wires, perfboard, cable glands", "Assembly", "86"],
        ["Total per logger", "", "2,761"],
    ], [6.0, 8.5, 2.5], size=9)
    P("15 loggers: ₹41,408 in parts; ₹47,619 with 15% for shipping and contingency (an assumption). One Indian "
      "listing of an imported Kestrel 5400 WBGT meter: ₹59,849. A bought radiation shield instead of the DIY one "
      "raises a logger to ₹5,013. Not priced yet: the stand or clamp. A low-cost WBGT meter for use as a reference "
      "is listed at ₹2,354–5,939 on Amazon.in. Prices are a one-day snapshot; details in hardware/bom/BOM.md.",
      size=10)
    H2("8.3 Risks and the evidence for each")
    table([
        ["Risk", "Evidence", "Options"],
        ["Winter test window", "42% above the limit even in the cooler season; cooler-season maxima 32.2 °C (hotels), "
         "37.2 °C (die casting)", "Loggers at sites that are hot now; replay 2024–26 hot seasons at stations"],
        ["Cheap sensors read low", "Table-tennis globes 1.84–3.24 K low; cheapest meters under-read", "50 mm metal "
         "globe; a week beside a reference meter; publish the error"],
        ["Supervisors may not act", "54.2% / 64.4% never adjust hours; no study shows supervisors act on plans",
         "Test the message with supervisors; one-tap reply plus site visits"],
        ["Rest can become unpaid", "Wage deductions after rest (IIED 2026)", "Record pay on hot days; move heavy "
         "tasks to cooler hours rather than cut hours"],
        ["Data used against workers", "Worry about tracking with US wearables (AP 2024)", "Agree data use with "
         "workers first; site level only, no names"],
        ["Limits made for others", "NIOSH limits assume a 70 kg reference worker", "Show thresholds as screening "
         "values with their source; ask an occupational-health adviser"],
    ], [3.4, 7.0, 6.6], size=8.5)


def s9():
    H1("9. Impact")
    P("Impact should be stated as what will be measured, not as results borrowed from other studies.")
    table([
        ["What can be measured by February 2027", "How"],
        ["Sites and workers getting site-specific heat information (none found today)", "Logger placement log, "
         "signed by the site"],
        ["Forecast error at the sites against the public forecast", "Logger vs forecast, daily, on the public "
         "scoreboard"],
        ["Share of high-heat days on which the shift plan changed", "One-tap reply, checked on site visits"],
        ["Rest breaks and water seen on high-heat days", "Spot checks during visits"],
        ["Workers' reported symptoms and pay on high-heat days", "Short voice survey of workers"],
    ], [8.5, 8.5], size=9)
    H2("Possible harms to manage")
    B([
        "Rest can mean lost pay for daily-wage and piece-rate workers (IIED 2026).",
        "A logger that reads low gives false safety (Sulzer 2022; Cooper 2017).",
        "Site data could be used against workers (AP 2024, US wearables).",
        "Information alone may not change behaviour: a Delhi randomised trial is testing this, with no results yet "
        "(AEA registry 18841).",
    ], size=10)


def s10():
    H1("10. Scaling, policy and funding")
    B([
        ("Where it can spread: ", "more site types (kitchens, bakeries, laundries, workshops, construction) and "
         "more cities; CEEW rates 417 of 734 districts at high or very high heat risk."),
        ("Cost with scale: ", "one logger can serve several sites in turn, so the cost per site falls with the "
         "number of weeks a site needs, which the pilot will measure."),
        ("Policy: ", "the OSH (Central) Rules 2026 require work-rest cycles and, in some settings, temperature and "
         "humidity measurement, without a numeric trigger; heatwaves are notified disasters for 2026–31, and "
         "heatwave mitigation projects are eligible under the Disaster Mitigation Funds (project types not listed)."),
        ("Possible payers, all to be tested: ", "employers meeting the 2026 rules; construction welfare boards, "
         "which hold tens of thousands of crores of unspent cess (listed uses are welfare benefits); heat insurance "
         "schemes such as SEWA's, which covered 50,000 women in 2024–25 and whose 2023 trigger was set so high "
         "that some extremely hot days paid nothing."),
        ("Lasting benefit: ", "an open dataset of measured workplace heat in India, where the main measured study "
         "dates from 2012–13."),
    ])


def s11():
    H1("11. Honest limits")
    P("Judges will ask about these. Each line gives the fact and what the evidence allows the team to say.")
    B([
        "Not the first heat tool for Indian workers: SHRAM covers 700+ districts and HEAT-SHIELD gives work-break "
        "forecasts in Europe. Say what is different, never 'first'.",
        "IMD also issues location temperature forecasts; say heat-wave warnings are district-level.",
        "Indian law is not silent: the 2026 rules set duties, and Meghalaya's factory rules cap workroom wet-bulb at "
        "30 °C. The gap is the missing number and routine measurement.",
        "Site WBGT has been measured in India before, as research campaigns (2012–13), not as a routine service.",
        "Clock bans are cheap and exist; they miss indoor heat and the 9 in 10 exposures outside heatwaves (ILO, "
        "global).",
        "Cheap sensors read low; the logger must be checked against a reference and its error stated.",
        "The closest test of a site offset had mixed results (2 of 3 sites).",
        "Rest can become unpaid time: this is the main maladaptation risk.",
        "There is no evidence yet that heat information alone changes informal workers' behaviour in India.",
        "Cooling the site has measured effects; a forecast does not yet.",
        "Several big numbers are modelled ('potential hours', 'full-time-job equivalents'): quote them with their "
        "definitions.",
        "The proof of concept used weather stations, not workplaces, and the heat index, not WBGT.",
    ], size=10)


def s12():
    H1("12. What the team still has to do")
    B([
        "Talk to 5 or more workers, supervisors or owners at the chosen site type; note what they say, in their "
        "words.",
        "Write the persona and the hot-day journey from those conversations.",
        "Choose the city and site type; ask one or two sites to host a logger.",
        "Write the proposal text in your own words (the deck's yellow boxes), keeping every 'planned', 'example' "
        "and 'sketch' label.",
        "Record the 2-minute video and upload it as an unlisted YouTube link.",
        "Complete the AI-use statement truthfully, including this briefing and the proof-of-concept code.",
    ])


def s13():
    H1("13. References")
    for i, (cite, url) in enumerate(REFERENCES, start=1):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(f"{i}. {cite} ")
        r.font.size = Pt(9)
        r2 = p.add_run(url)
        r2.font.size, r2.font.color.rgb = Pt(8.5), RGBColor(0x1F, 0x6F, 0xD0)


if __name__ == "__main__":
    setup()
    cover()
    for f in (s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13):
        f()
    doc.save(OUT)
    print("saved", OUT)
