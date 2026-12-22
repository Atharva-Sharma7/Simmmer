"""Reads the team's own words out of a PPTX the team edited, into data/team_text.json.

    python harvest_team_text.py team\\SiteHeat_Proposal_TEAM_EDIT.pptx

Only the yellow "your words" boxes are read (shapes named TEAM_<key>, and the team cells in the risk
and impact tables). A box still showing its prompt counts as empty. Existing entries in team_text.json
are replaced only by a box that now has real text. Everything else on the slides is rebuilt from the
evidence by build_deck.py, so edits outside the yellow boxes are reported, not merged.
"""
import json
import sys
from pathlib import Path

from pptx import Presentation
from pptx.oxml.ns import qn

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
MARK = "✍"


def para_lines(tf):
    out = []
    for p in tf.paragraphs:
        t = "".join(r.text for r in p.runs).strip()
        if not t:
            continue
        pPr = p._p.find(qn("a:pPr"))
        bullet = pPr is not None and pPr.find(qn("a:buChar")) is not None
        out.append(("- " if bullet else "") + t)
    return out


LABELS = ("YOUR WORDS", "OUTLINE · REWRITE IN YOUR OWN WORDS", "OUTLINE")


def clean(lines, prompt, outline=""):
    keep = []
    for t in lines:
        s = t.lstrip("- ").strip()
        if s.startswith(MARK):
            s = s.lstrip(MARK).strip()
            for lab in LABELS:
                if s.upper().startswith(lab):
                    s = s[len(lab):].strip(" ·:-")
                    break
        if not s or s == prompt.strip():
            continue
        keep.append(t if t.startswith("- ") else s)
    text = "\n".join(keep).strip()
    norm = lambda v: " ".join(x.lstrip("- ").strip() for x in v.split("\n") if x.strip())
    if outline and norm(text) == norm(outline):
        return ""          # the AI outline, untouched: not the team's words
    return text


def main(path):
    fields = json.loads((DATA / "team_fields.json").read_text(encoding="utf-8"))
    op = DATA / "outline.json"
    outline = json.loads(op.read_text(encoding="utf-8")) if op.exists() else {}
    tt_path = DATA / "team_text.json"
    team = json.loads(tt_path.read_text(encoding="utf-8")) if tt_path.exists() else {}
    prs = Presentation(path)
    by_name = {}
    for idx, slide in enumerate(prs.slides, start=1):
        for sh in slide.shapes:
            by_name.setdefault(sh.name, []).append((idx, sh))
    got, empty, missing = [], [], []
    for key, f in fields.items():
        hits = by_name.get(f["shape"] or "", [])
        if not hits:
            missing.append(key)
            continue
        idx, sh = hits[0]
        if f["kind"] == "shape":
            if not sh.has_text_frame:
                missing.append(key)
                continue
            val = clean(para_lines(sh.text_frame), f["prompt"], outline.get(key, ""))
        else:
            if not sh.has_table:
                missing.append(key)
                continue
            val = clean(para_lines(sh.table.cell(f["r"], f["c"]).text_frame), f["prompt"], outline.get(key, ""))
        if val:
            team[key] = val
            got.append(key)
            left = [x.lstrip("- ").strip() for x in outline.get(key, "").split("\n")
                    if x.strip() and x.lstrip("- ").strip() in val]
            if left:
                print(f"note: [{key}] still contains outline lines unchanged: {len(left)}")
        else:
            empty.append(key)
    tt_path.write_text(json.dumps(team, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"read {len(got)} boxes with text, {len(empty)} still empty, {len(missing)} not found")
    if missing:
        print("not found (box deleted or renamed?):", ", ".join(missing))
    if empty:
        print("still empty:", ", ".join(empty))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
