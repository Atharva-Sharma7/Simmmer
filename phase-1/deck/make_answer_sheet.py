"""Makes deck/out/SiteHeat_Team_Answers.docx: the eight questions for the team, with space to answer.
The team fills it in Word (any language) and sends it back; their answers are then edited into the deck.
"""
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

OUT = Path(__file__).resolve().parent / "out" / "SiteHeat_Team_Answers.docx"
OUT_DRAFT = Path(__file__).resolve().parent / "out" / "SiteHeat_Team_Answers_DRAFT.docx"

# Pre-filled for the draft: suggestions and facts already in the deck, clearly marked. Nothing here is the
# team's own words, and nothing stands in for interviews the team has not done.
DRAFT = {
    1: [("SUGGESTION (confirm or change)",
         "Site types that are hot even in December–February, so the pilot can measure real heat in winter: "
         "hotel and restaurant kitchens, bakeries, laundries and ironing units, metal workshops. City: [yours]. "
         "Why: [your reason, e.g. where your team can visit every week]."),
        ("From the deck", "In 18 measured Indian workplaces, 42% of workers were above the heat limit even in "
         "the cooler season; indoor hotel and bakery units reached 34.8 °C and 34.0 °C WBGT in the hot season.")],
    2: [("NOT DRAFTED", "Only real conversations can go here. Quick way today: three 10-minute talks (a cook "
         "or kitchen helper, a supervisor or owner, one more worker). Ask: when is it hottest, what do you do "
         "then, who decides breaks, does rest cost pay? Note 2–3 things each one said.")],
    3: [("NOT DRAFTED", "Comes from one of the people you talk to (change the name).")],
    4: [("POINTS FROM THE DECK YOU CAN USE",
         "82% and 42% of measured workers above the limit (hot / cooler season) · nine in ten heat exposures "
         "happen outside a heatwave · warnings and worker forecasts stop at the district · schedules are set by "
         "employers (54–64% never adjust hours) · rest can cost pay."),
        ("YOUR 2–3 SENTENCES", "[ ]")],
    5: [("POINTS FROM THE DECK YOU CAN USE",
         "Logger at the workplace + free public forecast corrected for that site → 1–5 day site forecast → "
         "work-rest plan to whoever sets the shift, with a colour board and voice note for workers · checked "
         "every day against the logger · the logger moves on after a few weeks · SHRAM and IMD stop at the "
         "district and do not measure at the site · proof of concept: 13–19% lower forecast error; one week of "
         "local data cut a new station's error from 2.65 to 2.27 °C."),
        ("YOUR 2–3 SENTENCES", "[ ]")],
    6: [("SUGGESTION (confirm or change)",
         "Timeline as on page 10: build 10–20 loggers in early December, one week side by side with a "
         "reference meter, about 15 sites for 6 weeks, 'weeks, not forever' test in January–February, user "
         "testing with 20–30 workers and 2–3 supervisors. Risks on page 11: both options listed for each risk."),
        ("FROM THE DECK", "A low-cost WBGT meter to borrow or buy as the reference: ₹2,354 to ₹5,939 on "
         "Amazon.in (no accuracy figure seen for the cheaper one)."),
        ("YOURS", "Who in the team does what: [ ] · sites or partners who agreed: [ ]")],
    7: [("SUGGESTION (confirm or change)",
         "Targets by February: about 15 sites, 20–30 workers, every forecast checked against the logger; share of "
         "high-heat days on which the plan was used: [your target]."),
        ("FROM THE DECK", "Parts: ₹2,761 per logger, ₹47,619 for 15 with 15% for shipping. Possible payers to "
         "test: employers meeting the 2026 rules, disaster mitigation funds, construction welfare boards, heat "
         "insurance schemes."),
        ("YOURS", "What success means to you: [ ] · where next: [ ] · travel and printing costs: [ ]")],
}
INK, INK2, ACCENT = RGBColor(0x0B, 0x0B, 0x0B), RGBColor(0x52, 0x51, 0x4E), RGBColor(0xD9, 0x48, 0x0F)

QUESTIONS = [
    ("1. Names",
     "Project name (keep “SiteHeat” or choose your own), team name, university, and each member’s name, year "
     "and branch.",
     ["Goes on: title page."]),
    ("2. City and workplaces",
     "Which city, which kind of workplace (hotel or restaurant kitchen, bakery, laundry, workshop, construction), "
     "and why you chose it.",
     ["Goes on: problem statement, market size."]),
    ("3. Interviews",
     "Who you talked to (how many workers, supervisors, owners), where and when, and two or three things they "
     "said, in their words if you can. If you have not talked to anyone yet, write that, and when you will.",
     ["Goes on: research, interviews, feedback on the idea.", "Only real conversations: the rules forbid made-up "
      "data."]),
    ("4. One person’s day",
     "One person you spoke to (change the name): job, shift hours, how they are paid (daily wage, piece rate, "
     "salary), who sets their schedule, and what the heat does to them from the start to the end of the shift.",
     ["Goes on: persona and the user journey (before the shift, morning, hottest hours, afternoon, evening)."]),
    ("5. The problem, in your words",
     "Two or three rough sentences: what is wrong, for whom, and why it keeps happening.",
     ["Facts you can point to are already in the deck: 82% / 42% of measured workers above the heat limit; "
      "warnings stop at the district; schedules set by employers; rest can cost pay."]),
    ("6. Your idea, in your words",
     "Two or three rough sentences: what you will build, how it helps the people you met, and what is new "
     "compared with SHRAM and IMD.",
     ["The deck already shows the system diagram, the alert mockup, the logger and the proof of concept."]),
    ("7. Plan",
     "Who in the team does what; any sites, employers or partners who have agreed; anything to change in the "
     "suggested December–February timeline; and for each of the six risks on page 11, option 1 or 2 or your "
     "own answer.",
     ["Risks: winter test window · cheap sensors read low · supervisors may not act · rest can become unpaid · "
      "site data used against workers · limits made for other populations."]),
    ("8. Impact, scale and costs",
     "Your targets by February (number of sites, number of workers, share of hot days on which the plan was "
     "used); what success means to you; where you would go next; who might pay; and extra costs (travel, "
     "printing, messages).",
     ["Parts for one logger are already priced: ₹2,761 (₹47,619 for 15 with shipping)."]),
]


def shade(cell, hex_fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tcPr.append(shd)


def borders(table, color="D6D8DC"):
    tblPr = table._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "6")
        el.set(qn("w:color"), color)
        b.append(el)
    tblPr.append(b)


def main(draft=False):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(2.0)
    sec.top_margin = sec.bottom_margin = Cm(1.8)
    st = doc.styles["Normal"]
    st.font.name, st.font.size = "Calibri", Pt(11)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")

    h = doc.add_paragraph()
    r = h.add_run("SiteHeat · Phase 1 proposal · your team’s answers")
    r.bold, r.font.size, r.font.color.rgb = True, Pt(18), INK
    p = doc.add_paragraph()
    r = p.add_run("Answer each question in the box under it, in any language; rough sentences are fine. Leave a "
                  "box empty if you do not know yet. Write only what is true for your team. Save the file and "
                  "send it back in the chat: Claude edits and translates your answers into the proposal (the "
                  "competition allows AI to edit and translate, not to write the proposal for you).")
    r.font.size, r.font.color.rgb = Pt(10.5), INK2

    if draft:
        p = doc.add_paragraph()
        r = p.add_run("DRAFT: suggestions and facts from the deck are filled in and marked. Your own words, your "
                      "interviews and your team details are still yours to write; nothing was invented for them.")
        r.bold, r.font.size, r.font.color.rgb = True, Pt(10.5), ACCENT

    for qi, (title, question, notes) in enumerate(QUESTIONS):
        hp = doc.add_paragraph()
        hp.paragraph_format.space_before = Pt(12)
        rr = hp.add_run(title)
        rr.bold, rr.font.size, rr.font.color.rgb = True, Pt(13), ACCENT
        qp = doc.add_paragraph()
        rq = qp.add_run(question)
        rq.font.size, rq.font.color.rgb = Pt(11), INK
        for n in notes:
            np_ = doc.add_paragraph(style="List Bullet")
            rn = np_.add_run(n)
            rn.font.size, rn.font.color.rgb, rn.italic = Pt(9.5), INK2, True
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        borders(t, "E0A100")
        c = t.cell(0, 0)
        shade(c, "FFF6DC")
        c.width = Cm(17.0)
        tr = t.rows[0]._tr
        trPr = tr.get_or_add_trPr()
        hgt = OxmlElement("w:trHeight")
        hgt.set(qn("w:val"), str(int(Cm(3.2).twips if hasattr(Cm(3.2), "twips") else 1814)))
        hgt.set(qn("w:hRule"), "atLeast")
        trPr.append(hgt)
        cp = c.paragraphs[0]
        ra = cp.add_run("Your answer: ")
        ra.bold, ra.font.size, ra.font.color.rgb = True, Pt(10), RGBColor(0x7A, 0x53, 0x00)
        if draft:
            for lab, txt in DRAFT.get(qi, []):
                dp = c.add_paragraph()
                r1 = dp.add_run(lab + ": ")
                r1.bold, r1.font.size, r1.font.color.rgb = True, Pt(9.5), RGBColor(0x7A, 0x53, 0x00)
                r2 = dp.add_run(txt)
                r2.font.size, r2.font.color.rgb = Pt(10), INK2

    path = OUT_DRAFT if draft else OUT
    path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(path)
    print("saved", path)


if __name__ == "__main__":
    import sys
    main(draft="--draft" in sys.argv)
