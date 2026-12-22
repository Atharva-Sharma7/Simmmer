/* Simmmer season check: monsoon, cold, storm and fog advice beside the heat plan.
 * NEW AND UNTESTED. The 46-station accuracy result covers hot-season heat only; nothing here has been
 * checked against a workplace or past warnings. Show TAG wherever cold, rain, storm or fog advice appears.
 *
 * Where each limit comes from:
 *  heat      Heat.momBand (31, 32, 33 WBGT, Singapore), unchanged. It already includes humidity.
 *  cold 10   Hypothermia becomes a threat below 50 F (University of Minnesota cold stress programme);
 *            also where IMD starts to consider a cold wave in the plains (minimum 10 C or less).
 *  cold 4    IMD cold wave in the plains (minimum 4 C or less); gloves for light work below 4 C (ACGIH, via
 *            Employment and Social Development Canada).
 *  gloves    Seated work below 16 C, light below 4 C, moderate below -7 C (same ACGIH summary).
 *  indoors   16 C, or 13 C for hard physical work (UK HSE, Approved Code of Practice).
 *  thunder   Shelter at the first thunder, wait 30 minutes after the last (US OSHA and NOAA, FS-3863).
 *  heavy day 64.5 mm in 24 hours (IMD).
 * Our own choices, not from a standard: 0.5 mm an hour counts as wet; wet and below 10 C counts as severe;
 * "sticky" means a heat warning with air below 35 C (about skin temperature) and humidity of 60% or more. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./heat.js'));
  else root.Season = factory(root.Heat);
})(typeof self !== 'undefined' ? self : this, function (H) {
  'use strict';
  const HOURLY = 'temperature_2m,dew_point_2m,wind_speed_10m,precipitation,weather_code';
  const TAG = 'New advice, not tested yet';
  const LIMIT = { chilly: 10, cold: 4, indoor: 16, indoorHard: 13, wetMm: 0.5, heavyDayMm: 64.5, windKmh: 4.8 };
  const num = Number.isFinite;

  // Wind chill (Canada and US, 2001): 10 m wind in km/h. Outside its range the air temperature stands.
  function feelsCold(ta, wind) {
    if (!num(wind) || ta > 10 || wind <= LIMIT.windKmh) return ta;
    const v = Math.pow(wind, 0.16);
    return Math.min(ta, 13.12 + 0.6215 * ta - 11.37 * v + 0.3965 * ta * v);
  }
  const gloves = (ta, work) => ta < (work === 'seated' ? 16 : work === 'light' ? 4 : -7);

  /* Open-Meteo reply -> hours. Its rain is the sum of the hour BEFORE the stamp, so 15:00 belongs to 14-15.
   * Missing values stay null: "unknown" must never read as "no rain". */
  function fromApi(j) {
    const q = j.hourly, at = (k, i) => q[k] && num(q[k][i]) ? q[k][i] : null;
    return q.time.map((t, i) => ({ t, h: +t.slice(11, 13), ta: at('temperature_2m', i), td: at('dew_point_2m', i),
      wind: at('wind_speed_10m', i), rain: at('precipitation', i + 1), code: at('weather_code', i) }));
  }

  // One hour. x.w = WBGT in C for the place, from Heat.siteWbgt. o.indoor: x.ta must be the ROOM's air, not the forecast's.
  function hour(x, o) {
    const out = [], add = (kind, level) => out.push({ kind, level });
    if (num(x.w)) {
      const level = H.momBand(x.w).level;
      if (level) add(num(x.td) && num(x.ta) && x.ta < 35 && H.relHumidity(x.ta, x.td) >= 60 ? 'sticky' : 'heat', level);
    }
    const wet = !o.indoor && num(x.rain) && x.rain >= LIMIT.wetMm;
    if (num(x.ta)) {
      const f = o.indoor ? x.ta : feelsCold(x.ta, x.wind);
      const mild = o.indoor ? (o.work === 'hard' ? LIMIT.indoorHard : LIMIT.indoor) : LIMIT.chilly;
      if (f <= LIMIT.cold || (wet && f < LIMIT.chilly)) add('cold', 2); else if (f < mild) add('cold', 1);
    }
    if (!o.indoor) {
      if (num(x.code) && x.code >= 95) add('thunder', 2);
      else if (wet) add('rain', 1);
      if (x.code === 45 || x.code === 48) add('fog', 1);
    }
    return out;
  }

  const ORDER = ['thunder', 'heat', 'sticky', 'cold', 'rain', 'fog'];
  /* hours: consecutive, in time order; night shifts may cross midnight. o: {indoor, work: 'seated'|'light'|'moderate'|'hard'}.
   * Returns alerts, most serious first (thunder, then heat, on a tie). Each has spans [[from, to]] in clock hours.
   * missing lists what the forecast did not give, so a page can say "unknown" instead of "all clear". */
  function check(hours, o = {}) {
    const found = {};
    hours.forEach((x, i) => hour(x, o).forEach(a => {
      const f = found[a.kind] = found[a.kind] || { kind: a.kind, level: 0, at: [] };
      f.level = Math.max(f.level, a.level); f.at.push(i);
    }));
    const need = o.indoor ? ['ta', 'w'] : ['ta', 'w', 'wind', 'rain', 'code'];
    const missing = need.filter(k => !hours.length || hours.some(x => !num(x[k])));
    const mm = hours.reduce((s, x) => s + (num(x.rain) ? x.rain : 0), 0);
    if (found.rain && mm >= LIMIT.heavyDayMm) found.rain.level = 2;
    const air = hours.map(x => x.ta).filter(num);
    const alerts = Object.values(found).map(f => ({ kind: f.kind, level: f.level, spans: spans(f.at, hours),
      isNew: f.kind !== 'heat' && f.kind !== 'sticky' }))
      .sort((a, b) => b.level - a.level || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
    return { alerts, missing, rainMm: o.indoor ? null : Math.round(mm * 10) / 10,
      gloves: air.length > 0 && gloves(Math.min(...air), o.work || 'moderate') };
  }
  function spans(at, hours) {
    const out = [];
    at.forEach((i, k) => {
      const end = (hours[i].h + 1) % 24 || 24;
      if (k && at[k - 1] === i - 1) out[out.length - 1][1] = end; else out.push([hours[i].h, end]);
    });
    return out;
  }

  const WORDS = {
    heat: ['Hot', 'Give extra rest and water. Do the heavy work in the cooler hours.', 'Rest every hour. Move the heavy work to the cooler hours.'],
    sticky: ['Sticky heat', 'The air is damp, so sweat dries slowly. Give extra rest and run the fans.', 'The air is damp, so sweat cannot cool people well. Rest every hour, even if it does not look hot.'],
    cold: ['Cold', 'Wear warm layers and keep dry. Take warm breaks.', 'Shorten the time outside. Take warm breaks indoors, change wet clothes, and work in pairs.'],
    rain: ['Rain', 'Floors, ladders and roofs will be slippery. Keep dry clothes ready.', 'Very wet day. Put off work on roofs, ladders and in trenches.'],
    thunder: ['Thunderstorm', '', 'Plan indoor work. At the first thunder, go inside a building or a closed car. Wait 30 minutes after the last thunder.'],
    fog: ['Fog', 'Drivers will not see far. Start later or allow more time.', '']
  };
  const say = (a, o = {}) => ({ title: WORDS[a.kind][0], tag: a.isNew ? TAG : '',
    text: a.kind === 'cold' && o.indoor ? 'Warm the room, wear layers and take warm breaks. Do not light coal to warm a closed room.' : WORDS[a.kind][a.level] });

  // Made-up days for the simulator, 24 hours each. Label them as made up.
  const curve = (lo, hi) => h => lo + (hi - lo) * (1 + Math.cos((h - 15) / 24 * 2 * Math.PI)) / 2;
  const day = (lo, hi, td, extra) => Array.from({ length: 24 }, (_, h) => {
    const ta = Math.round(curve(lo, hi)(h) * 10) / 10;
    return { h, ta, td: Math.min(td, ta), wind: 8, rain: 0, code: 1, ...extra(h) };
  });
  const EXAMPLES = {
    summer: () => day(29, 43, 17, () => ({})),
    monsoon: () => day(28, 34, 28, h => h === 17 ? { rain: 12, code: 95 } : h === 18 || h === 19 ? { rain: 4, code: 63 } : {}),
    winter: () => day(4, 18, 5, h => h >= 3 && h < 9 ? { code: 45, wind: 3 } : {})
  };
  return { HOURLY, TAG, LIMIT, feelsCold, gloves, fromApi, hour, check, say, EXAMPLES };
});
