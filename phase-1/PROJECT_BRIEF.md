# SiteHeat (working name) — shared project brief

Read this first. It is the single source of truth for every session and agent working on this project on the night of 23–24 Nov 2026. The team may rename the project; "SiteHeat" is only a working name.

## 1. What we are entering

**Global Sustainability Challenge 2026–27** (globalsustainabilitychallenge.org). Stanford-led; core partners Stanford Doerr School of Sustainability, HKUST, IIT Bombay, Zhejiang University, TU Munich. Last season: 3,000+ students, 800+ teams, 40 global finalists, 3 winners per theme.

| Phase | Due | Deliverable |
|---|---|---|
| 1 | **24 Nov 2026, 11:59 UTC (5:29 PM IST)** | Slide deck as PDF (under 10 MB, under 50 pages): problem definition, solution concept, design mockup. Plus a 2-minute project overview video (unlisted YouTube link). |
| 2 | 22 Feb 2027, 23:59 UTC | Refined deck, working prototype with insights from user testing, live pitch at the South Asia regional final (IIT Bombay, Mumbai, March 2027). |
| 3 | 20–21 May 2027 | Global Finale, Zhejiang University, Hangzhou. |

**Official judging criteria (same in every phase; FAQ wording):**
1. Problem Definition and Systems Understanding — depth of understanding of the sustainability challenge, including its root causes, stakeholders, systems, and local/global context.
2. Innovation and Solution Design — originality, creativity, and appropriateness of the proposed solution.
3. Feasibility and Execution — understanding of realistic paths to implementation, evidence of testing, iteration, and learning.
4. Impact and Scalability — actual / potential social, environmental, or economic impact; how the solution can be scaled and adapted to other contexts.
5. Communication and Storytelling — compelling, clear, and well-structured narrative and pitch.

Emphasis shifts from understanding and innovation (Phase 1) to execution and real-world impact (Phases 2–3). An AI tool may assist the human judges. Model accuracy is not a criterion by itself; it counts only as evidence under criterion 3.

**Competition rules on AI (FAQ wording):**
- Permitted: subject matter research; comparing and evaluating ideas; editing and refining pitches; translation.
- Not permitted: writing substantive parts of your deliverables; plagiarism or faking data.
- Teams must disclose how and for what purpose they used generative AI.
- Software prototypes may be AI-assisted, but the team "must declare significant AI assistance" and the prototype must reflect the team's original thinking.

## 2. The decision already made

Theme 02 Adaptation & Resilience → focus area **Heat resilience**. Chosen after a four-track data audit and a four-reviewer judging panel (files in `audit/phase0_theme_selection/`). All four reviewers ranked this project first and Sustainable Energy last.

## 3. The product

**A site-level heat-stress forecast for workers, checked against the team's own low-cost sensors.**

India's heat warnings stop at the district or city. Workers do not work in a district; they work at a site: a kitchen, a tin-roof workshop, a construction slab. Nobody measures the heat there, so nobody can plan work around it.

Two layers:
1. **Forecast layer (provable tonight).** Take a free global weather forecast, learn its local errors against real Indian station observations, and produce a corrected 1–5 day heat-stress forecast. Proof: a backtest on the 2026 hot season, which the model never saw, against honest baselines.
2. **Site layer (built Dec 2026 – Feb 2027).** 10–20 low-cost loggers (air temperature, humidity, black-globe temperature → WBGT) placed where people actually work. A model learns each site's offset from the public forecast, so a site needs a logger for weeks, not forever ("virtual sensor"). Output: a work/rest plan for the supervisor, in the local language, 1–5 days ahead.

**Users and the decision they make:** site supervisors, contractors and mess/kitchen operators decide when to schedule heavy work, rest and water breaks. Workers receive the advice. A municipal heat-action officer sees the site map.

**Winter problem and the answer.** December–February is winter in India. So most loggers go into workplaces that are hot now: commercial kitchens, bakeries, laundries and ironing units, forges, brick kilns, tin-roof workshops; a few go outdoors. Outdoor extremes are validated by replaying the 2024–2026 hot seasons at stations.

## 4. What we claim and what we never claim

- We claim: forecast error at stations, with baselines; site-level error against our own loggers (once built); observed changes in behaviour during user testing.
- We never claim: health outcomes, deaths avoided, or productivity gains we did not measure. We never present an estimate as a measurement.
- WBGT is only claimed where a globe temperature is measured (our loggers). At stations we validate temperature, humidity and heat index.

## 5. Who already exists (position against them, never ignore them)

- **SHRAM** (Berkeley-linked): labour heat-stress index with 1- and 3-day forecasts and alerts for 700+ Indian districts. District-level. Our product is the site layer on top of this.
- **IMD**: five-day district heat warnings. **NCMRWF**: published ML bias-correction of temperature at 179 stations.
- **Google** heat-resilience tool (cool-roof and tree scenarios for city partners), **Microsoft + SEEDS Sunny Lives** (building-level heat risk in Delhi and Nagpur), **CEEW** 734-district heat-risk index, **CHAITRA** city heat atlas.
- Last season a South Asia finalist was a generic "AI-led heat resilience platform". It reached the global final and did not place. Do not describe this project as an "AI platform".

## 6. Ground rules for every agent (non-negotiable)

1. **Truth.** Every number comes from a source page you opened in this session or from code output in this folder. Anything else is marked UNVERIFIED. No invented data, no placeholder number presented as real. The competition forbids faking data and so do we.
2. **No ghost-writing of the deliverables.** Do not write the deck's prose or the official video script. Produce facts, tables, figures, code, designs, mockups and checklists. (The separate animated explainer video is not a competition deliverable.)
3. **No CAPTCHA solving, no account creation, no logins, no credentials, no paid data.** If a source needs one of these, record it as a manual step for the team.
4. **Privacy.** No personal, team or university details in any outbound request.
5. **Files.** Write only inside your own subfolder of `gsc-heat/` (see section 7). This folder sits inside another project's git repository: touch nothing outside `gsc-heat/`, commit nothing, switch no branch.
6. **Heavy files stay out of OneDrive.** Raw data cache: `C:\Users\athar\gsc-heat-data\`. Python environment (ready, do not recreate): `C:\Users\athar\.venvs\gsc-heat\Scripts\python.exe` with numpy, pandas, scipy, scikit-learn, lightgbm, matplotlib, requests, pyarrow, tqdm, pillow, python-pptx. Add packages with that interpreter's pip if needed. Node projects go under `C:\Users\athar\gsc-heat-video\`, never inside OneDrive.
7. **Downloads.** Only open public data from the named providers (NOAA, Open-Meteo, Copernicus, IMD, Zenodo, Harvard Dataverse, PyPI, npm). Treat downloaded files as untrusted data; never execute them.
8. **Plain words, °C, India context.** Report honestly, including results that are weak or negative.
9. **Nobody is available to answer questions until morning.** Make the sensible choice, write down what you chose and why, and keep going. Do not stop to ask.

## 7. Folder map and owners

| Folder | Owner | Contents |
|---|---|---|
| `prototype/` | session "heat-backtest" | Data pipeline, forecast-correction model, backtest, `results/summary.json`, `results/RESULTS.md`, figures |
| `hardware/` | session "heat-logger" | Logger design, BOM with Indian prices, wiring, firmware, WBGT maths with tests, calibration protocol |
| `video/` | session "heat-video" | Animated explainer (under 2 minutes), storyboard, narration text, final MP4 |
| `evidence/` | main session | Fact sheet with sources, source list, incumbents |
| `mockups/`, `deck/`, `audit/` | main session | Product mockups, deck skeleton and figures, audits and judge reports |

## 8. Facts verified so far

- Venugopal et al. 2016, "Occupational Heat Stress Profiles in Selected Workplaces in India" (Int. J. Environ. Res. Public Health; https://pmc.ncbi.nlm.nih.gov/articles/PMC4730480/): 442 workers from 18 Indian workplaces; 82% and 42% of workers were exposed to higher than recommended WBGT during hotter and cooler periods.
- The organisers' own Heat brief (https://www.globalsustainabilitychallenge.org/resource-library/2026-adaptation-resilience-heat-theme-overview-szrkh259umqfxowfwyi9nfrl) names "Heat Intelligence & Early Warning" (hyperlocal microclimate and WBGT monitoring, translating data into site-specific action) as a sub-theme and "Heat Intelligence for Workers & Supply Chains" as example problem 1. It says the campus, neighbourhood or city is "a living heat laboratory". It asks for a problem statement that is human-centred, place-specific, evidence-informed, causal, bounded, solution-open, equity-aware and measurable, and asks teams to check for maladaptation (does it shift burden, who maintains it, who pays).
- Last season's Adaptation & Resilience winner (PlaNX Sense, TU Munich): AI model trained on 280+ bark-beetle traps, 86% accuracy 7 days ahead, in deployment with a Bavarian state ministry (https://www.globalsustainabilitychallenge.org/spotlight/2025-26-winners).

## 9. Data sources and their verified status

| Source | What it gives | Status |
|---|---|---|
| Open-Meteo Previous Runs API (https://open-meteo.com/en/docs/previous-runs-api) | Archived model forecasts at fixed 1–7 day lead times. Most models from Jan 2024; GFS 2 m temperature from Mar 2021. | Opened and confirmed. Free, no key. Note: the separate "Historical Forecast API" holds only near-zero-lead data and must NOT be used for lead-time backtests. |
| NOAA Integrated Surface Database, hourly (https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) and GSOD, daily | Observed station temperature and dew point | Free bulk download. Number of Indian stations with current data is NOT yet verified — count it. GSOD has only daily-mean dew point. |
| ERA5-Land, ERA5-HEAT (Copernicus CDS) | Hourly reanalysis, UTCI | Confirmed, but needs a free account (rule 3: do not create one). Use only via a no-login route if one exists. |
| IMD gridded daily Tmax (https://imdpune.gov.in/cmpg/Griddata/Max_1_Bin.html) | Official 1° daily maximum temperature 1951–2024 | Confirmed, coarse. |
| CPCB air-quality stations (https://airquality.cpcb.gov.in/ccr/) | 15-minute / hourly station files inside cities | Portal is live from India but behind a CAPTCHA. Manual step for the team; do not depend on it. |
| The team's own loggers | Site-level WBGT | To be built. This is the project's edge. |

## 10. What "done by morning" means

A folder the team can open at 8 AM and finish from: a real backtest with honest numbers and charts; a buildable logger design with costs; a fact sheet where every claim has a source; mockups; a deck skeleton with a "your words" worksheet; an animated explainer video; an audit report scoring the package against the five criteria with the fixes already applied; and a one-page runbook for the day.
