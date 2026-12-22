# Simmmer through the year

`app/season.js` adds monsoon, cold, storm and fog advice beside the heat plan. Heat stays the main product.

**Status: new and untested.** The 14 to 15% lower error on 46 stations covers hot-season heat only. Cold, rain, storm and fog advice applies published limits to a free forecast, and no workplace has tried it. The page must show the tag that `Season.say` returns.

| Season | Who needs it most | What Simmmer does |
|---|---|---|
| Summer | Factories, kitchens, construction | The heat plan, unchanged |
| Monsoon | The same indoor workplaces | The same heat score. Damp air slows sweating: in our formula, 33 °C at 80% humidity scores 31.0 and dry 43 °C at 20% scores 30.8, in shade |
| Rain and storms | Construction, roofing, field repair, delivery | Thunder, wet-surface and very wet day warnings |
| Winter, outdoors or at night | Construction, security, sanitation, delivery | Cold warnings with wind and wet clothes counted, and fog for drivers |
| Winter, indoors | Unheated sheds and warehouses; also hot kitchens and foundries, which can stay hot all year | Cold warnings from the room's own reading; the heat plan where stoves and furnaces run |

## Limits and sources

| Limit | Source |
|---|---|
| Heat bands 31, 32, 33 WBGT | [Singapore Ministry of Manpower](https://www.mom.gov.sg/heat-stress-measures-for-outdoor-work), already used by the site |
| Cold from 10 °C | [IMD](https://internal.imd.gov.in/section/nhac/dynamic/faq.pdf) considers a cold wave in the plains from here; hypothermia is a threat below 50 °F ([University of Minnesota](https://hsrm.umn.edu/sites/hsrm.umn.edu/files/2021-10/cold_stress_program_2021.pdf)) |
| Severe cold from 4 °C | IMD cold wave in the plains |
| Gloves at 16, 4 and -7 °C by work rate | ACGIH limits, as summarised by [the Government of Canada](https://www.canada.ca/en/employment-social-development/services/health-safety/reports/thermal-stress-work-place.html) |
| Indoors 16 °C, or 13 °C for hard work | [UK HSE](https://hse.gov.uk/temperature/employer/the-law.htm). A British guide, not an Indian rule |
| Wind chill | [Formula](https://studio.m-anage.com/ams/pdfpapers/27725.pdf), used at 10 °C and below |
| Shelter at thunder, wait 30 minutes | [US OSHA and NOAA](https://www.osha.gov/Publications/OSHA3863.pdf) |
| Very wet day, 64.5 mm | [IMD](https://mausamaudit.imd.gov.in/imd_latest/contents/pdf/forecasting_sop.pdf) |

Our own choices, with no standard behind them: rain counts from 0.5 mm an hour, wet and below 10 °C counts as severe cold, and the point where heat is called "sticky".

## Why it matters

In 2023 India recorded about 2,558 deaths from lightning, 806 from heat or sunstroke and 733 from cold ([NCRB, via Down To Earth](https://www.downtoearth.org.in/natural-disasters/lightning-strikes-took-over-2500-lives-in-2023-ncrb-data)). These are all deaths, not only workers. Humid heat above 31 °C WBGT has spread during the Indian monsoon since 1951 ([study](https://doaj.org/article/1a52e657fdc34910acfc6e7a3462435d)).

## What it cannot do

- A forecast thunderstorm is not lightning detection. People must still act on the first thunder they hear.
- It does not forecast floods. That needs drainage and river data that Simmmer does not have.
- Indoor cold needs a reading from the room. An outdoor forecast cannot stand in for it.

## Using it

```js
// load heat.js, then season.js; ask Open-Meteo for hourly=${Season.HOURLY}
const hours = Season.fromApi(reply).filter(/* the shift */);
hours.forEach(x => { x.w = Heat.siteWbgt(x.ta, x.td, x.h, site, 0.3); });
const r = Season.check(hours, { indoor: false, work: 'moderate' });
r.alerts.map(a => Season.say(a));   // title, text, tag
r.missing;                          // not empty: say "unknown", never "all clear"
```

For an indoor place, set `x.ta` to the room's air temperature before `check`. Drop the last hour of the reply: its rain is unknown.
