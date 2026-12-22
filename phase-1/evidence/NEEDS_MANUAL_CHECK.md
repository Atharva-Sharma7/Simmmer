# Needs a manual check before it goes near a slide

This file lists everything from the 24 Nov 2026 research and fact-check that is not safe to use as it stands. Nothing in sections 1 to 3 appears as a fact in `FACT_SHEET.md`. Sections 4 to 7 are about facts that are in the fact sheet but need a person to open the page first.

Result of the check: 108 researcher claims re-opened. 81 confirmed, 25 corrected, 2 unreachable, 0 refuted. The fact-checkers added 30 further facts that only they opened.

How to clear an item: open the source in a normal browser (most failures were automated-access blocks, HTTP 403), find the sentence, copy the figure and its period, and note the page date. If the page does not say it, drop the claim.

---

## 1. Claims marked unreachable (2). Do not use until opened by hand.

### exist-04: IMD heatwave portal at "district and sub-city scales"

- What was claimed: a Ministry of Earth Sciences parliamentary reply (reported as Lok Sabha unstarred question 461, answered 3 December 2025) says IMD's GIS heatwave portal shows current conditions and 5-day forecasts at district and sub-city scales.
- Why unverified: the MoES PDF, the PIB page (PRID 2198355) and the MoES copy of the Lok Sabha answer all returned HTTP 403; a Parliament digital library copy reset the connection. The wording was seen only in search-result extracts.
- Why it matters: it decides whether "India's heat warnings stop at the district" can be said at all. If the portal really works at sub-city scale, that line is too strong.
- Check by hand: open https://www.moes.gov.in/sites/default/files/PIB2198355.pdf and copy the exact sentence. Then look at the IMD heatwave portal itself and note the smallest unit it shows. Until then use only the checked wording in fact sheet C1 (`sys-02`).

### impact-14: 74.7 million construction workers in India (2022-23)

- What was claimed: a parliamentary answer citing RBI KLEMS data puts construction employment at 7.47 crore in 2022-23, up from 5.47 crore in 2017-18, and construction at about 12% of workers (PLFS 2023-24).
- Why unverified: the PDF reset the connection twice, an alternative Lok Sabha answer also failed, and the Labour Ministry copy returned 404.
- Extra doubt: the ministry and question number may be wrong. Search results (not opened) point to Lok Sabha Unstarred Question 999 of 10 February 2025 (Ministry of Skill Development) and Rajya Sabha Question 2005 of 12 December 2024 (Labour Ministry).
- Check by hand: open https://eparlib.sansad.in/bitstream/123456789/2978095/1/AU1028_bgJ8hm.pdf or the two answers named above. Confirm the number, the year, the question number and the ministry. Do not mix the 12% PLFS share with the Economic Survey's 13.0% of a 56.5 crore workforce; they use different bases and neither was verified.

---

## 2. Claims refuted

None of the 108 claims was refuted outright. The details below were inside otherwise usable claims and were found wrong or unsupported. They have been removed from the fact sheet. Do not bring them back.

| Detail | Where it came from | What the check found |
|---|---|---|
| "4% productivity loss per degree above 27°C" in manual work | `work-10` (search snippet) | Not found in the working-paper text. Leave out. |
| Three official death totals cover 2015-2020 | `heat-13` (The Quint) | The PTI investigation says 2015-2022. Use 2015-2022. |
| The 141 humid-heat days are the average of 59 cities | `heat-15` | Stated as a country-level average. The 59 cities are the study's coverage. |
| Heatstroke surveillance figures are for "March-July 2024" | `heat-10` | The page says "in 2024". The April-July window applies to the facility assessment. |
| "Nearly 30,000" deaths per five-day heatwave | `heat-14` | The paper says "approximately 30,000". |
| 231 million workers exposed to heatwaves is an Asia-Pacific figure | `work-06` | It is global, and a different measure from the 74.7%. |
| World Bank 380 million estimate has a base year of about 2017 | `work-08` | No base year was seen on any page. Drop the year. |
| Plant-level 2% result uses 1998-2009 district data | `work-10` | Plant panel is 1998-2012. 1998-2009 belongs to the separate 3% district estimate. |
| Brickfield study ran for a single 8 months | `work-11` | Three October-May seasons starting October 2008. |
| Indoor workplaces were "as hot as or hotter than" outdoor ones | `work-14` | True against construction only. Outdoor building maintenance (to 36.4°C) and agriculture (to 34.8°C) were as hot. |
| The 18-workplace WBGT study was in "southern India" | `sys-18` | Four cities including Mumbai. |
| "Indian law has no workplace heat protection" / "the law is silent" | `sys-11`, `sys-12` | The OSH (Central) Rules 2026 add qualitative heat duties. Only "no numeric limit" is defensible. |
| NDMA's 11 AM-4 PM suspension is a blanket daily rule | `sys-13` | For gig platforms it applies during IMD orange and red alerts. |
| IMD gives "the same generic advice to everyone" | `sys-03` | The actions column does change by tier. Say the advice is general, with no workload- or site-specific instruction. |
| The "over 250 cities / fewer than a handful" line is on the IECC impact-areas page | `exist-03` | It is on the CHAITRA project page. |
| CEEW quote "57% (417) of India's 734 districts" | `exist-05` | Not verbatim in the press release. The figures are right; take the wording from the PDF. |
| WBGT meter prices are 2017 prices | `exist-08` | Tests were run in September 2012; prices are from about then. |
| Small-globe errors are WBGT errors; test was in 2021 and partly indoor | `exist-10` | Errors are for mean radiant temperature; outdoor rooftop, 18 November 2020. |
| Untuned globe RMSE of "4.6-7.9 K" | `exist-10` | Only about 6.67-7.90 K (table-tennis globes) was seen. |
| Japan's 2025 rule applies to all work at WBGT 28°C | `exist-14` | Only work expected to last 1 hour or more continuously, or more than 4 hours a day. |
| Hong Kong ties rest-break minutes to warning level in the press release | `exist-15` | The release gives no minutes. That is in guidance notes that were not readable. |
| Qatar's inspectors are trained on or carry WBGT devices | `exist-17` | Not on the ILO page. |
| Sunny Lives is "reaching about 125,000 people" | `exist-07` | The page says risk information was generated for that many. |
| Ahmedabad's rate ratio at 47°C was "higher" after the plan | `impact-01` (researcher's against-us note) | It fell from 2.34 to 1.25. |
| Only seed cutters' productivity rose at the Nicaraguan mill | `impact-08` | Burned-cane cutters rose about 9% as well. |
| SEWA insurance: premium about INR 250 a year, one payout of about US$14, "over 46,000" paid | `impact-18` | Not found. CGAP gives around 92% of 50,000, a 2023 pilot premium of USD 12.14 per member, and INR 400 one-time cash assistance. |
| The wage-deduction case was a construction worker | `eq-07` | A metal-fabrication labourer in Ajmer (indoor workshop). |
| The "welfare support and compensation" quote is from a worker representative | `eq-14` | From a researcher (Aravind Unni). Greenpeace India was also a partner. |
| Piece-rate effort reverses at WBGT 26.6°C | `eq-16` | Higher effort up to 26.6°C; lower above 29.6°C. |
| Storing data under ID numbers is a privacy advocate's recommendation | `eq-17` | It is one employer's own practice. |
| "Only half of countries" have early warning systems | `eq-18` | Undated and superseded. The November 2025 report says 119 countries, 60%. |
| CPR: "none of the plans with accountability structures provide for independent evaluation" | `eq-13` (researcher's caution) | Not found in the report text. |
| The 4 August 2026 date is in the Down To Earth article | `impact-11` | The date comes from the Mongabay India report. |

---

## 3. Figures seen only in search snippets or unopened pages. Not in the fact sheet. Do not use.

Deaths and exposure
- Lancet Countdown 2025: a 63% (63.2%) rise in total heat deaths.
- HeatWatch tallies: 733 deaths in 2024; 359 media-reported deaths (86 confirmed, 273 suspected) for March-July 2026; at least 84 suspected deaths for February-July 2025 (this one read in The Quint only).
- 185 confirmed heatstroke deaths for 2024 in a Rajya Sabha reply to 28 July.
- IMD 2024 alternatives: 446 region-days or 54 calendar heatwave days.
- WMO 1970-2019 disaster records attributing more deaths to droughts and storms than to extreme temperature.
- Climate Central "Sleepless Nights": about 65 extra nights above 25°C a year in Mumbai. CSE: humidity rise of 5-10% in five metros.
- WHO (22 August 2025): productivity drops 2-3% per degree above 20°C. Seen on the page, but the page does not say whether that is WBGT, so it was not added.

Workers and economy
- Lancet Countdown 2026: India labour loss 75% above the 1990s; earnings loss equal to 4.2% of GDP in 2025.
- An outlet giving US$373 million instead of US$194 billion for India's 2024 income loss.
- Arsht-Rock "The Scorching Divide": about one-fifth of women's paid hours lost to heat; about 90 extra minutes a day.
- IFAT 2024 and TGPWU/HeatWatch 2024 gig-worker surveys (for example 51.81% reporting heat exhaustion).
- Washington State crop workers: adjusted odds ratio 3.93 for piece-rate workers (appears to be an earlier thesis version; the checked figure is 6.20 with a very wide interval).
- "Heat-exposed work contributes nearly half of GDP" and any "GDP at risk by 2030" figure from the World Bank or McKinsey.
- "India may be first to break human survivability limits" (not in the World Bank press release).
- BOCW cess: about Rs 1.15 lakh crore collected and over Rs 66,000 crore spent as on 30 June 2024; a balance near Rs 66,000 crore at 31 March 2024.
- 16th Finance Commission disaster fund size of Rs 2.04 lakh crore.
- PM SVANidhi: over 75.5 lakh beneficiaries by May 2026. The "10 million street vendors" figure.
- A rural SMS advisory pilot in Marathi (Maharashtra).

System and law
- IMD experimental heat index (launched July 2023) colour bands: green below 35°C, yellow 36-45, orange 46-55, red above 55. PIB and MoES pages returned 403 on three URLs.
- NDMA national heat-wave guidelines (2016, 2017, 2019) and the 2025 advisory text itself. Files were too large or returned 404.
- Ministry of Labour heat-wave advisories to states (403). A 28 April 2026 advisory reported by the public broadcaster was seen but not added.
- ISO 7243:2017 (403). No ISO reference values were read.
- West Bengal Rule 19A (30°C wet-bulb at 1.5 m). The same limit in Maharashtra, Tamil Nadu and Gujarat is reported by Mongabay but those rules were not opened.
- Afternoon work bans in Kerala (12-3 pm), Gujarat (1-4 pm, April 2025) and Gurugram (12-3 pm).
- ACGIH work/rest table (75/25, 50/50, 25/75); NIOSH Tables 6-2 and 6-3.

Precedents and devices
- Japan: Special Heat Stroke Alert threshold of WBGT 35; about 840 or 841 WBGT points; a fine of up to JPY 500,000.
- Hong Kong: Heat Index thresholds 30 / 32 / 34 for Amber / Red / Black; the record 36.9°C day behind the 2026 change.
- Google Heat Resilience data expanded to 50+ global cities.
- Indian-brand WBGT meter (Metravi) at about Rs 22,419 or Rs 19,990. Other Ubuy Kestrel listings at INR 69,044 to 76,093.
- An advocacy document citing 2,380 deaths avoided in Ahmedabad.

Equity
- IPCC AR6 Working Group II wording on maladaptation (ipcc.ch and mirrors returned 403 or were too large).
- Any India-specific GSMA figure on women's phone ownership or mobile internet use (a news summary gave 25% for India; not verified).

---

## 4. In the fact sheet, but confirmed only on a secondary page. Open the primary before a slide.

| Fact | Claim ids | What was opened | What to open by hand |
|---|---|---|---|
| Lancet Countdown 2026: 710,000 deaths (2023), 71.5%; 540,800 a year (2016-2023), 68% | `heat-04`, `heat-19` | News-Medical, PTI/Outlook India, Gavi | The 2026 Lancet Countdown article or the UCL release (403 to the tool) |
| Lancet Countdown 2026 India: 193 billion hours a year; over 2,600 hours | `heat-08`, `work-21`, `impact-add-03` | PTI/Outlook India summary bullets | The 2026 India data sheet (not found) |
| Lancet Countdown 2025 India: 247 billion hours, 419 hours, US$194 billion, 66% / 20% | `heat-07`, `work-09`, `impact-06` | One checker opened the data sheet PDF; two others got 404 or a redirect the same day | https://lancetcountdown.org/wp-content/uploads/2025/10/India_Lancet-Countdown_2025_Data-Sheet-2.pdf. Confirm "419" (news says "nearly 420") and the dollar figure |
| Lancet Countdown 2025 global: 546,000 a year | `heat-03` | Lancet press release (EurekAlert), WHO release | The journal article (PDF too large for the tool) |
| All Indian official heatstroke counts (2024, 2025, 2026; NCDC / NCRB / IMD totals) | `heat-10` to `heat-13` | PTI, ThePrint, Deccan Chronicle, DT Next | NCDC/NPCCHH report, the RTI reply, the Lok Sabha reply. PIB, Rajya Sabha, data.gov.in all blocked the tool |
| IMD: 536 heatwave days; 2024 warmest year | `heat-09`, `heat-23` | Scroll.in, ThePrint (PTI) | IMD's own statement / climate summary PDF |
| Climate Central humid-heat analysis | `heat-15` | Newslaundry; PTI for the 1970s baseline | Climate Central's own report page |
| Night warming 0.26 / 0.53°C per decade; 30 of 100 Smart Cities | `heat-16` | Mongabay-India | The Nature Cities paper and the Smart Cities study (period for the trends is missing) |
| Wet-bulb projection for 2100 | `heat-17` | MIT News | Im, Pal and Eltahir 2017, Science Advances |
| World Bank 2030 figures; 75% / 380 million | `heat-18`, `work-08` | World Bank press release; Down To Earth | "Climate Investment Opportunities in India's Cooling Sector" (403) |
| de Bont et al. ten-city mortality | `heat-22` | Abstract on a university portal | The Environment International article |
| ILO 2024 figures | `heat-21`, `work-05`, `work-06`, `work-07`, `work-22`, `impact-02` to `impact-04`, `impact-add-05` | ILO press pages | The two ILO 2024 report PDFs (too large for the tool). Resolve 22.87 vs 22.85 million injuries |
| Somanathan et al. factory results | `work-10`, `work-20` | Working-paper version (Ruhr Economic Papers #912) and the EPIC abstract page | The Journal of Political Economy article; numbers may differ slightly |
| Tamil Nadu kitchen findings | `work-16` | Undated blog, no sample size | A published paper, if one exists. Otherwise label "early reported findings" |
| Gig-worker survey | `work-17` | Two articles in The Wire | The Janpahal / GigWA report (sampling method unknown) |
| Nine-city heat governance study | `sys-09` | Carbon Brief guest post and the report landing page | The full report PDF, for the 16-of-25 figure |
| Factories Act s.13 | `sys-10` | AdvocateKhoj reproduction | India Code official text |
| OSH Code definitions and s.23 | `sys-11`, `sys-23`, `eq-12` | The Bill as introduced (Bill No. 122 of 2020), a PRS summary, IIED's reading | The gazetted Act |
| OSH (Central) Rules 2026: no numeric limit | `sys-11`, `sys-19`, `sys-20` | Text search of the PRS-hosted Gazette PDF | Read rules 23, 25 and 31 and every annexure by eye; image-only annexures were not searched |
| NDMA gig-worker advisory; labour ministry advisories | `sys-13`, `eq-23` | Mongabay-India; IIED's description | The NDMA advisory and the ministry advisories themselves |
| Odisha 11 am-3 pm rule | `sys-14` | OrissaPOST | The department's guidelines (penalty, enforcement) |
| SHRAM, CHAITRA | `exist-01` to `exist-03` | IECC's own pages (two pages disagree: "over 700" vs "more than 750" districts) | The dashboard itself; note languages offered and the smallest unit |
| Ahmedabad evaluation; Nicaragua studies | `impact-01`, `exist-20`, `impact-07`, `impact-08` | Abstracts via Europe PMC | Full text, for methods and limits |
| BOCW registrations; cess balance | `impact-09`, `impact-10` | ThePrint; GKToday and Drishti IAS | The PIB release and the RTI reply. The cess figures do not add up (see section 6) |
| Heatwaves as a notified disaster | `impact-11` | Down To Earth, Mongabay India | Lok Sabha Unstarred Question 2541 and the Home Ministry's 2026-31 guidelines, for eligible project types |
| Gig workers; street vendors | `impact-12`, `impact-13` | ThePrint; The Tribune and News On AIR | NITI Aayog report PDF; the Cabinet release (403) |
| SEWA heat insurance | `impact-18`, `impact-add-04`, `eq-08` | CGAP case study; IIED citing WEF and Thakur | SEWA's or the insurer's own reports |
| Early-warning coverage, 60% | `eq-19` | WMO landing page | The 2025 status report PDF |
| GSMA gender gap | `eq-21` | GSMA press release | The full Mobile Gender Gap Report 2026, for an India figure |
| CEEW heat risk index | `exist-05`, `exist-22` | CEEW press release PDF | The CEEW publication page (403) |

---

## 5. Check by eye: tables, formulas and quotes

- ILO 2019, Table 6.2 (report page 58), India row (`work-03`, `impact-add-01`): values came from a text extraction. The second column header reads "Industry" for 1995 and "Manufacturing" for 2030, and the job-equivalent cells (15,519 and 34,056 thousand) are displaced onto the next row. Confirm against the printed table.
- Venugopal et al. 2015, Table 1 and results sections 3.3-3.4 (`work-13`, `work-14`, `work-15`): read through a tool's summary of the Europe PMC XML, not as rendered tables. Confirm each WBGT range, the measurement-point counts, the city list and the 96% / 57% / 77% / 25% figures. Confirm whether the "hotel" points were kitchens.
- Sett and Sahu 2014 (`work-11`, `work-12`): same route. The abstract says about 2%; another passage says 1.81%. Confirm which to cite.
- NIOSH 2016-106, section 8 (`sys-17`): confirm the minus signs in both equations and that 27.8°C and 25°C are figure read-offs. The printed equations give about 27.5°C and 24.0°C at 348.9 W (checker's arithmetic).
- IMD FAQ colour-code table (`sys-03`): columns were interleaved in extraction. Read the tier-by-tier action text off the PDF.
- Carter et al. 2020, Table 2 (`exist-12`): units are not labelled. Confirm they are °C.
- Sulzer et al. 2022, Appendix B and Table 3 (`exist-10`, `exist-11`): confirm that every error is for mean radiant temperature.
- Singapore MOM page (`exist-18`): confirm whether the 15-minute break at 33°C is a requirement or a recommendation.
- Journal of Agromedicine 2015 (`eq-22`): confirm author order and the odds ratio in the published version.
- Quotes: every page read through a summarising tool needs its quote copied again from the live page. This applies to Mongabay, The Wire, the AEA registry, PLOS ONE, AP / WUSF, WMO, PRS, GSMA, CDC Stacks, Europe PMC abstracts and the WMO "57 countries" sentence (`impact-17`, returned only in part). For the AP article only the fragment about data being used against the worker was confirmed; the words before it were not.
- Dates: the WHO fact sheet showed a 31 July 2026 date though search lists it as 28 May 2024. The IMD FAQ, the NIHR blog, the SHRAM and CHAITRA pages and the WMO initiative page carry no date. Note the access date when citing.

---

## 6. Sources that disagree with each other. Pick one and say which.

- Confirmed heatstroke deaths in 2024: 161 (NCDC report via ThePrint), 159 (PTI), 185 (Rajya Sabha reply, snippet only).
- Period for the NCDC / NCRB / IMD totals: 2015-2022 (PTI) against 2015-2020 (The Quint).
- ILO occupational injuries from heat: 22.87 million (April 2024 press page) against 22.85 million (July 2024 press page).
- Share of world workforce exposed: 70.9% and "over 70%" (April 2024) against 71% (July 2024).
- Worker deaths: 18,970 a year (all excessive heat) against 4,200 in 2020 (heatwaves only). Different measures.
- Global labour hours lost in 2024: 640 billion (WHO release) against 639 billion (Lancet release).
- India hours per person in 2024: 419 (data sheet) against "nearly 420" (news).
- Climate-attributable heatwave days in India, 2024: 6.6 (data sheet) against 6.5 (some press).
- Lancet Countdown editions: 546,000 (2012-2021, 2025 edition) against 540,800 (2016-2023, 2026 edition). Method revised; not comparable.
- India labour hours: 247 billion (2024 single year) against 193 billion (2016-2025 average). Not a decline.
- BOCW cess unspent: Rs 70,744.16 crore as reported against about Rs 49,837 crore implied by the reported collected and allocated totals.
- SHRAM coverage: "over 700" against "more than 750" districts on two IECC pages.
- OSH Code size threshold: "ten or more workers" (IIED) against 20 with power or 40 without for factories (Bill text, PRS).
- AEA trial trigger: "reach or exceed 40°C" against "exceed 40°C" on the same registry page.
- Brick-site measurement time: 4 a.m. in the text against 5-9 a.m. in the table footnote (Venugopal et al.).
- Brickfield productivity loss: about 2% against 1.81% per degree in the same paper.

---

## 7. Re-check close to submission (things that are moving)

- Singapore's heat-stress page carries a 1 December 2026 date on which several recommended practices become mandatory (`exist-18`).
- The Delhi randomised trial's intervention summer is over; results could be posted (`eq-15`).
- Whether state rules have been made under the OSH Code, and whether the 1948-Act state factories rules (30°C wet-bulb) are still in force (`sys-10`, `sys-21`).
- Whether a 2026 Lancet Countdown India data sheet has been published.
- Whether an end-of-season official heatstroke total for 2025 or 2026 has been released.
- Hong Kong's study of adding WBGT to its warning (`exist-16`).
- The Ubuy price listing (`exist-09`); prices on such listings change.

---

## 8. No source was found. Do not assert these.

- That no routine site-level heat measurement or site-specific warning exists for Indian workers. The research found none, which is absence of evidence only.
- Any Indian study measuring the gap between the public forecast and on-site WBGT.
- Any evaluation, in any country, of a site-level or micro-scale heat forecast for workers.
- Any completed evaluation showing that heat warnings change behaviour among informal or outdoor workers in India.
- Any Indian trial of the effect of work-rest, shade or rescheduling on heat illness or output.
- What happens to daily-wage or piece-rate earnings when workers follow a prescribed work/rest schedule in India.
- Measured WBGT studies for Indian commercial kitchens, foundries, garment units or laundries as separate sectors (only one blog for kitchens).
- Validation of a table-tennis-ball or other small globe for WBGT outdoors in Indian hot-humid or hot-dry conditions.
- Outcome data (reduced heat illness) for the Japan, Hong Kong, Qatar or Singapore rules.
- Inspection, prosecution or compliance statistics for workplace temperature rules or afternoon work bans in India.
- Heat or temperature provisions in the Building and Other Construction Workers Act 1996 and its rules.
- Whether BOCW cess or disaster mitigation funds may pay for site sensors or forecast services. Employer spending on heat safety in India.
- Counts of brick kiln workers, commercial-kitchen workers or small-workshop workers in India; workers in sites below the 10 / 20 / 40-worker thresholds; share of Indian workers on piece rates; any legal entitlement to paid heat breaks.
- An India-only ILO count of workers exposed, injured or killed by workplace heat. A death count for working-age workers in India.
- A long-run IMD heat-wave trend (days per decade). A numeric share of weather deaths caused by heat.
- India prices for low-cost WBGT meters or wearables beyond one reseller listing.
- Guidance from the ILO, WHO or an Indian authority on consent and data ownership for workplace heat monitoring. India's Digital Personal Data Protection Act was not researched.
- Which delivery channel (text, voice, pictorial, supervisor) works for heat messages; local-language delivery or uptake of any existing tool; migrants' home languages.
- Gulf states other than Qatar. A post-2020 peer-reviewed wet-bulb projection for India.
- IIED survey fieldwork dates.
