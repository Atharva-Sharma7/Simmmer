const test = require('node:test'), assert = require('node:assert');
const H = require('../app/heat.js'), ref = require('./reference.json');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);

test('matches the original Python WBGT code on every reference case', () => {
  assert.equal(ref.length, 144);
  for (const r of ref) {
    const tg = H.standardGlobe(r.small, r.ta, r.v), tw = H.wetBulb(r.ta, r.rh);
    near(tw, r.tw, 1e-6, 'wet bulb'); near(tg, r.tg, 1e-6, 'globe');
    near(H.naturalWetBulb(r.ta, tw, tg, r.v), r.tn, 1e-6, 'natural wet bulb');
    near(H.wbgtIndoor(r.ta, H.dewPoint(r.ta, r.rh), tg, r.v), r.wbgt, 1e-5, 'WBGT');
  }
});
test('a small globe under-reads radiant heat, so the correction only raises it', () => {
  for (const r of ref) assert.ok(H.standardGlobe(r.small, r.ta, r.v) >= r.small - 1e-9);
});
test('NIOSH limits fall with work rate and are lower for new workers', () => {
  near(H.nioshLimit(349, true), 27.46, 0.01); near(H.nioshLimit(349, false), 24.04, 0.01);
  assert.equal(H.nioshRest(27, 349, true), 0); assert.equal(H.nioshRest(40, 349, true), null);
  let last = 0;
  for (let w = 24; w < 33; w += 0.5) { const r = H.nioshRest(w, 349, true) ?? 60; assert.ok(r >= last); last = r; }
});
test('Singapore bands change exactly at 31, 32 and 33', () => {
  assert.deepEqual([30.99, 31, 31.99, 32, 32.99, 33].map(w => [H.momBand(w).level, H.momBand(w).rest]),
    [[0, 0], [1, 0], [1, 0], [2, 10], [2, 10], [2, 15]]);
});
test('learnSite recovers a constant offset and leans on the site when an hour is thin', () => {
  const rows = []; for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) if (h !== 5) rows.push({ h, d: { ta: 4, td: 1, g: 2 } });
  const s = H.learnSite(rows); for (let h = 0; h < 24; h++) { near(s.ta[h], 4, 1e-9); near(s.g[h], 2, 1e-9); }
  assert.deepEqual(H.learnSite([]).ta, Array(24).fill(0));
});
test('shift plan puts heavy work in the coolest hours and groups the hot ones', () => {
  const p = H.shiftPlan([[6, 27], [7, 28], [8, 31.2], [9, 32.1], [10, 33.4], [11, 30]].map(([h, w]) => ({ h, w })), 3);
  assert.deepEqual(p.heavySpans, [[6, 8], [11, 12]]); assert.deepEqual(p.highSpans, [[9, 11]]);
  assert.equal(p.rest, 15); assert.equal(p.peak.h, 10); assert.equal(H.shiftPlan([{ h: 6, w: NaN }], 2), null);
});
test('logger CSV: good rows in, bad rows reported by line, wrong header refused', () => {
  const r = H.parseLogger('time,air_c,rh_pct,globe_c\n2027-01-10T13:00,38.2,41,44.5\n2027-01-10T14:00,,41,44\nnonsense,1,2,3\n');
  assert.equal(r.rows.length, 1); assert.deepEqual(r.bad, [3, 4]); assert.equal(r.rows[0].h, 13);
  assert.throws(() => H.parseLogger('a,b\n1,2'));
});
