// The logger page (app/logger.html) repeats prices from the team's parts list and runs its own small animation.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const file = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(file(f), 'utf8'), html = read('app/logger.html'), js = read('app/logger.js');
const H = require('../app/heat.js');

test('the prices are the ones in the parts list', () => {
  const bom = read('phase-1/hardware/bom/BOM.md'), row = n => +bom.match(new RegExp(`^\\| ${n} \\|[^|]*\\|[^|]*\\| ([\\d,]+) \\|`, 'm'))[1];
  const want = { 'Memory card and holder': row('5a') + row('5b'), 'Steel ball and black paint': row('4a') + row('4b'), 'Air and damp sensor': row('2'), 'Small computer': row('1'), 'White shield, made by hand': row('9'),
    'Battery and holder': row('6a') + row('6b'), Clock: row('7'), Box: row('8'), 'Wires and seals': row('10'), 'Thermometer in the ball': row('3'), Charger: row('6c') };
  const shown = Object.fromEntries(new Function(`return ${js.match(/PRICES = (\[\[.*?\]\]);/)[1]}`)());
  assert.deepEqual(shown, want);
  assert.ok(Math.abs(Object.values(shown).reduce((a, b) => a + b) - 2761) <= 2);   // the list rounds each row
  for (const p of ['2,761', '59,849']) { assert.ok(bom.includes(p), p); assert.ok(html.includes('₹' + p), p); }
  for (const [name, price] of [['steel ball, painted', 478], ['shield', 327], ['air sensor', 399], ['computer', 375], ['battery', 196]]) assert.ok(js.includes(`₹${price}</b>${name}'`), name);
});

test('the example reading is high heat, as the page says', () => {
  const r = new Function(`return ${js.match(/READ = (\{.*?\})/)[1]}`)(), w = H.wbgtIndoor(r.ta, H.dewPoint(r.ta, r.rh), H.standardGlobe(r.tg, r.ta, .3), .3);
  assert.equal(H.momBand(w).level, 2);
  assert.match(html, new RegExp(`id="s-air"[^>]*value="${r.ta}"`)); assert.match(html, new RegExp(`id="s-damp"[^>]*value="${r.rh}"`)); assert.match(html, new RegExp(`id="s-glow"[^>]*value="${r.tg - r.ta}"`));
});

test('the page stays small, says what is not real, and keeps to the site’s security rules', () => {
  const total = ['logger.html', 'logger.js', 'logger3d.js', 'heat.js', 'path.js'].reduce((n, f) => n + zlib.brotliCompressSync(fs.readFileSync(file('app/' + f))).length, fs.statSync(file('app/story.woff2')).size);
  assert.ok(total < 60 * 1024, `${total} bytes`);
  assert.ok(html.includes('not built yet') && html.includes('Simulated numbers'));
  assert.ok(!/<script(?![^>]*src=)/.test(html)); assert.ok(!/ on[a-z]+=/.test(html));
  assert.equal(html, require('./stamp.js')(html), 'Run: node tests/stamp.js');
});
