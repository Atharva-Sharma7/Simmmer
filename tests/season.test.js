const test = require('node:test'), assert = require('node:assert');
const S = require('../app/season.js'), H = require('../app/heat.js');
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const calm = { ta: 25, td: 15, w: 22, wind: 3, rain: 0, code: 0 };
const kinds = (x, o = {}) => S.hour({ ...calm, ...x }, o).map(a => a.kind + a.level);
const run = (list, o) => S.check(list.map((x, i) => ({ h: i, ...calm, ...x })), o);

test('wind chill matches the published chart and leaves warm or still air alone', () => {
  // Environment Canada chart: 0 C at 20 km/h is -5, -10 C at 30 km/h is -20.
  near(S.feelsCold(0, 20), -5, 0.5); near(S.feelsCold(-10, 30), -20, 0.5);
  assert.equal(S.feelsCold(15, 40), 15); assert.equal(S.feelsCold(3, 2), 3); assert.equal(S.feelsCold(3, null), 3);
  for (let t = -5; t <= 10; t += .5) for (let v = 0; v < 60; v += 3) assert.ok(S.feelsCold(t, v) <= t);
});
test('a mild day gives no advice', () => assert.deepEqual(run([{}, {}]).alerts, []));
test('cold changes at 10 and 4 outdoors, 16 or 13 indoors', () => {
  assert.deepEqual([10, 9.9, 4.1, 4].map(ta => kinds({ ta }).join()), ['', 'cold1', 'cold1', 'cold2']);
  assert.deepEqual([16, 15.9].map(ta => kinds({ ta }, { indoor: true }).join()), ['', 'cold1']);
  assert.deepEqual([13, 12.9].map(ta => kinds({ ta }, { indoor: true, work: 'hard' }).join()), ['', 'cold1']);
});
test('wind and wet make cold worse', () => {
  assert.deepEqual(kinds({ ta: 6 }), ['cold1']); assert.deepEqual(kinds({ ta: 6, wind: 25 }), ['cold2']);
  assert.deepEqual(kinds({ ta: 8, rain: 2 }), ['cold2', 'rain1']);
});
test('gloves follow the work rate', () => {
  assert.ok(S.gloves(15, 'seated') && !S.gloves(15, 'light') && S.gloves(3, 'light') && !S.gloves(3, 'moderate') && S.gloves(-8, 'hard'));
});
test('heat keeps the same bands, and damp heat gets its own words', () => {
  for (const w of [30.9, 31, 32, 33]) assert.equal((S.hour({ ...calm, ta: 40, td: 15, w }, {})[0] || { level: 0 }).level, H.momBand(w).level);
  assert.deepEqual(kinds({ ta: 40, td: 15, w: 32 }), ['heat2']); assert.deepEqual(kinds({ ta: 33, td: 29, w: 31.5 }), ['sticky1']);
});
test('damp 33 C air is as hard on the body as dry 40 C air', () => {
  const w = (ta, rh) => H.wbgtIndoor(ta, H.dewPoint(ta, rh), ta, 0.3);
  assert.ok(w(33, 80) > w(40, 25), `${w(33, 80)} vs ${w(40, 25)}`);
});
test('thunder comes first, and rain, storm and fog stay outdoors', () => {
  const r = run([{ w: 33, ta: 40, code: 95, rain: 9 }]);
  assert.deepEqual(r.alerts.map(a => a.kind), ['thunder', 'heat']); assert.deepEqual(r.alerts.map(a => a.isNew), [true, false]);
  assert.deepEqual(kinds({ code: 95, rain: 9 }, { indoor: true }), []); assert.deepEqual(kinds({ code: 48 }), ['fog1']);
});
test('a day over 64.5 mm turns rain severe', () => {
  assert.equal(run(Array(6).fill({ rain: 10 })).alerts[0].level, 1); assert.equal(run(Array(7).fill({ rain: 10 })).alerts[0].level, 2);
});
test('spans join hours across midnight and split at gaps', () => {
  const hrs = [21, 22, 23, 0, 1, 2, 3].map(h => ({ ...calm, h, ta: h === 2 ? 12 : 8 }));
  assert.deepEqual(S.check(hrs).alerts[0].spans, [[21, 2], [3, 4]]);
  assert.deepEqual(S.check([{ ...calm, h: 23, ta: 8 }]).alerts[0].spans, [[23, 24]]);
});
test('missing weather is reported as unknown, never as clear', () => {
  assert.deepEqual(run([{ rain: null, code: null }]).missing, ['rain', 'code']);
  assert.deepEqual(S.check([]).missing, ['ta', 'w', 'wind', 'rain', 'code']);
  assert.deepEqual(run([{ rain: null, wind: null }], { indoor: true }).missing, []);
});
test('Open-Meteo rain moves to the hour it fell in', () => {
  const j = { hourly: { time: ['2026-07-01T14:00', '2026-07-01T15:00'], temperature_2m: [30, null], dew_point_2m: [26, 26],
    wind_speed_10m: [9, 9], precipitation: [0, 7], weather_code: [3, 63] } };
  const r = S.fromApi(j); assert.equal(r[0].rain, 7); assert.equal(r[1].rain, null); assert.equal(r[1].ta, null); assert.equal(r[0].h, 14);
  delete j.hourly.precipitation; assert.equal(S.fromApi(j)[0].rain, null);
});
test('every alert has words, and only the untested kinds carry the tag', () => {
  for (const name of Object.keys(S.EXAMPLES)) {
    const hrs = S.EXAMPLES[name](); assert.equal(hrs.length, 24);
    hrs.forEach(x => { x.w = H.wbgtIndoor(x.ta, x.td, x.ta, .3); });
    const r = S.check(hrs); assert.ok(r.alerts.length, name); assert.deepEqual(r.missing, []);
    for (const a of r.alerts) { const s = S.say(a); assert.ok(s.title && s.text, a.kind + a.level); assert.equal(!!s.tag, a.isNew); }
  }
});
