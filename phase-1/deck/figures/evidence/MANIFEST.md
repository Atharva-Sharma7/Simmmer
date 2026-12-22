# Evidence charts: manifest

Every number in these charts is copied from `gsc-heat/evidence/FACT_SHEET.md`, which was fact-checked on 24 Nov 2026. A second pass on the same day re-checked every chart, caption and stat tile against the sheet. The fact sheet's rule still applies: re-open each link before submission (see "Open by hand before submission" at the end).

Format: PNG, 2400 x 1500 px (8 x 5 in at 300 dpi), RGB, white background, Segoe UI. Each chart carries its own source line and short caveat at the bottom left.

Stat-tile numbers are in `STAT_FACTS.json` in this folder (18 facts).

---

## 1. ev_winter_hot_workplaces.png

- **Caption:** At 18 Indian workplaces measured in 2012-2013, 82% of the workers measured in the hotter season (195 of 238) were above the recommended WBGT limit, and 42% of a different group measured in the cooler season (87 of 204).
- **Source:** Venugopal, Chinnadurai, Lucas, Kjellstrom, "Occupational Heat Stress Profiles in Selected Workplaces in India", IJERPH 13(1):89
- **Year:** 2015 (published 29 December 2015)
- **URL:** https://pmc.ncbi.nlm.nih.gov/articles/PMC4730480 (full-text XML: https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4730480/fullTextXML)
- **Fact id:** `work-13` [confirmed]; `sys-18` [corrected]
- **Caution:** Selected workplaces, not a national prevalence. The 82% and 42% are different groups of workers in each season. The limit is the US ACGIH threshold limit value. Say "cooler season", not "winter": the fact sheet does not say winter. ("winter" survives only in the file name, which the deck build refers to; nothing on the chart says it.)

## 2. ev_district_risk.png

- **Caption:** CEEW's composite heat-risk index rates 417 of the 734 Indian districts it covers (57%, home to 76% of the population) at high or very high risk, 201 at moderate risk and 116 at low risk.
- **Source:** CEEW press release, "57% of Indian districts, home to three-fourths of the population, now face high to very high heat risk" (Council on Energy, Environment and Water)
- **Year:** 2025 (released 20 May 2025)
- **URL:** https://www.ceew.in/sites/default/files/ceew-how-extreme-heat-is-impacting-india-press-release.pdf
- **Fact id:** `exist-05` [corrected]
- **Caution:** A composite risk index (35 indicators; hazard trends 1982-2022), not a forecast and not a workplace measurement. 734 is the number of districts the index covers, so write "734 Indian districts", not "India's 734 districts".

## 3. ev_onsite_logger_effect.png

- **Caption:** In a US study, adding one cheap on-site logger to weather-station data lowered WBGT error (RMSE against a Kestrel 5400 meter) from 1.32 to 0.73 downtown and from 1.01 to 0.61 at a suburban site, but raised it from 0.97 to 1.40 at the rural site.
- **Source:** Carter et al., "Methods for Estimating Wet Bulb Globe Temperature From Remote and Low-Cost Data: A Comparative Study in Central Alabama", GeoHealth 4, e2019GH000231
- **Year:** 2020
- **URL:** https://www.ebi.ac.uk/europepmc/webservices/rest/PMC7240860/fullTextXML
- **Fact id:** `exist-12` [confirmed]
- **Caution:** The closest published analogue to a "site offset". Three sites only (central Alabama, USA); the rural sample was about one month; units are not labelled in the paper's table. The same paper notes that estimates which do not use on-site measurements under-predict WBGT.

## 4. ev_globe_choice.png

- **Caption:** On one sunny, low-wind day in Germany, the best of 17 small globes (50 mm stainless steel, matte black) read mean radiant temperature with a mean absolute error of 0.954 K (RMSE 1.956 K) against a 150 mm black copper globe after fitting a convection coefficient, while 40 mm table-tennis-ball globes had mean absolute errors of 1.84 to 3.24 K and all read low.
- **Source:** Sulzer, Christen, Matzarakis, "A Low-Cost Sensor Network for Real-Time Thermal Stress Monitoring and Communication in Occupational Contexts", Sensors 22(5):1828
- **Year:** 2022 (test on a rooftop in Freiburg, Germany, 18 Nov 2020)
- **URL:** https://www.ebi.ac.uk/europepmc/webservices/rest/PMC8914846/fullTextXML
- **Fact id:** `exist-10` [corrected]
- **Caution:** The errors are for mean radiant temperature, not WBGT. One November day in Germany; the 0.954 K is after fitting a convection coefficient, and the coefficient was fitted and tested on halves of the same day's data. Not Indian summer conditions. Quote the RMSE (1.956 K) with the 0.954 K; the fact line gives both, and the chart prints both.

## 5. ev_meter_price_error.png

- **Caption:** In 2012 field tests of six commercial WBGT meters against an ISO-specification reference, error (RMSE) ranged from 0.44°C for the US$2,926.60 QUESTemp 34 to 1.34°C for the US$189.95 General WBGT8778, and the three cheapest meters under-read WBGT.
- **Source:** Cooper et al., "An Evaluation of Portable Wet Bulb Globe Temperature Monitor Accuracy", Journal of Athletic Training 52(12):1161-1167
- **Year:** 2017 (field tests September 2012, University of Georgia, USA)
- **URL:** https://pmc.ncbi.nlm.nih.gov/articles/PMC5759700
- **Fact id:** `exist-08` [confirmed]
- **Caution:** Data and prices are from about 2012, in US dollars. The three cheapest meters (WBGT-103, Extech HT30, General WBGT8778) under-read WBGT, which is the unsafe direction. The price axis is logarithmic.

## 6. ev_iied_losses.png

- **Caption:** Outdoor informal workers surveyed in Agra, Ajmer and Delhi lose an estimated 24.29 workdays and US$151.20 in wages per worker per year to heat, against 14.78 workdays and US$89.23 for indoor workers.
- **Source:** IIED, "Too hot to work, too poor to rest: health and economic impacts of heat stress on informal workers in urban India" (International Institute for Environment and Development)
- **Year:** 2026 (report July 2026)
- **URL:** https://www.iied.org/sites/default/files/pdfs/2026-07/22750iied.pdf
- **Fact id:** `eq-04` [confirmed]
- **Caution:** Modelled from survey answers (538 households: 358 outdoor, 180 indoor). The 8.69 days of reduced output inside the outdoor total rest on two stated assumptions: 100 days of excessive heat a year, and 25% of inefficient hours counted as lost output. Illness is the largest part of the outdoor total (13.48 of the 24.29 days), so worksite heat is only part of the loss. The report's national figure (US$78.02 billion) is a further scaled-up model and is not charted.

---

## Where the brief and the fact sheet differ

The fact sheet's version was used in every case below.

1. **Venugopal year.** The brief says 2016. The fact sheet and sources.csv say 2015 (IJERPH 13(1):89, published 29 December 2015).
2. **Venugopal wording.** The fact line says "hotter season" and "cooler season", so the chart does too. The sources.csv summary for `sys-18` says "period". Neither says "winter".
3. **CEEW shares.** The sheet gives a share only for the high or very high group (57%). No percentages were worked out or printed for the moderate (201) and low (116) groups; bar length shows their share of 734.
4. **IIED wages.** The sheet gives US$151.20 and US$89.23, not the rounded US$151 and US$89. The groups are comparable (outdoor and indoor informal workers from the same survey), so chart 6 was made.
5. **Cooper caution.** The sheet says the *three* cheapest meters under-read. The chart draws those three as orange down-triangles (the other three are blue circles), says in the legend that they under-read, and labels every meter with its name and price, so the grouping does not rest on colour alone.
6. **Sulzer.** The "one day" is 18 Nov 2020. The 0.954 K comes after a fitted convection coefficient, so the chart says so.
7. **Carter.** The reference meter is a Kestrel 5400. Site names (Birmingham, Wilcox County) come from sources.csv.

Nothing in the brief was missing from the fact sheet, so no chart was skipped.

---

## Open by hand before submission

These numbers are in the fact sheet, but `gsc-heat/evidence/NEEDS_MANUAL_CHECK.md` asks a person to open the source first. Section numbers refer to that file.

1. **Chart 1, Venugopal.** The paper was read through a tool's summary of its XML; confirm the city list (section 5). Separately, 87 of 204 works out to 42.6%, which would round to 43%; the sheet prints 42%, so check which figure the paper itself gives.
2. **Chart 2, CEEW.** Only the press release PDF was opened; the CEEW publication page returned 403 (section 4).
3. **Chart 3, Carter.** The units in the paper's Table 2 are not labelled; confirm they are °C before adding a unit to the axis (section 5).
4. **Chart 4, Sulzer.** Confirm in Appendix B and Table 3 that every error is for mean radiant temperature (section 5).
5. **Chart 6, IIED.** The survey's fieldwork dates were not found (section 8); cite the July 2026 report date only.
6. **Stat tiles.** Open the Lancet Countdown 2025 India data sheet and confirm 419 hours (news reports say "nearly 420") and US$194 billion; the ILO 2024 tiles rest on press pages, not the report PDFs; the factory tile rests on the working paper, not the JPE article; check the SHRAM dashboard itself; read the OSH (Central) Rules 2026 annexures by eye; re-read the Singapore page after its 1 December 2026 change date; re-check the Ubuy price, which changes (sections 4 and 7).
