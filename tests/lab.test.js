// The simulator lab (app/lab.html) must tell the same story as the rest of the site, and its made-up places must stay believable.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const file = f => path.join(__dirname, '..', 'app', f), read = f => fs.readFileSync(file(f), 'utf8'), html = read('lab.html');
const H = require('../app/heat.js'), M = require('../app/lab-model.js'), P = require('../app/lab-places.js'), SHOP = require('../app/data/shop.js'), Season = require('../app/season.js'), KITCHEN = require('../app/data/bot-example.js');
const place = id => P.find(p => p.id === id), hottest = (hours, list) => Math.max(...hours.filter(x => list.includes(x.h)).map(x => x.w));

test('Kiran Garments is the same business as on Home', () => {
  const p = place('garment'), { hours, plan } = M.build(p);
  assert.deepEqual([p.name, p.boss, ...p.open, ...p.usual], [SHOP.name, SHOP.manager, SHOP.from, SHOP.to, ...SHOP.heavyWas]);
  const home = hours.map(({ h }) => ({ h, w: H.siteWbgt(SHOP.t[h], SHOP.td[h], h, SHOP.site, .3) })), q = H.shiftPlan(home, 3);
  hours.forEach((x, i) => assert.ok(Math.abs(x.w - home[i].w) < .01, `${x.h}: ${x.w} against ${home[i].w}`));
  for (const k of ['highSpans', 'cautionSpans', 'heavySpans', 'rest']) assert.deepEqual(plan[k], q[k]);
  assert.equal(hottest(hours, [12, 13, 14]).toFixed(1), '32.9'); assert.equal(hottest(hours, plan.heavy).toFixed(1), '28.9');
});

test('the kitchen is the same kitchen as in the story, the planner and the chat', () => {
  for (const x of M.build(place('kitchen')).hours) assert.ok(Math.abs(KITCHEN.w[x.h] - x.w) < .02, `${x.h}: ${x.w} against ${KITCHEN.w[x.h]}`);
});

test('every place has a room, a still picture and a believable day', () => {
  const rooms = [...read('rooms.js').matchAll(/^ {2}(\w+)\(D\) \{/gm)].map(m => m[1]);
  assert.deepEqual([...rooms].sort(), P.map(p => p.id).sort());
  for (const p of P) {
    assert.ok(fs.existsSync(file(`lab/${p.id}.webp`)), p.id); assert.ok(p.usual[0] >= p.open[0] && p.usual[1] <= p.open[1] && p.usual[1] - p.usual[0] === M.HEAVY, p.id); assert.ok(p.real.url.startsWith('https://'), p.id);
    const day = []; for (let h = p.open[0]; h <= p.open[1]; h++) day.push(M.reading(p, 12, h).w); const top = Math.max(...day);
    assert.ok(top > 26 && top < 41, `${p.id} ${top}`); if (p.real.low) assert.ok(top >= p.real.low && top <= p.real.high, `${p.id}: ${top} is outside ${p.real.low} to ${p.real.high}`);
  }
});

test('every place has a believable monsoon and winter day, and new advice says that it is new', () => {
  for (const p of P) for (const name of ['summer', 'monsoon', 'winter']) {
    const { hours, alerts } = M.season(p, name); assert.equal(hours.length, p.open[1] - p.open[0]);
    for (const x of hours) { for (const k of ['ta', 'td', 'w', 'out', 'city']) assert.ok(Number.isFinite(x[k]), `${p.id} ${name} ${x.h} ${k}`); assert.ok(x.td <= x.ta && x.w > 5 && x.w < 38, `${p.id} ${name} ${x.h}: ${x.w}`); }
    for (const a of alerts) { assert.equal(a.tag, a.isNew ? Season.TAG : ''); assert.ok(a.title && a.text); for (const [from, to] of a.spans) assert.ok(from >= p.open[0] && to <= p.open[1] && from < to, `${p.id} ${name} ${a.kind}`); }
    if (!p.outdoor) assert.ok(!alerts.some(a => /rain|thunder|fog/.test(a.kind)), `${p.id} has a roof`);
    if (name === 'summer') assert.deepEqual(hours.map(x => x.w), M.build(p).hours.map(x => x.w));
  }
  const kinds = (id, name) => M.season(place(id), name).alerts.map(a => a.kind);
  assert.deepEqual(kinds('construction', 'monsoon'), ['thunder', 'rain']); assert.deepEqual(kinds('construction', 'winter'), ['cold', 'fog']);
  assert.deepEqual(kinds('kitchen', 'monsoon'), ['sticky']); assert.deepEqual(kinds('kitchen', 'winter'), ['cold']); assert.deepEqual(kinds('glass', 'winter'), []);
  assert.ok(read('lab.js').includes('Y.alerts.find(a => a.isNew).tag'));
});

test('the page stays small, says what is made up, and keeps to the site’s security rules', () => {
  const files = ['lab.html', 'lab.js', 'lab-places.js', 'lab-model.js', 'rooms.js', 'room3d.js', 'heat.js', 'path.js', 'data/lab-weather.js', 'data/shop.js', 'season.js', 'whatsapp-logo.svg'];
  const total = files.reduce((n, f) => n + zlib.brotliCompressSync(fs.readFileSync(file(f))).length, fs.statSync(file('story.woff2')).size);
  assert.ok(total < 80 * 1024, `${total} bytes`); assert.ok(html.includes('The workplace, the people and the readings are made up')); assert.ok(html.includes('the monsoon and the winter day are made up too'));
  assert.ok(!/<script(?![^>]*src=)/.test(html)); assert.ok(!/ on[a-z]+=/.test(html));
  assert.equal(html, require('./stamp.js')(html), 'Run: node tests/stamp.js');
});
