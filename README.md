# Simmmer

A heat plan for one workplace, sent to the person who sets the shift.

Heat warnings in India stop at the district. Simmmer corrects the free public forecast for a single kitchen, bakery or workshop, using a low-cost logger that stays for a few weeks. It then gives a work and rest plan for the next five days.

Entry by team SunriseCollector for the [Global Sustainability Challenge 2026–27](https://www.globalsustainabilitychallenge.org/), Adaptation & Resilience, heat resilience.

## Try it

Open `app/index.html` in a browser. There is nothing to install. Everything except the live forecast and the photos works offline.

| Page | What it does |
|---|---|
| Home | One guided path in eight steps: the need, case studies, the story of one business, before and after, the seasons, try it, proof, what's next. The business, Kiran Garments, is made up (`app/data/shop.js`); its weather is a real forecast. Includes the logger at work in 3D, a chat answered by the real bot code, a cost estimate, and tomorrow's live weather advice |
| Story (button on Home) | The whole project in 14 short animated scenes, in words a child can follow. Reads itself aloud, and opens without internet after the first visit |
| Logger (`logger.html`) | How the logger works, part by part, acted out by a 3D model: the black ball, the shield, inside the box, one reading from wake-up to phone, the heat score, a Wi-Fi cut and the cost. Everything is simulated |
| Simulator lab (`lab.html`) | Nine made-up workplaces in 3D, from a garment workshop to a glass works, each with a full day of sample data: measuring, learning, tomorrow's forecast, the work plan, the WhatsApp message, and the same place in the monsoon and in winter. **Run the demo** plays it all in about a minute and a half. `lab.html#bakery` opens a place, `lab.html#bakery-4` one of its steps, `lab.html#bakery-monsoon` or `#bakery-winter` a season |
| Try it | Hour-by-hour heat for five days, what to do, and a message to copy. Example kitchen, or a live forecast for 46 Indian cities |
| Worker board | Picture board and voice note in English, Hindi or Gujarati |
| Proof | Accuracy, what it does not prove yet, and a check of any station's 2026 season |
| WhatsApp chat (button on Home) | Demo of the WhatsApp bot on two pretend phones, a manager's and a worker's, in eight languages |
| Your phone (`phone.html`) | Any phone as a Simmmer device: place and live weather from the phone, a room reading typed in or sent by a Bluetooth sensor, a 30-second movement check, then tomorrow's plan for that room. Readings stay on the phone |
| User tests (link at the foot of each page) | A log of who tested it, what they said and what changed |

Live site: https://simmmer-nu.vercel.app/

To plan for a real site, choose **My city, live** on the Try it page. A sensor file can be added under **Change the workplace or shift**; its first line is `time,air_c,rh_pct,globe_c`.

`app/path.js` draws the guide bar at the bottom of every page and loads `app/tour.js`, the "Click here" bubbles and the list of 31 things to try. For a live talk, open the site with `?tour=off`; `?tour=on` brings the bubbles back. `app/logger3d.js` is the 3D logger, plain WebGL drawn from the Phase 1 sketch; devices without a graphics chip get `logger.webp` instead. The log on Home is made-up data and says so.

## Publishing

Vercel publishes every update to `claude/project-thread-x9banq`. The project is on Vercel's free plan, which refuses an update to a private repository when its author has no access to the Vercel project. A normal merge on GitHub makes the person merging the author, so use **Rebase and merge** for pull requests. It keeps each commit's own author.

## What is in this repository

| Folder | Contents |
|---|---|
| `app/` | The web app. Vercel serves this folder and runs `api/`, nothing else (`vercel.json`, `.vercelignore`) |
| `api/` | The WhatsApp bot's server part. Does nothing until the settings in `docs/whatsapp-setup.md` are filled in |
| `tests/`, `research/` | Calculation tests, and scripts that recheck the accuracy numbers |
| `docs/` | What Phase 2 still needs |
| `phase-1/` | The team's original files: deck, evidence, parts list, mockups, forecast backtest |

## Design

The site is built on [Spare Hour](https://github.com/8bsite/nonprofit-website-template), a free template by 8B under the MIT License (`app/THEME-LICENSE.txt`). `app/theme.css` and `app/theme.js` come from the template; `app/style.css`, `app/home.js` and `app/kiran.js` are ours. The licence asks us to keep its copyright notice. The logo is redrawn from the Phase 1 deck. Photos load from Unsplash under its free licence, and `app/photos.html` names every photographer. They are stock photos, not places we measured.

## What is real and what is not

| Part | Status |
|---|---|
| Forecast correction | Tested on 46 weather stations, March to June 2026. Error 14 to 15% lower, 1 to 5 days ahead |
| Site learning in this app | Tested with weather stations standing in for workplaces |
| WBGT calculation | Matches the team's Python code on 144 cases. Not checked against a real meter |
| Live forecast | Works. Checked on the live site against Open-Meteo on 22 December 2026, without a logger file |
| Kitchen and sewing workshop in the examples, and every workplace in the lab | **Simulated.** Only the weather and forecasts are real, and the lab's monsoon and winter days are made up too. The lab links to studies that measured places like these. The money won back is an assumption the visitor can change |
| Monsoon, cold, storm and fog advice (`app/season.js`) | **New and untested.** Uses published limits, listed in `docs/seasons.md`. The accuracy result does not cover it |
| Logger hardware | Not built |
| Phone page | Calculations tested. Location, movement and Bluetooth tested with simulated signals only, **not yet with a real phone or sensor**. The phone never measures the room itself |
| Workplace pilot and user tests | Not started |
| WhatsApp bot | Tested with made-up WhatsApp requests. **Not connected to WhatsApp yet**, no real message sent |
| All wording except English | Drafted by AI. Needs a native reader for each language |

## How the plan is made

1. The app compares logger readings with the public forecast for the same hours and learns the difference in air temperature, dew point and globe temperature for each clock hour.
2. It adds that difference to the next five days of forecast.
3. It estimates WBGT, the standard measure of heat stress at work. Natural wet-bulb is estimated, not measured.
4. It applies Singapore's bands for heavy outdoor work (31, 32 and 33 °C) and shows how many hours pass the stricter US NIOSH limit.

With no logger data the app will not show a board, because an outdoor forecast could wrongly tell indoor workers they are safe.

## Check the work

```
node --test tests/heat.test.js tests/season.test.js tests/bot.test.js tests/story.test.js tests/logger.test.js tests/lab.test.js
python research/recheck_46_stations.py <folder with pred_test.parquet and daily_test.parquet>
```

`research/results_46_stations.json` holds the numbers shown in the app. `docs/phase-2-readiness.md` lists what the deck needs next.

## Sources

Weather observations: NOAA GHCNh. Forecasts: DWD ICON through [Open-Meteo](https://open-meteo.com/). Rest bands: [Singapore Ministry of Manpower](https://www.mom.gov.sg/heat-stress-measures-for-outdoor-work). Work limits: [NIOSH 2016-106](https://www.cdc.gov/niosh/docs/2016-106/pdfs/2016-106.pdf).

## AI assistance

Claude wrote most of this prototype's code, its tests and this README, and recalculated the accuracy numbers. The team chose the problem, the idea and the design in the Phase 1 proposal. The challenge asks teams to declare significant AI assistance, so carry this statement into the Phase 2 submission.
