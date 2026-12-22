/* Simmmer heat core. No dependencies; runs in the browser and in Node.
 * Units: deg C, percent RH, m/s, metres, watts.
 * Ported from hardware/wbgt/*.py (same formulas), with the 50 mm globe of the
 * Phase 1 logger design instead of the 40 mm ball the Python draft assumed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Heat = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SIGMA = 5.67e-8, K0 = 273.15, EMISSIVITY = 0.95, P0 = 1013.25;
  const LOGGER_GLOBE_M = 0.05, STANDARD_GLOBE_M = 0.15, REST_W = 115;

  // Saturation vapour pressure over water, hPa (WMO-No. 8, Annex 4.B).
  const satVp = t => 6.112 * Math.exp(17.62 * t / (243.12 + t));
  const dewPoint = (t, rh) => {
    const x = Math.log(Math.max(rh, 0.1) / 100) + 17.62 * t / (243.12 + t);
    return 243.12 * x / (17.62 - x);
  };
  const relHumidity = (t, td) => Math.min(100, 100 * satVp(Math.min(td, t)) / satVp(t));

  // Ventilated wet-bulb from the WMO psychrometer formula, by bisection.
  function wetBulb(t, rh, p = P0) {
    const e = rh / 100 * satVp(t);
    const f = w => satVp(w) - 6.53e-4 * (1 + 0.000944 * w) * p * (t - w) - e;
    if (f(t) <= 0) return t;
    let lo = t - 60, hi = t;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }

  // Globe heat balance (ISO 7726 form): free or forced convection, whichever is larger.
  const hConv = (tg, ta, v, d) =>
    Math.max(1.4 * Math.pow(Math.abs(tg - ta) / d, 0.25), 6.3 * Math.pow(v, 0.6) / Math.pow(d, 0.4));
  const radiantTemp = (tg, ta, v, d) =>
    Math.pow(Math.pow(tg + K0, 4) + hConv(tg, ta, v, d) * (tg - ta) / (EMISSIVITY * SIGMA), 0.25) - K0;
  function globeFromRadiant(tr, ta, v, d) {
    let lo = Math.min(ta, tr), hi = Math.max(ta, tr);
    if (hi - lo < 1e-12) return ta;
    const r4 = Math.pow(tr + K0, 4);
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      const gain = EMISSIVITY * SIGMA * (r4 - Math.pow(m + K0, 4)) - hConv(m, ta, v, d) * (m - ta);
      if (gain > 0) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  }
  // What a standard 150 mm globe would read where the small logger globe reads tg.
  const standardGlobe = (tg, ta, v, d = LOGGER_GLOBE_M) =>
    globeFromRadiant(radiantTemp(tg, ta, v, d), ta, v, STANDARD_GLOBE_M);

  // Natural wet-bulb ESTIMATE: Bernard & Pourmoghani 1999, via Lemke & Kjellstrom 2012.
  function naturalWetBulb(ta, tw, tg, v) {
    if (tg - ta < 4) {
      const c = v < 0.03 ? 0.85 : v <= 3 ? 0.96 + 0.069 * Math.log10(v) : 1;
      return ta - c * (ta - tw);
    }
    const e = v < 0.1 ? 1.1 : v <= 1 ? 0.10 / Math.pow(v, 1.1) - 0.2 : -0.1;
    return tw + 0.25 * (tg - ta) + e;
  }

  // WBGT without direct sun (0.7 natural wet-bulb + 0.3 globe), OSHA Technical Manual.
  function wbgtIndoor(ta, td, tg, v) {
    const tw = wetBulb(ta, relHumidity(ta, td));
    return 0.7 * naturalWetBulb(ta, tw, tg, v) + 0.3 * tg;
  }

  /* Learn how a site differs from the public forecast.
   * rows: {h: clock hour 0-23, d: {ta, td, g}} where ta/td are site minus forecast and g is
   * globe minus air. Each hour's offset is pulled towards the site's own all-hours mean,
   * with the weight of 2 readings, so thin data leans on the site and never on "no difference"
   * (which would read low, the unsafe direction). */
  const PULL = 2;
  function learnSite(rows) {
    const out = {};
    for (const k of ['ta', 'td', 'g']) {
      const all = rows.map(r => r.d[k]).filter(Number.isFinite);
      if (!all.length) { out[k] = Array(24).fill(0); continue; }
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      out[k] = Array.from({ length: 24 }, (_, h) => {
        const x = rows.filter(r => r.h === h).map(r => r.d[k]).filter(Number.isFinite);
        return mean + x.reduce((a, b) => a + b - mean, 0) / (x.length + PULL);
      });
    }
    out.n = rows.length;
    return out;
  }
  function siteWbgt(ft, ftd, h, site, v) {
    const ta = ft + site.ta[h], td = Math.min(ftd + site.td[h], ta);
    return wbgtIndoor(ta, td, ta + site.g[h], v);
  }

  // NIOSH 2016-106 screening limits for one hour, W = time-averaged metabolic rate.
  const nioshLimit = (watts, acclimatised) =>
    acclimatised ? 56.7 - 11.5 * Math.log10(watts) : 59.9 - 14.1 * Math.log10(watts);
  // Rest minutes per hour under NIOSH; null means over the limit even at 45 min rest.
  function nioshRest(wbgt, watts, acclimatised) {
    for (const rest of [0, 15, 30, 45]) {
      const avg = (watts * (60 - rest) + REST_W * rest) / 60;
      if (wbgt <= nioshLimit(avg, acclimatised)) return rest;
    }
    return null;
  }
  // Singapore MOM bands for heavy outdoor work: 31 caution, 32 = 10 min, 33 = 15 min.
  const momBand = w => w >= 33 ? { level: 2, rest: 15 } : w >= 32 ? { level: 2, rest: 10 }
    : w >= 31 ? { level: 1, rest: 0 } : { level: 0, rest: 0 };

  // hours: [{h, w}] in clock order. Returns what the shift-setter needs.
  function shiftPlan(hours, heavyHours) {
    const known = hours.filter(x => Number.isFinite(x.w)).map(x => ({ ...x, ...momBand(x.w) }));
    if (!known.length) return null;
    const cool = [...known].sort((a, b) => a.w - b.w || a.h - b.h).slice(0, heavyHours)
      .map(x => x.h).sort((a, b) => a - b);
    const peak = known.reduce((a, b) => b.w > a.w ? b : a);
    return {
      hours: known, peak, heavy: cool, level: peak.level, rest: peak.rest,
      highSpans: spans(known.filter(x => x.level === 2).map(x => x.h)),
      cautionSpans: spans(known.filter(x => x.level === 1).map(x => x.h)),
      heavySpans: spans(cool)
    };
  }
  // [6,7,8,12] -> [[6,9],[12,13]], end exclusive.
  function spans(hs) {
    const out = [];
    for (const h of hs) {
      const l = out[out.length - 1];
      if (l && l[1] === h) l[1] = h + 1; else out.push([h, h + 1]);
    }
    return out;
  }

  // Logger CSV: time,air_c,rh_pct,globe_c with local clock times.
  function parseLogger(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    const head = (lines.shift() || '').toLowerCase().split(',').map(s => s.trim());
    const ix = ['time', 'air_c', 'rh_pct', 'globe_c'].map(c => head.indexOf(c));
    if (ix.includes(-1)) throw new Error('The first line must be: time,air_c,rh_pct,globe_c');
    const rows = [], bad = [];
    lines.forEach((l, i) => {
      const c = l.split(',').map(s => s.trim());
      const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(c[ix[0]] || '');
      const [ta, rh, tg] = ix.slice(1).map(k => c[k] ? Number(c[k]) : NaN);
      const ok = m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 && +m[4] < 24
        && ta > -10 && ta < 70 && rh > 0 && rh <= 100 && tg > -10 && tg < 110;
      if (ok) rows.push({ date: `${m[1]}-${m[2]}-${m[3]}`, h: +m[4], ta, rh, tg }); else bad.push(i + 2);
    });
    return { rows, bad };
  }

  return { satVp, dewPoint, relHumidity, wetBulb, radiantTemp, globeFromRadiant, standardGlobe,
    naturalWetBulb, wbgtIndoor, learnSite, siteWbgt, nioshLimit, nioshRest, momBand, shiftPlan,
    spans, parseLogger, LOGGER_GLOBE_M };
});
