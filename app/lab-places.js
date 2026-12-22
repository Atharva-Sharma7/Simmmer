/* The workplaces of the simulator lab. Everything here is made up, except the ranges in `real`.
 * To add one: copy an entry, change it, and draw its room in rooms.js under the same id.
 *
 *   open    the shift, from hour to hour          usual   hours when the heaviest work is done today
 *   busy    how hard the place works at hour h, 0 to 1. This drives the fires, the machines and the extra heat
 *   air     air = follow x city air + (1 - follow) x base + up + work x busy
 *   damp    dew point = city dew point + up + work x busy
 *   glow    black ball = air + up + work x busy
 *   shop    only for Kiran Garments: what "all irons on" adds to its air, damp and ball
 *   real    what studies found: { say } in words, or heat scores measured in places like this in the hot season: lowest, highest, average and the study */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LAB_PLACES = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const peak = (h, at, wide) => Math.exp(-(((h - at) / wide) ** 2));
  const on = (h, from, to) => 1 / (1 + Math.exp(-(h - from) * 2.86)) / (1 + Math.exp((h - to) * 2.86));
  const A = { by: 'Venugopal and others, 2015', url: 'https://www.mdpi.com/1660-4601/13/1/89/htm' }, B = { by: 'Ayyappan and others, 2009', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2799256' };
  return [
    // the example business of the before and after story on Home. Its heat comes from data/shop.js, see lab-model.js
    { id: 'garment', name: 'Kiran Garments', short: 'Garment workshop', it: 'workshop', sky: '#a6dcb4', open: [7, 19], usual: [12, 15], job: 'steam pressing', worker: 'Lakshmi', boss: 'Kiran', source: 'a tin roof, steam irons and 60 people', shop: { ta: 1.2, td: .8, g: 2.4 },
      busy: h => on(h, 7.2, 18.7) * (.55 + .45 * on(h, 11.8, 15.1)),
      real: { say: 'A 2026 study of 15 garment and textile units in India found that the heat often passed 28, the limit for moderate work', by: 'HeatWatch and TISS, in Down To Earth', url: 'https://www.downtoearth.org.in/climate-change/working-in-a-furnace-heat-is-making-indias-garment-workers-sick' } },
    { id: 'kitchen', name: 'Hotel kitchen', it: 'kitchen', sky: '#a6dcb4', open: [6, 23], usual: [11, 14], job: 'big-pot cooking', worker: 'Asha', boss: 'Ravi', source: 'three burners and a clay oven',
      busy: h => Math.min(1, peak(h, 12.5, 1.9) + .85 * peak(h, 20, 1.6)), air: { follow: .8, base: 30, up: 1.5, work: 3 }, damp: { up: 1, work: 1.8 }, glow: { up: 1.8, work: 4.5 },
      real: { low: 29.0, high: 34.8, mean: 31.9, what: 'Hotels', ...A } },
    { id: 'bakery', name: 'Bakery', it: 'bakery', sky: '#a9d8f2', open: [4, 14], usual: [7, 10], job: 'oven loading', worker: 'Imran', boss: 'Meera', source: 'a wood-fired oven',
      busy: h => Math.min(1, .35 * on(h, 4.2, 12) + .65 * peak(h, 8.6, 2)), air: { follow: .6, base: 29, up: 1.4, work: 4.4 }, damp: { up: .8, work: 1.6 }, glow: { up: 2, work: 6.4 },
      real: { low: 25.6, high: 34.0, mean: 30.8, what: 'Bakeries', ...A } },
    { id: 'laundry', name: 'Laundry', it: 'laundry', sky: '#f6d266', open: [8, 18], usual: [11, 14], job: 'steam pressing', worker: 'Sunil', boss: 'Farida', source: 'steam presses and a boiler',
      busy: h => on(h, 8.5, 17) * (1 - .5 * peak(h, 13, .6)), air: { follow: .5, base: 28.5, up: 1, work: 1.4 }, damp: { up: .6, work: 2.6 }, glow: { up: .8, work: 1 },
      real: { low: 27.6, high: 29.6, mean: 28.5, what: 'Laundries', ...A } },
    { id: 'textile', name: 'Textile mill', it: 'mill', sky: '#ffc7a1', open: [7, 19], usual: [13, 16], job: 'lifting full bobbins', worker: 'Lata', boss: 'Joseph', source: 'damp air and rows of motors',
      busy: h => on(h, 6.5, 19.5), air: { follow: .66, base: 30, up: 2.2, work: 1.8 }, damp: { up: 3.4, work: 2 }, glow: { up: 1.2, work: .8 },
      real: { mean: [27.0, 30.3], what: 'Weaving and spinning', ...B } },
    { id: 'autoparts', name: 'Auto parts factory', short: 'Auto parts', it: 'factory', sky: '#a6dcb4', open: [8, 18], usual: [14, 17], job: 'furnace loading', worker: 'Karim', boss: 'Anita', source: 'a furnace and two presses',
      busy: h => on(h, 8.3, 17.5) * (1 - .6 * peak(h, 13, .6)), air: { follow: .85, base: 30, up: 1.8, work: 2.6 }, damp: { up: .8, work: .8 }, glow: { up: 2.6, work: 2.8 },
      real: { low: 29.9, high: 34.7, mean: 31.7, what: 'Auto parts factories', ...A } },
    { id: 'diecast', name: 'Die casting shop', short: 'Die casting', it: 'shop', sky: '#a9d8f2', open: [8, 18], usual: [15, 18], job: 'metal pouring', worker: 'Balbir', boss: 'Neha', source: 'a pot of melted metal',
      busy: h => Math.min(1, .4 * on(h, 8.6, 17.2) + .6 * peak(h, 11, 1.1) + .6 * peak(h, 15.6, 1.1)), air: { follow: .62, base: 29, up: 1.2, work: 2 }, damp: { up: .1, work: .3 }, glow: { up: 3, work: 4.6 },
      real: { low: 29.0, high: 33.6, mean: 30.9, what: 'Die casting shops', ...A } },
    { id: 'glass', name: 'Glass works', short: 'Glass works', it: 'glass works', sky: '#a6dcb4', open: [6, 18], usual: [9, 12], job: 'glass blowing', worker: 'Salim', boss: 'Pooja', source: 'a furnace that never goes out',
      busy: h => .4 + .6 * on(h, 6.2, 17.8) * (1 - .5 * peak(h, 12.5, .8)), air: { follow: .6, base: 30, up: 2.4, work: 2 }, damp: { up: .3, work: .4 }, glow: { up: 6, work: 5.4 },
      real: { mean: [31.9, 40.9], what: 'Glass furnace areas', ...B } },
    { id: 'construction', name: 'Building site', it: 'site', sky: '#a9d8f2', open: [7, 18], usual: [11, 14], outdoor: true, job: 'carrying and brick laying', worker: 'Mohan', boss: 'Rekha', source: 'the sun, with little shade',
      busy: h => on(h, 7, 12.4) + on(h, 13.6, 18), sun: h => Math.max(0, Math.sin((h - 6.2) / 12.6 * Math.PI)), air: { follow: 1, base: 30, up: 0, work: 0 }, damp: { up: 0, work: 0 }, glow: { up: .4, work: 8.5 },
      real: { low: 27.2, high: 31.9, mean: 28.7, what: 'Building sites', ...A } }
  ];
});
