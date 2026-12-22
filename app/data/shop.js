/* The example business in the before and after story. Kiran Garments and its shop floor are MADE UP.
 * The weather is real: Open-Meteo's forecast for Ahmedabad, 9 May 2026, one day ahead (copied from demo.js, day 38).
 * site = what the made-up floor adds to that forecast, for each clock hour: air, damp (dew point), ball above air. */
(function (r, d) { if (typeof module === 'object' && module.exports) module.exports = d; else r.SIMMMER_SHOP = d; })(typeof self !== 'undefined' ? self : this, (() => {
  const bump = h => Math.exp(-(((h - 14) / 3.6) ** 2)), day = [...Array(24).keys()], r = v => Math.round(v * 100) / 100;
  return {
    name: 'Kiran Garments', manager: 'Kiran', city: 'Ahmedabad', people: 60, pay: 600, hotDays: 40, from: 7, to: 19, heavy: 'steam pressing', heavyWas: [12, 15], date: '2026-05-09',
    t: [31.6, 30.7, 29.9, 29, 28.4, 27.5, 27.1, 28.1, 30.5, 33.1, 35.9, 38.3, 40.6, 42.3, 43.3, 43.6, 43.3, 42.9, 41.6, 39.2, 37.2, 36.1, 34.8, 33.1],
    td: [12.4, 15.2, 16.7, 18.2, 19.6, 20, 20.9, 21.4, 20.7, 19.9, 19.3, 19.2, 16.7, 14.7, 12, 11.3, 11, 8.6, 7.6, 8.8, 10.5, 11, 11.2, 14.2],
    site: { ta: day.map(h => r(0.4 + 0.9 * bump(h))), td: day.map(h => (h >= 7 && h < 19 ? 3 : 1)), g: day.map(h => r(0.6 + 3.2 * bump(h))) }
  };
})());
