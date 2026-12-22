# Heat-stress logger: parts cost

**Prices seen 24 Nov 2026** (09:50 to 10:11 IST) on the public product pages of Indian sellers. These prices are a snapshot from one day, not a quote, and shipping is extra. Full seller names, exact product titles, both prices per part, URLs and the time each price was seen are in `bom.csv`.

How the price was chosen: for each part we read two sellers' listings where we could, compared them with GST included (we added 18% where a page showed the price without GST), and took the lower in-stock price.

## One logger

| # | Part | What it does | Chosen price (₹) | Seller |
|---|---|---|---:|---|
| 1 | ESP32 development board | Reads the sensors, logs, uploads over Wi-Fi | 375 | Quartz Components |
| 2 | SHT31-D sensor module (I2C) | Measures air temperature and humidity | 399 | Probots |
| 3 | DS18B20 waterproof probe, 1 m | Measures temperature at the globe centre | 59 | Robu.in |
| 4a | 50 mm hollow stainless steel ball | The globe | 455 | Amazon.in (pack of 6, price ÷ 6) |
| 4b | Matte black heat-resistant spray, 400 ml | Paints the globe black (1 can per 15 globes) | 23 | Amazon.in |
| 5a | microSD card module | Holds the memory card | 39 | Robu.in |
| 5b | 16 GB microSD card | Stores readings when there is no Wi-Fi | 509 | Amazon.in |
| 6a | 18650 Li-ion cell, 2600 mAh | Powers the logger | 172 | Quartz Components |
| 6b | 18650 holder | Holds the cell | 24 | Quartz Components |
| 6c | TP4056 charger, USB-C | Charges the cell | 18 | Quartz Components |
| 7 | DS3231 real-time clock | Keeps time for each reading | 164 | ElectronicsComp (₹139 + 18% GST) |
| 8 | IP65 ABS box, 100 × 100 × 70 mm | Keeps the electronics dry | 110 | Amazon.in |
| 9 | Radiation shield, DIY: 6 white saucers, 3 M6 rods, 36 nuts | Shades the air sensor and lets air through | 327 | Amazon.in (3 listings) |
| 10 | Extras: jumper wires, perfboard, 2 PG7 cable glands | Wiring and sealed cable entries | 86 | Quartz Components + Robu.in |
| | **Total per logger (DIY shield)** | | **2,761** | |

Swap for row 9: a ready-made **AcuRite 06054M** solar radiation shield costs **₹2,580** (Amazon.in, sold by Global Delivered India, in stock). With it the total is **₹5,013 per logger**.

Row prices are rounded to the nearest rupee. Totals come from the unrounded prices, so the rows may not add up exactly.

## Totals

| | Build A: DIY shield | Build B: AcuRite shield |
|---|---:|---:|
| Parts, one logger | ₹2,761 | ₹5,013 |
| Parts, 15 loggers | ₹41,408 | ₹75,197 |
| Shipping and contingency, +15% (our assumption, not a quote) | ₹6,211 | ₹11,280 |
| **15 loggers including the 15%** | **₹47,619** | **₹86,476** |
| One logger including the 15% | ₹3,175 | ₹5,765 |

**Comparison (from the team's fact sheet):** one Indian listing of a Kestrel 5400 WBGT meter at **₹59,849** (one listing, seen on one day). Source: https://www.ubuy.co.in/product/M72EL5AX4-kestrel-5400-heat-stress-tracker

On these prices, all 15 Build A loggers including the 15% (₹47,619) cost less than that one Kestrel listing. This compares price only. The logger is still a concept, and we have not yet checked its readings against a reference meter.

## Optional reference meter (one for the whole fleet, not per logger)

| Instrument | Price (₹) | Where | Note |
|---|---:|---|---|
| MERISHOPP "Wbgt Heat Index Device With Air Temperature Humidity And Globe Temperature ... Black Globe" | 2,354 | Amazon.in, sold by LR_DECOR | Cheapest WBGT listing we saw. The listing text we read gives no accuracy figure. Delivery date shown: 11 Dec 2026. |
| BTMETER BT-881W heat stress (WBGT) meter | 5,939 | Amazon.in, sold by Peach Imports | Branded handheld WBGT meter with anemometer. Only 2 left. Other Amazon.in search prices: an unbranded wearable WBGT meter ₹5,389, SKYKING HP-881W ₹5,990. |

## What we could not price, and what we used instead

- **Stand or clamp: not priced.** It was not on the list of parts to price. It should get its own line before the deck goes out.
- **50 mm metal globe:** none of the electronics sellers lists one. We used a 6-pack of 5 cm stainless steel gazing balls from Amazon.in (₹2,729, so ₹455 per ball). An IndiaMART supplier in Ahmedabad lists a 50 mm stainless hollow ball at ₹22 each, but you can only buy it through an enquiry and the page shows no stock or minimum order, so it is not in the total. If that supplier will sell 15 to 20 balls, Build A falls by about ₹430 per logger. Either ball needs a hole drilled for the probe.
- **SHT40 / SHT45:** every breakout we found was out of stock (Robu, ElectronicsComp), so we priced the SHT31-D (₹399 at Probots; ThinkRobotics ₹849.99).
- **Enclosure size:** we found no in-stock single box at exactly 100 × 68 × 50 mm for under ₹200. We priced a 100 × 100 × 70 mm IP65 box (₹110). Robu.in's "100x68x50mm" box with a clear lid is ₹219, but its page gives the outside size as 130 × 68 × 50 mm.
- **DIY shield (estimate):** the listed prices are real. The quantities (6 saucers, 3 rods, 36 nuts) are our estimate for one shield, not a tested design.
- **Shared items (estimate):** we assumed one paint can covers 15 globes and each logger uses half of a 40-wire jumper pack.
- **GST basis:** the Quartz Components and ThinkRobotics pages do not say whether GST is included, so we used the price shown. If Quartz prices turn out to exclude GST, Build A goes up by about ₹113 per logger. ElectronicsComp and Sharvi show prices without GST, so we added 18%.
- **DS3231:** the ElectronicsComp title does not say a backup coin cell is included. If it is not, either add a CR2032 (not priced) or switch to Quartz's module with battery (₹208, which adds ₹44).
- **microSD card:** the ₹509 card is a lesser-known brand (STORIX). A SanDisk 16 GB card was ₹1,519 (Robu.in) and a HIKVISION 16 GB card was ₹669 (Amazon.in).
- **Single source:** the ready-made shields, the DIY shield parts and the WBGT meters were found only on Amazon.in, so those lines compare two Amazon.in listings.
- **Shipping:** not included. Free-shipping thresholds we saw: Quartz Components on orders over ₹500, ThinkRobotics on orders over ₹999. Solder, heat-shrink, glue and the pull-up resistor are not itemised; we assume the 15% allowance covers them.
