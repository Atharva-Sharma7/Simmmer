/* The numbers behind the simulator lab: made-up workplaces in real weather. Works in the browser and in Node.
 * The learning, the forecast and the plan are the site's own (heat.js). Only the readings are invented, and
 * they are the same on every visit, so a demo can be repeated. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./heat.js'), require('./data/lab-weather.js'), require('./data/shop.js'), require('./season.js')); else root.LabModel = make(root.Heat, root.LAB_WEATHER, root.SIMMMER_SHOP, root.Season); })(typeof self !== 'undefined' ? self : this, function (H, W, SHOP, Season) {
  'use strict';
  const open = s => Array.from({ length: s.length / 2 }, (_, i) => parseInt(s.substr(i * 2, 2), 36) / 10 - 5), T = open(W.t), TD = open(W.td), FT = open(W.ft), FTD = open(W.ftd);
  const LEARN = 21, TODAY = 20, TOMORROW = 21, HEAVY = 3, SHIFTED = 17 * 24;   // the site's example kitchen counts its hours from 1 April
  const wobble = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const wind = (p, x = {}) => x.fan ? 1.5 : p.outdoor ? 1 : .3;

  // Heat score (WBGT). Outdoors the sun counts too: 0.7 natural wet-bulb + 0.2 globe + 0.1 air (ISO 7243).
  function score(p, ta, td, g, v) { return p.outdoor ? .7 * H.naturalWetBulb(ta, H.wetBulb(ta, H.relHumidity(ta, td)), g, v) + .2 * g + .1 * ta : H.wbgtIndoor(ta, td, g, v); }

  /* Kiran Garments comes from data/shop.js, which Home uses too. Its readings are the real weather plus a step for
   * each hour, chosen so that three weeks of learning find exactly what shop.js says the floor adds. */
  const noise = (h, f, k) => { const i = h + SHIFTED + k, a = wobble(i); return .4 * (f ? a + (wobble(i + 1) - a) * f : a); };
  const STEP = Object.fromEntries([['ta', T, FT, 0], ['td', TD, FTD, 5000], ['g', T, T, 9000]].map(([k, now, said, n]) => {
    const add = SHOP.site[k], mean = add.reduce((a, b) => a + b) / 24;
    return [k, add.map((x, h) => { let off = 0; for (let d = 0; d < LEARN; d++) { const i = d * 24 + h; off += now[i] - said[i] + noise(i, 0, n); } return mean + (x - mean) * (LEARN + 2) / LEARN - off / LEARN; })];   // the 2 is the pull in heat.js, learnSite
  }));

  /* One reading. day 0 is 18 April 2026, hour can have a fraction.
   * x: what the presenter changed: { fire, fan, hot } */
  function reading(p, day, hour, x = {}) {
    const h = Math.floor(hour), f = hour - h, i = day * 24 + h, mix = a => a[i] + (f ? (a[Math.min(i + 1, a.length - 1)] - a[i]) * f : 0);
    if (p.shop) {
      const add = k => STEP[k][h % 24] + (STEP[k][(h + 1) % 24] - STEP[k][h % 24]) * f + (x.fire ? p.shop[k] : 0), v = wind(p, x);
      const ta = mix(T) + (x.hot ? 3 : 0) + add('ta') + noise(i, f, 0), td = Math.min(ta, mix(TD) + add('td') + noise(i, f, 5000)), g = ta + (add('g') + noise(i, f, 9000)) * (x.fan ? .62 : 1);
      return { h: hour, ta, td, rh: H.relHumidity(ta, td), tg: H.globeFromRadiant(H.radiantTemp(g, ta, v, .15), ta, v, H.LOGGER_GLOBE_M), g, w: score(p, ta, td, g, v) };
    }
    const busy = (p.sun || p.busy)(hour) + (x.fire ? .45 : 0), t = mix(T) + (x.hot ? 3 : 0), v = wind(p, x);
    const ta = p.air.follow * t + (1 - p.air.follow) * p.air.base + p.air.up + p.air.work * busy + (x.fire && p.outdoor ? .6 : 0) + noise(i, f, 0);
    const td = Math.min(ta, mix(TD) + p.damp.up + p.damp.work * busy + noise(i, f, 5000));
    const tg = ta + (p.glow.up + p.glow.work * busy) * (x.fan ? .62 : 1) + noise(i, f, 9000), g = H.standardGlobe(tg, ta, v);
    return { h: hour, ta, td, rh: H.relHumidity(ta, td), tg, g, w: score(p, ta, td, g, v) };
  }
  // How far one reading is from the city forecast for the same hour
  const gap = (p, day, h) => { const r = reading(p, day, h), i = day * 24 + h; return { h, d: { ta: r.ta - FT[i], td: r.td - FTD[i], g: r.g - r.ta }, w: r.w - city(day, h) }; };
  const city = (day, h) => { const i = day * 24 + h; return H.wbgtIndoor(FT[i], Math.min(FTD[i], FT[i]), FT[i], .3); };

  function build(p) {
    const gaps = []; for (let d = 0; d < LEARN; d++) for (let h = 0; h < 24; h++) gaps.push({ day: d, ...gap(p, d, h) });
    const site = H.learnSite(gaps), v = wind(p), hours = [];
    for (let h = p.open[0]; h < p.open[1]; h++) { const i = TOMORROW * 24 + h, ta = FT[i] + site.ta[h], td = Math.min(FTD[i] + site.td[h], ta); hours.push({ h, ta, td, w: score(p, ta, td, ta + site.g[h], v), city: city(TOMORROW, h) }); }
    return { gaps, hours, plan: H.shiftPlan(hours, HEAVY) };
  }

  /* One shift in another season, with the warnings of season.js. The monsoon and the winter day are made up: they start from
   * the examples there, with a little less damp, more showers, and cooler air after the storm. Each place adds its own heat.
   * In winter the doors stay shut, so a building keeps half of its own warmth. Under cloud the sun counts less. */
  const SHOWERS = { 8: [1, 61], 9: [2.5, 61], 16: [12, 95], 17: [5, 63], 18: [4, 63] }, SUN = { monsoon: .35, winter: .7 };
  function season(p, name) {
    const o = { indoor: !p.outdoor, work: p.id === 'garment' ? 'light' : 'moderate' }, v = wind(p), cold = name === 'winter'; let hours;
    if (name === 'summer') hours = build(p).hours.map(x => ({ ...x, out: FT[TOMORROW * 24 + x.h], wind: 8, rain: 0, code: 1 }));
    else hours = Season.EXAMPLES[name]().filter(x => x.h >= p.open[0] && x.h < p.open[1]).map(x => {
      const [rain, code] = !cold && SHOWERS[x.h] || [0, x.code], out = cold ? x.ta : x.ta - (x.h > 15 ? 5 : 2), damp = Math.min(out, cold ? x.td : x.td - 4);
      const t = x.h + .5, busy = p.sun ? p.sun(t) * SUN[name] : p.busy(t), s = SHOP.site, keep = cold ? 1.6 : 1, base = cold ? 16 : p.air ? p.air.base - 3 : 0, follow = p.outdoor ? 1 : cold ? .5 : p.shop ? 1 : p.air.follow;
      const ta = follow * out + (1 - follow) * base + (p.shop ? s.ta[x.h] : p.air.up + p.air.work * busy * keep);
      const td = Math.min(ta, damp + (p.shop ? s.td[x.h] : p.damp.up + p.damp.work * busy)), g = p.shop ? ta + s.g[x.h] : H.standardGlobe(ta + p.glow.up + p.glow.work * busy, ta, v);
      return { ...x, rain, code, out, ta, td, w: score(p, ta, td, g, v), city: H.wbgtIndoor(out, damp, out, .3) };
    });
    // damp heat below and above 35 degrees is one warning here, or the advice would change every hour
    const found = Season.check(hours, o).alerts, heat = found.filter(a => !a.isNew), one = heat.length > 1 ? [{ ...heat.find(a => a.kind === 'sticky'), level: Math.max(...heat.map(a => a.level)), spans: H.spans(hours.filter(x => H.momBand(x.w).level).map(x => x.h)) }] : heat;
    return { hours: hours.map(x => ({ ...x, now: Season.hour(x, o) })), alerts: [...one, ...found.filter(a => a.isNew)].sort((a, b) => b.level - a.level).map(a => ({ ...a, ...Season.say(a, o) })) };
  }
  return { reading, city, build, season, LEARN, TODAY, TOMORROW, HEAVY };
});
