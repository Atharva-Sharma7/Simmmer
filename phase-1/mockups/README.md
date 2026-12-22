# Slide 9 visuals

Three design mockups for the "Supporting materials" slide. They show a planned system. Nothing in them is a measurement.

| File | What it shows | Size |
|---|---|---|
| `system_diagram.png` | How the system works, in five steps, on top of the area-level tools that exist today | 3840 × 2160 |
| `alert_mockup.png` | The message to the person who sets the shift, with notes, and the board at the workplace | 3840 × 2160 |
| `alert_phone_only.png` | The phone alone, for a slide where you write the notes yourselves | 1240 × 2160 |
| `logger_sketch.png` | Concept sketch of the logger and how three readings become WBGT | 3840 × 2160 |

## Before you put them in the deck

1. **Give each picture its own full-width page** (for example 9a, 9b, 9c). At half width the small text cannot be read, and the small text is where "planned", "example" and "sketch" are written.
2. **Make them yours.** The site ("Kitchen, stove line"), the hours, the weekday, the language and the name "SiteHeat" are examples. Change them to your real site and your own name.
3. **Keep the labels that say "example", "sample", "sketch", "planned" and "not built yet".** The rules forbid faking data. These labels are what keep the pictures honest. If you use `alert_phone_only.png`, write beside it that the site, hours and values are examples and that the rest rule is borrowed from Singapore's rule for outdoor work.
4. **Declare the AI help.** These pictures were drawn with AI assistance. Say so in your AI-use statement.

## Five choices in the pictures that are yours to confirm

These were chosen so the pictures make sense. Change them if your plan is different.

| In the picture | What it assumes |
|---|---|
| Logger part 3: "sends them on when it has a connection" | The logger uploads its readings (for example over Wi-Fi). If you will collect memory cards by hand, say so, and change step 4 of the diagram from "the next day" to "when the card is read". |
| Logger part 1: 50 mm matte-black metal globe | This matches the evidence in the fact sheet. The unfinished code in `hardware\wbgt\globe.py` still assumes a 40 mm table-tennis ball, which the same evidence says reads low. Use one globe everywhere. |
| Alert: "Heavy prep work before 11 AM" | That a kitchen can move its heavy preparation earlier. Replace it with what your interviews say can really be moved. |
| Alert and board: 11 AM to 2 PM | An example hot spell at the lunch-cooking rush, chosen to differ from the usual "12 to 3" advice. It is not a finding. |
| Logger strip: "estimated from the logger's readings" | How natural wet-bulb is estimated. The unfinished code in `hardware\wbgt\` also needs an assumed air speed. If your design keeps that, add "and an assumed air speed". |

## How to change a picture

1. Open the matching file in `src\` in any text editor (Notepad works).
2. Change the words. In `alert_mockup.html` the example values sit in the block marked `EDIT HERE` near the bottom.
3. If you change the hot hours, change every place together, or the pictures will disagree. Only the phone's bars follow the `EDIT HERE` values. The hours are also typed by hand in `alert_mockup.html` (the red banner in Hindi and English, the first two plan lines, the note beside pin 2, the board, and the sentence above the board) and in `system_diagram.html` (the list of 16 bar levels in step 3, and "lunch and dinner rush" in step 2). Search both files for `11`.
4. Make the PNGs again:

```powershell
powershell -ExecutionPolicy Bypass -File render.ps1
```

The script needs Google Chrome. It writes the PNGs next to itself.

## Where each figure in the pictures comes from

All five pages below were re-opened on 24 Nov 2026 during the AI fact-check. Open each link yourselves before you cite it.

| Figure | Source |
|---|---|
| WBGT formulas (indoors: 0.7 natural wet-bulb + 0.3 globe; outdoors in sun: 0.7 natural wet-bulb + 0.2 globe + 0.1 air) | [US OSHA Technical Manual, heat chapter](https://www.osha.gov/otm/section-3-health-hazards/chapter-4) |
| Rest rule in the alert (at least 10 minutes every hour for heavy work at WBGT 32 °C and above) | [Singapore Ministry of Manpower](https://www.mom.gov.sg/heat-stress-measures-for-outdoor-work). It is a rule for outdoor work in Singapore. It is borrowed here as an example only. |
| Accuracy to aim for (±1 °C air, ±5% humidity, ±2 °C globe, ±2 °C WBGT; ±1 °C natural wet-bulb) | [Singapore Ministry of Manpower FAQ](https://www.mom.gov.sg/heat-stress-measures-for-outdoor-work/faqs-on-heat-stress-measures-for-outdoor-work) |
| 50 mm matte-black metal globe, best of 17 small globes | [Sulzer et al. 2022](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC8914846/fullTextXML). One test day in Germany; it measured radiant temperature, not WBGT. |
| District heat forecasts for workers (SHRAM) | [Berkeley IECC](https://iecc.gspp.berkeley.edu/resources/heat-stress-monitoring/) |
| Every temperature, hour and level in the alert and the bar charts | Examples. Not measured. |

## How the pictures were checked

Four independent AI review passes read the first versions (facts, with the source pages re-opened; Hindi; the five official criteria; layout). A second AI pass then re-checked the Hindi and the revised pictures. Most of the fixes are applied. Three were left on purpose: IMD and SHRAM are not spelled out, the phone-only picture carries no long note, and `globe.py` is unchanged. These reviews were done by AI, so count them in your AI-use statement, and have a Hindi speaker on the team read the phone and the board before you submit. The main fixes: every "pilot" sentence is now in the future tense; the Singapore rule is marked as borrowed and not written for kitchens; the risk that rest can mean lost pay is named; WBGT is called an estimate; the Hindi gained time-of-day words; the top heat level carries a shape as well as a colour.
