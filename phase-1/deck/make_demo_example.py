"""Makes deck/out/DEMO_finished_answers_FICTIONAL_example.docx.

A worked example of a filled answer sheet for a made-up project in a made-up town, so the team can see the
level of detail each answer needs. It is not the team's project and contains no real data.
"""
from pathlib import Path

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

import make_answer_sheet as M

OUT = Path(__file__).resolve().parent / "out" / "DEMO_finished_answers_FICTIONAL_example.docx"
RED = RGBColor(0xD0, 0x3B, 0x3B)

EXAMPLE = [
    "Project: MandiAlert (example). Team: Team Example, Example Institute of Technology. Members: A. Example "
    "(3rd year, Civil), B. Example (2nd year, Computer Science), C. Example (3rd year, Economics).",

    "Riverpur (a made-up town), the riverside vegetable market where about 200 vendors sell from the ground "
    "next to the river. We chose it because two of us live 2 km away and the market floods every monsoon; "
    "vendors lose stock when the water rises at night.",

    "We spoke to 9 vendors, 2 market-committee members and 1 ward officer at the market on 18–20 November. "
    "A vegetable seller of 12 years: “The water comes at night. By the time someone phones, the sacks are "
    "wet.” A committee member: “We get the district warning, but it is for the whole district, not for our "
    "ghat.” The ward officer: “We would use a market-level alert if it proves reliable for one season.” What "
    "surprised us: most vendors trust a neighbour's phone call more than any official message.",

    "“Sita” (name changed), 41, sells tomatoes and onions. She arrives at 4:30 AM and leaves at 2 PM, and "
    "earns from each day's sales. The market committee decides where stalls go. When the river rises she "
    "carries her stock to her cousin's shop 1 km away; last monsoon she lost three days of stock because the "
    "water came before dawn. Her words: “If I knew one evening before, I would not bring the sacks.”",

    "Vendors at Riverpur market lose stock and income when the river rises suddenly, mostly at night. The "
    "district flood warning is too broad to tell them whether their market will flood, and nobody watches the "
    "river level at the ghat. So they move stock too late, or move it for nothing and lose a day's sales.",

    "We will put a low-cost water-level sensor at the ghat and turn the district rain forecast into a "
    "market-level warning 12–24 hours ahead, learned from the sensor. Vendors get a voice message and a "
    "coloured flag at the market gate. Unlike the district warning, it speaks about this market only, and "
    "every warning is checked against the sensor and published.",

    "A builds the sensor, B builds the forecast and the messages, C runs interviews and the partnership with "
    "the market committee, which has agreed to host the sensor on its building. December: build and test the "
    "sensor; January–February: send warnings and record what vendors do. Risks: sensor theft (mount it on "
    "the committee building); false alarms (publish the hit rate every week); vendors without phones (the "
    "flag at the gate).",

    "By February: 150 vendors receiving warnings; at least 8 in 10 river rises flagged 12 hours ahead; stock "
    "losses reported by vendors before and after. Success means vendors move stock in time and trust the "
    "flag. Next: three more riverside markets in the district. Possible payers: market-committee fees or the "
    "ward's disaster fund. Extra costs: sensor ₹3,000, messages ₹500 a month, travel ₹2,000.",
]


def main():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(2.0)
    sec.top_margin = sec.bottom_margin = Cm(1.8)
    st = doc.styles["Normal"]
    st.font.name, st.font.size = "Calibri", Pt(11)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")

    p = doc.add_paragraph()
    r = p.add_run("DEMO ONLY: A MADE-UP EXAMPLE PROJECT, NOT SITEHEAT")
    r.bold, r.font.size, r.font.color.rgb = True, Pt(16), RED
    p = doc.add_paragraph()
    r = p.add_run("This shows how detailed a finished answer sheet should be. The project, the town, the people "
                  "and the numbers are invented for the example. Replace everything with your own project (the "
                  "SiteHeat facts are in SiteHeat_Team_Answers_DRAFT.docx) and with interviews you really did. "
                  "Never copy invented people or numbers into the proposal.")
    r.font.size, r.font.color.rgb = Pt(10.5), M.INK2

    for (title, question, _notes), answer in zip(M.QUESTIONS, EXAMPLE):
        hp = doc.add_paragraph()
        hp.paragraph_format.space_before = Pt(10)
        rr = hp.add_run(title)
        rr.bold, rr.font.size, rr.font.color.rgb = True, Pt(13), M.ACCENT
        qp = doc.add_paragraph()
        rq = qp.add_run(question)
        rq.font.size, rq.font.color.rgb = Pt(10), M.INK2
        t = doc.add_table(rows=1, cols=1)
        M.borders(t, "D6D8DC")
        c = t.cell(0, 0)
        M.shade(c, "F1F2F4")
        cp = c.paragraphs[0]
        r1 = cp.add_run("Example answer (made up): ")
        r1.bold, r1.font.size, r1.font.color.rgb = True, Pt(9.5), RED
        r2 = cp.add_run(answer)
        r2.font.size, r2.font.color.rgb = Pt(10.5), M.INK

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUT)
    print("saved", OUT)


if __name__ == "__main__":
    main()
