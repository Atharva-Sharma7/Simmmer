# Phase 1 proposal: how to finish it

The proposal is built by `build_deck.py` into `out\SiteHeat_Phase1_Proposal.pptx`, then exported to PDF by PowerPoint (`export_pdf.ps1`). It follows the official template's sections in order (title, executive summary, problem statement, proposed idea: overview, innovation and solution design, implementation plan, impact, scalability plan, supporting materials).

## What is already on the pages

Sourced facts and charts (from `evidence\FACT_SHEET.md`), the comparison of existing tools, the design mockups, the logger sketch, the parts prices, the proof-of-concept results, references and the AI-use statement to check.

## What only your team can write

The yellow "your words" boxes: problem and root causes, persona, journey, market size, interviews, the idea in your words, what is new, resources, how you handle each risk, stakeholder feedback, impact targets, success, scaling plan. The competition does not allow AI to write these parts.

Your route (chosen 24 Nov): edit the team copy in PowerPoint.
1. Open `team\SiteHeat_Proposal_TEAM_EDIT.pptx`. Do not open the file in `out\`: it is rebuilt automatically.
2. Type only inside the yellow boxes: click in a box, press Ctrl+A, then type. Your words replace the prompt. In the risk table (page 11) and the target column (page 15), click the yellow cell, press Ctrl+A, type.
3. Do not delete, move or rename the yellow boxes. Changes outside them are not carried over: tell Claude instead.
4. Save, close, and tell Claude "done". `harvest_team_text.py` reads your words into `data\team_text.json`, the deck is rebuilt with the latest proof of concept, charts and prices, and the PDF is exported.

Other route: answer `out\WRITING_SHEET.txt` (any language) and send it to Claude in the chat; Claude edits and translates (allowed by the rules) and rebuilds.

Do it yourself instead: put your text in `data\team_text.json` (one entry per item code; start a line with "- " for a bullet), then run:

```powershell
& "C:\Users\athar\.venvs\gsc-heat\Scripts\python.exe" build_deck.py
```

```powershell
powershell -ExecutionPolicy Bypass -File export_pdf.ps1 -Png
```

`out\team_text_still_empty.txt` lists the boxes that are still empty. No yellow box may remain in the PDF you upload.

## Before you upload

- PDF, under 10 MB, at most 50 pages (the portal's rules).
- No yellow boxes left; the project name and team details are yours.
- Every "planned", "example", "sketch" and "not built yet" label is still there.
- The AI-use statement on the last page is true and complete.
- Re-open any source link you quote (the reference list is on the last two pages).
- You upload it yourselves on the portal; Claude does not submit anything.
