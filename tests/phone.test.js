const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const H = require('../app/heat.js');
const P = require('../app/phone.js')(H);
const app = f => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) <= e, `${a} against ${b}`);
const day = (t, td) => Array.from({ length: 24 }, (_, h) => ({ h, t: t(h), td }));
const curve = h => 30 + 6 * Math.cos((h - 15) * Math.PI / 12);

test('the weather is read in the clock of the place, and tomorrow is the next date there', () => {
  const time = []; for (const d of ['22', '23', '24']) for (let h = 0; h < 24; h++) time.push(`2026-12-${d}T${String(h).padStart(2, '0')}:00`);
  const j = { utc_offset_seconds: 19800, hourly: { time, temperature_2m: time.map((_, i) => i), dew_point_2m: time.map(() => 10) } };
  const w = P.readWeather(j, Date.UTC(2026, 11, 22, 17, 45));   // 23:15 in India
  assert.equal(w.now.h, 23); assert.equal(w.now.date, '2026-12-22'); assert.equal(w.date, '2026-12-23'); assert.equal(w.hours.length, 24); assert.equal(w.hours[0].t, 24);
  const late = P.readWeather(j, Date.UTC(2026, 11, 22, 18, 10));  // 23:40, nearest hour is midnight
  assert.equal(late.now.date, '2026-12-23'); assert.equal(late.date, '2026-12-23');
});

test('readings: units, commas, blanks and mistakes', () => {
  assert.deepEqual(P.checkReading({ air: '34,5', rh: '', ball: '' }, 'C'), { air: 34.5, rh: null, ball: null });
  near(P.checkReading({ air: '95', rh: '40' }, 'F').air, 35);
  assert.match(P.checkReading({ air: '95' }, 'C').error, /°F/);
  for (const raw of [{}, { air: 'hot' }, { air: '30', rh: '0' }, { air: '30', rh: '101' }, { air: '30', ball: '12' }]) assert.ok(P.checkReading(raw, 'C').error);
});

test('a room that matches the weather gets the plain forecast', () => {
  const hours = day(curve, 20), r = { h: 15, air: 36, rh: H.relHumidity(36, 20), ball: 36, t: 36, td: 20 };
  P.forecastRoom([r], hours).hours.forEach(x => near(x.w, x.out, 1e-6));
});

test('a hotter room stays hotter tomorrow, and only hours near a reading count as covered', () => {
  const f = P.forecastRoom([{ h: 13, air: curve(13) + 6, rh: 45, ball: null, t: curve(13), td: 20 }], day(curve, 20));
  assert.equal(f.steady, false); near(f.gap, 6, 1e-9);
  assert.ok(f.hours.every(x => x.w > x.out + 2));
  assert.deepEqual(f.hours.filter(x => x.near).map(x => x.h), [10, 11, 12, 13, 14, 15, 16]);
  near(f.hours[13].w, P.scoreNow({ air: curve(13) + 6, rh: 45, ball: null, td: 20 }), 1e-6);
  const night = P.forecastRoom([{ h: 23, air: 34, rh: 45, ball: null, t: 30, td: 20 }], day(curve, 20));
  assert.ok(night.hours[1].near && !night.hours[5].near);
});

test('a black ball raises the score, and a missing one never lowers it', () => {
  const r = { h: 13, air: 36, rh: 45, t: 32, td: 20 }, h = day(() => 32, 20);
  assert.ok(P.forecastRoom([{ ...r, ball: 44 }], h).hours[13].w > P.forecastRoom([{ ...r, ball: null }], h).hours[13].w + 1);
});

test('a heated or cooled room is held at its reading instead of following the weather', () => {
  const winter = P.forecastRoom([{ h: 21, air: 22, rh: 40, ball: null, t: 1, td: -3 }], day(h => 2 + h / 3, -3));
  assert.equal(winter.steady, true); near(winter.hours[0].w, winter.hours[23].w, 1e-9); assert.ok(winter.hours[14].w < 22);
  assert.equal(P.forecastRoom([{ h: 15, air: 24, rh: 50, ball: null, t: 40, td: 20 }], day(curve, 20)).steady, true);
});

test('yesterday\'s forecast is found only for the same place, day and hour', () => {
  const saved = [{ spot: '23.03,72.58', date: '2026-12-23', w: { 13: 30.2 } }];
  assert.equal(P.lookBack(saved, '23.03,72.58', '2026-12-23', 13), 30.2);
  assert.equal(P.lookBack(saved, '23.03,72.58', '2026-12-23', 14), null); assert.equal(P.lookBack(saved, '19.08,72.88', '2026-12-23', 13), null);
});

test('movement: still, steady and strong, and too little data', () => {
  const rec = (amp, n = 1800) => Array.from({ length: n }, (_, i) => ({ t: i * 1000 / 60, g: 1 + amp * Math.sin(i / 5) }));
  near(P.movement(rec(0)), 0, 1e-9); near(P.movement(rec(0.3)), 300 * 2 / Math.PI, 5);
  assert.deepEqual([0, 0.3, 1].map(a => P.workOf(P.movement(rec(a)))), ['light', 'moderate', 'heavy']);
  assert.equal(P.movement(rec(0.3, 200)), null); assert.equal(P.movement([]), null);
  assert.equal(P.harder('heavy', 'light'), 'heavy'); assert.equal(P.harder('light', 'moderate'), 'moderate');
});

test('the hot day is the planner\'s real forecast for 9 May 2026, and it brings a warning', () => {
  const w = {}; new Function('window', app('data/demo.js'))(w); const D = w.SIMMMER_DEMO, i = 38 * 24;
  assert.ok(D.start.startsWith('2026-04-01')); assert.deepEqual(P.HOT.t, D.f[1][0].slice(i, i + 24)); assert.deepEqual(P.HOT.td, D.f[1][1].slice(i, i + 24));
  const hours = P.HOT.t.map((t, h) => ({ h, t, td: P.HOT.td[h] })), n = hours[13], air = n.t + 6;
  const f = P.forecastRoom([{ h: 13, air, rh: H.relHumidity(air, n.td + 3), ball: air + 6, t: n.t, td: n.td }], hours);
  assert.equal(P.planFor(f.hours, 8, 20).level, 2);
});

test('the demo chat gets a plan it can turn into a message in every language', () => {
  const w = {}; for (const f of ['data/stations.js', 'data/bot-example.js']) new Function('window', app(f))(w);
  const B = require('../app/bot.js')(H, require('../app/bot-words.js'), w.SIMMMER_BOT_EXAMPLE, w.SIMMMER_STATIONS);
  const hours = P.HOT.t.map((t, h) => ({ h, w: H.wbgtIndoor(t, P.HOT.td[h], t, 0.3) }));
  const plan = JSON.parse(JSON.stringify(P.handOver(P.planFor(hours, 8, 20), { kind: 'weather', lang: 'gu', place: P.HOT.spot, date: P.HOT.date, text: 'x' })));
  for (const l of B.LANGS) for (const line of Object.values(B.lines(plan, l))) assert.ok(typeof line === 'string' && !/undefined|NaN/.test(line), l);
});

test('Bluetooth bytes', () => {
  const v = (...b) => new DataView(Uint8Array.from(b).buffer);
  assert.equal(P.essTemp(v(0x7a, 0x0d)), 34.5); assert.equal(P.essTemp(v(0x0c, 0xfe)), -5); assert.equal(P.essTemp(v(0x00, 0x80)), null);
  assert.equal(P.essHum(v(0x7c, 0x15)), 55); assert.equal(P.essHum(v(0xff, 0xff)), null);
  assert.deepEqual(P.xiaomi(v(0x7a, 0x0d, 55, 0xb8, 0x0b)), { air: 34.5, rh: 55 });
});

test('the page keeps to the site\'s security rules and never shows a phone-made room temperature', () => {
  const html = app('phone.html');
  assert.ok(!/<script(?![^>]*src=)/.test(html)); assert.ok(!/ on[a-z]+=/.test(html));
  const headers = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8')).headers[0].headers;
  assert.ok(headers.find(x => x.key === 'Content-Security-Policy').value.includes('https://previous-runs-api.open-meteo.com'));
  assert.ok(!headers.some(x => x.key === 'Permissions-Policy'), 'location, motion and Bluetooth must stay allowed');
  for (const id of new Set([...app('phone.js').matchAll(/\$\('(\w+)'\)/g)].map(m => m[1]))) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(!/getBattery|AmbientLight/.test(app('phone.js')));
});
