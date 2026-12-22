// The story (app/story.js) carries a small copy of the example so it stays light on slow connections.
// These tests rebuild that copy from the planner's own data, so the two pages can't drift apart.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const app = f => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const H = require('../app/heat.js'), story = app('story.js'), html = app('story.html');
const win = {}; new Function('window', app('data/demo.js'))(win); const D = win.SIMMMER_DEMO;
const planner = app('app.js'), grab = re => planner.match(re)[0];
const { simulatedLogger, readings } = new Function('D', 'H', `${grab(/const rnd = .*/)}\n${grab(/const bump = .*/)}\n${grab(/function simulatedLogger[\s\S]*?\n}/)}\n${grab(/const readings = .*/)}\nreturn { simulatedLogger, readings };`)(D, H);
const V = 0.3, TODAY = 37, HOURS = Array.from({ length: 17 }, (_, i) => i + 6), [ft, ftd] = D.f[1];
const city = i => H.wbgtIndoor(ft[i], Math.min(ftd[i], ft[i]), ft[i], V);

test('the stars are the planner’s example kitchen, day by day', () => {
  const gaps = story.match(/GAPS = '([0-9a-z]+)'/)[1];
  assert.equal(gaps.length, 21 * 17 * 2);
  for (let d = 0; d < 21; d++) HOURS.forEach((h, k) => {
    const i = (TODAY - 20 + d) * 24 + h, r = simulatedLogger(i);
    const gap = H.wbgtIndoor(r.ta, r.td, H.standardGlobe(r.tg, r.ta, V), V) - city(i);
    const shown = (parseInt(gaps.substr((d * 17 + k) * 2, 2), 36) - 25) / 10;
    assert.ok(Math.abs(shown - gap) < 0.051, `day ${d}, hour ${h}: ${shown} against ${gap}`);
  });
});

test('tomorrow in the story is tomorrow in the planner', () => {
  const rows = []; for (let i = (TODAY - 20) * 24; i < (TODAY + 1) * 24; i++) { const r = simulatedLogger(i); if (r && ft[i] != null && ftd[i] != null) rows.push(readings(r, ft[i], ftd[i], V)); }
  const site = H.learnSite(rows), told = new Function(`return ${story.match(/TOMORROW = (\{.*?\});/)[1]}`)();
  const kitchen = HOURS.map(h => { const i = (TODAY + 1) * 24 + h; return H.siteWbgt(ft[i], ftd[i], h, site, V); });
  kitchen.forEach((w, k) => assert.ok(Math.abs(w - told.kitchen[k]) < 0.051));
  HOURS.forEach((h, k) => assert.ok(Math.abs(city((TODAY + 1) * 24 + h) - told.city[k]) < 0.051));
  const plan = H.shiftPlan(HOURS.map((h, k) => ({ h, w: kitchen[k] })), 3);
  assert.deepEqual(plan.highSpans, [[12, 14]]); assert.deepEqual(plan.heavySpans, [[6, 8], [22, 23]]); assert.equal(plan.rest, 10);
  for (const line of ['high heat 12 to 2 PM.', 'Heaviest work 6 to 8 AM', 'or after 10 PM.', 'Rest 10 minutes every hour']) assert.ok(html.includes(line), line);
});

test('the test results in the story match the evidence', () => {
  const e = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'research', 'results_46_stations.json'), 'utf8')), L = e.lead[1], x = e.danger[1];
  const map = JSON.parse(story.match(/MAP = (\[\[.*?\]\])/)[1]);
  assert.equal(map.length, e.stations); assert.equal(map.filter(m => m[2]).length, e.better);
  assert.equal(L.m0.toFixed(1), '2.3'); assert.equal(L.m2.toFixed(1), '2.0');
  assert.equal(Math.round(x.m0[1] * 10), 3); assert.equal(Math.round(x.m2[1] * 10), 2);
  assert.equal(Math.round(x.m0[0] * 10), 7); assert.equal(Math.round(x.m2[0] * 10), 7);
});

test('the page stays small and keeps to the site’s security rules', () => {
  const zlib = require('node:zlib'), size = b => zlib.brotliCompressSync(b).length;
  const total = [html, story, app('heat.js'), app('story-sw.js')].reduce((sum, text) => sum + size(Buffer.from(text)), fs.statSync(path.join(__dirname, '..', 'app', 'story.woff2')).size);
  assert.ok(total < 50 * 1024, `${total} bytes`);
  assert.ok(!/<script(?![^>]*src=)/.test(html)); assert.ok(!/ on[a-z]+=/.test(html));
});

test('browsers that saved the story will fetch changed files', () => {
  assert.equal(html, require('./stamp_story.js')(html), 'Run: node tests/stamp_story.js');
  for (const file of ['story.js', 'heat.js', 'story.woff2']) assert.match(html, new RegExp(`"${file}\\?v=[0-9a-f]{8}"`));
});
