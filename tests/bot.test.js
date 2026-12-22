const test = require('node:test'), assert = require('node:assert'), { createHmac } = require('node:crypto');
const H = require('../app/heat.js'), W = require('../app/bot-words.js'), E = require('../app/data/bot-example.js');
globalThis.window ??= {}; require('../app/data/stations.js');
const B = require('../app/bot.js')(H, W, E, window.SIMMMER_STATIONS);

// A made-up two-day hourly forecast: t degrees all day
const forecast = t => async () => { const day = n => new Date(Date.now() + 19800e3 + n * 864e5).toISOString().slice(0, 10), time = [0, 1].flatMap(n => Array.from({ length: 24 }, (_, h) => `${day(n)}T${String(h).padStart(2, '0')}:00`)); return { ok: true, json: async () => ({ utc_offset_seconds: 19800, hourly: { time, temperature_2m: time.map(() => t), dew_point_2m: time.map(() => 20) } }) }; };
const down = async () => { throw new Error('offline'); };
function legal(m) {
  assert.ok(m.text && m.text.length <= 1024, 'text length');
  if (m.buttons) { assert.ok(m.buttons.length <= 3); assert.equal(new Set(m.buttons.map(b => b.title)).size, m.buttons.length); m.buttons.forEach(b => { assert.ok(b.title.length <= 20, b.title); assert.ok(b.id.length <= 256); }); }
  if (m.list) { assert.ok(m.list.button.length <= 20, m.list.button); assert.ok(m.list.rows.length <= 10); m.list.rows.forEach(r => { assert.ok(r.title.length <= 24, r.title); assert.ok(r.id.length <= 200); }); }
}

test('every language has every sentence', () => {
  for (const l of B.LANGS) { assert.deepEqual(Object.keys(W[l]).sort(), Object.keys(W.en).sort(), l); assert.equal(W[l].cities.length, 8); assert.equal(W[l].level.length, 3); assert.match(W[l].sick, /108/); assert.match(W[l].rest(15), /15/); }
});
test('the plan from the visitor\'s phone goes to the worker, in any language', async () => {
  const x = { v: 1, kind: 'measured', lang: 'gu', place: '23.03,72.58', date: '2026-12-23', level: 1, rest: 15, highSpans: [], cautionSpans: [[12, 17]], heavySpans: [[7, 10]] };
  for (const l of B.LANGS) {
    const own = B.ownPlan(x), ask = B.managerPlan(own, l), r = await B.reply({ id: ask.buttons[0].id }, { lang: l, role: 'b', place: 'mine', team: true, own }, down);
    legal(ask); legal(B.workerPlan(own, l)); assert.equal(r.tell, own); assert.equal(r.messages[0].text, W[l].sent); assert.ok(r.messages[1].text.includes(W[l].cities[0]));
    const ok = await B.reply({ id: B.workerPlan(own, l).buttons[0].id }, { lang: l }); assert.ok(ok.messages[0].text.includes(W[l].water));
    const calm = kind => B.workerPlan(B.ownPlan({ ...x, kind, level: 0 }), l).text;
    assert.ok(!calm('measured').includes(W[l].level[0]) && !calm('measured').includes('🟢')); assert.ok(calm('weather').includes(W[l].outdoor)); assert.ok(calm('example').includes(W[l].example) && !calm('example').includes('🟢'));
  }
  for (const bad of [null, 'x', {}, { ...x, v: 2 }, { ...x, lang: 'constructor' }, { ...x, level: 2 }, { ...x, cautionSpans: [['<b>', 3]] }, { ...x, date: '2026-99-99' }, { ...x, place: 'demo' }]) assert.equal(B.ownPlan(bad), null);
  assert.ok((await B.reply({ id: 'yes|en|b|mine|2026-12-23' }, {}, down)).messages[0].list);   // the real bot knows no such place
});
test('every button in every language leads somewhere, and fits WhatsApp\'s limits', async () => {
  const done = new Set(), todo = ['start'];
  while (todo.length) {
    const id = todo.pop(); if (done.has(id)) continue; done.add(id);
    const r = await B.reply({ id }, {}, forecast(44)); assert.ok(r.messages.length, id);
    for (const m of r.messages) { legal(m); assert.ok(!/undefined|NaN|null/.test(m.text), m.text); for (const b of [...(m.buttons || []), ...(m.list?.rows || [])]) todo.push(b.id); }
  }
  assert.ok(done.size > 8 * 30);
});
test('a place with no sensor always says so, and never shows a green light', async () => {
  for (const t of [22, 36, 48]) for (const l of B.LANGS) for (const r of ['w', 'b']) {
    const { text } = (await B.reply({ id: `plan|${l}|${r}|23.03,72.58` }, {}, forecast(t))).messages[0];
    assert.ok(text.includes(W[l].outdoor)); assert.ok(!text.includes('🟢'));
  }
});
test('the example is labelled, and matches the plan on the site', async () => {
  const { text } = (await B.reply({ id: 'plan|en|b|demo' })).messages[0];
  assert.match(text, /made up/); assert.match(text, /High heat: 12 to 2 PM/); assert.match(text, /6 to 8 AM, 10 to 11 PM/); assert.match(text, /Rest 10 minutes/);
});
test('feeling unwell gets first aid at once, whatever was being asked', async () => {
  for (const [t, l] of [['I feel dizzy', 'en'], ['मुझे चक्कर आ रहा है', 'hi'], ['મને ચક્કર આવે છે', 'gu'], ['আমার মাথা ঘুরছে', 'bn'], ['மயக்கமாக இருக்கிறது', 'ta'], ['కళ్లు తిరుగుతున్నాయి', 'te'], ['ತಲೆ ಸುತ್ತುತ್ತಿದೆ', 'kn'], ['chakkar aa raha hai', 'en']])
    assert.equal((await B.reply({ text: t })).messages[0].text, W[l].sick, t);
  assert.equal((await B.reply({ text: 'मला चक्कर येते' }, { lang: 'mr' })).messages[0].text, W.mr.sick);
  for (const l of B.LANGS) assert.equal((await B.reply({ text: W[l].ill }, { lang: l })).messages[0].text, W[l].sick, W[l].ill);
});
test('typed cities, languages and locations are understood', async () => {
  const me = { lang: 'hi', role: 'w' };
  for (const t of ['Jaipur', 'main surat mein hun', 'दिल्ली', 'Bangalore']) assert.match((await B.reply({ text: t }, me, forecast(40))).messages[0].text, /🌤️|🟠|🔴/, t);
  assert.equal((await B.reply({ text: 'નમસ્તે' })).messages[0].text, W.gu.hello);
  assert.ok((await B.reply({ text: 'hi' })).messages[0].list);
  const r = await B.reply({ lat: 26.912, lon: 75.787 }, me, forecast(40)); assert.match(r.messages[0].text, new RegExp(W.hi.here));
  assert.ok((await B.reply({ text: '' }, { lang: 'en' })).messages[0].buttons);
});
test('yes can be typed, sends to the team only for that team\'s manager, and an old message is refreshed', async () => {
  const asked = (await B.reply({ id: 'plan|en|b|demo' })).me;
  assert.equal((await B.reply({ text: 'Yes' }, asked)).messages[0].text, W.en.forward);
  assert.equal((await B.reply({ text: 'YES' }, asked)).tell, undefined);
  const own = await B.reply({ text: 'yes' }, { ...asked, place: 'demo', team: true }); assert.equal(own.messages[0].text, W.en.sent); assert.equal(own.tell.place, 'demo');
  const old = await B.reply({ id: 'yes|en|b|demo|2020-01-01' }, { place: 'demo', team: true }); assert.equal(old.tell, undefined); assert.ok(old.messages[0].buttons);
});
test('a failed forecast is admitted, and nonsense ids are ignored', async () => {
  assert.equal((await B.reply({ id: 'plan|en|w|23.03,72.58' }, {}, down)).messages[0].text, W.en.fail);
  for (const id of ['', '||||', 'plan|xx|w|demo', 'plan|en|w|1,2&x=3', 'plan|en|q|demo', '__proto__|en']) assert.ok((await B.reply({ id }, {}, down)).messages[0].list, id);
});

/* ---------- the server ---------- */
test('server: checks Meta\'s signature, answers, tells the team once, and guards the evening job', async () => {
  const env = { WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '42', WHATSAPP_APP_SECRET: 's3', WHATSAPP_VERIFY_TOKEN: 'v', CRON_SECRET: 'c', SIMMMER_MANAGER: '+91 98000 00001 en', SIMMMER_WORKERS: '919800000002 hi, 919800000003 gu' };
  const { GET, POST } = await import('../api/whatsapp.mjs'), evening = await import('../api/evening.mjs');
  const url = 'https://x.test/api/whatsapp', real = globalThis.fetch, sent = []; let refuse = null;
  globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); assert.match(u, /graph\.facebook\.com\/v[\d.]+\/42\/messages/); assert.equal(o.headers.Authorization, 'Bearer t'); sent.push(b); return b.to === refuse ? { ok: false, status: 400, json: async () => ({ error: { code: 131030 } }) } : { ok: true }; };
  let n = 0; const post = (m, key = 's3', from = '919800000001') => { const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: '42' }, messages: [{ id: m.id || 'm' + n++, from, ...m }] } }] }] }); return POST(new Request(url, { method: 'POST', body: raw, headers: { 'x-hub-signature-256': 'sha256=' + createHmac('sha256', key).update(raw).digest('hex') } })); };
  try {
    assert.equal(GET(new Request(url)).status, 503); assert.equal((await post({ type: 'text' })).status, 503);
    assert.equal((await evening.GET(new Request(url, { headers: { authorization: 'Bearer undefined' } }))).status, 401);
    Object.assign(process.env, env);
    const ok = GET(new Request(url + '?hub.mode=subscribe&hub.verify_token=v&hub.challenge=123')); assert.equal(await ok.text(), '123');
    assert.equal(GET(new Request(url + '?hub.mode=subscribe&hub.verify_token=bad&hub.challenge=123')).status, 403);
    assert.equal((await post({ type: 'text', text: { body: 'hi' } }, 'wrong')).status, 403); assert.equal(sent.length, 0);

    await post({ id: 'same', type: 'text', text: { body: 'hi' } }, 's3', '919811111111'); await post({ id: 'same', type: 'text', text: { body: 'hi' } }, 's3', '919811111111');
    assert.equal(sent.length, 1); assert.equal(sent[0].interactive.type, 'list'); sent.length = 0;

    assert.equal((await evening.GET(new Request(url))).status, 401);
    const e = await evening.GET(new Request(url, { headers: { authorization: 'Bearer c' } })); assert.deepEqual(await e.json(), { sent: true });
    assert.equal(sent[0].to, '919800000001'); const yes = sent[0].interactive.action.buttons[0].reply.id; sent.length = 0;

    await post({ type: 'interactive', interactive: { button_reply: { id: yes } } }, 's3', '919811111111');
    assert.deepEqual(sent.map(x => x.to), ['919811111111', '919811111111'], 'a stranger cannot message the team'); sent.length = 0;
    refuse = '919800000003'; await post({ type: 'button', button: { payload: yes } }); assert.equal(sent.at(-2).text.body, W.en.forward); sent.length = 0; refuse = null;
    await post({ type: 'button', button: { payload: yes } }); await post({ type: 'button', button: { payload: yes } });
    assert.deepEqual(sent.filter(x => x.to !== '919800000001').map(x => x.to), ['919800000002', '919800000003']);
    assert.match(sent[0].interactive.body.text, /तेज़ गर्मी/); assert.match(sent[1].interactive.body.text, /વધુ ગરમી/); assert.equal(sent[2].text.body, W.en.sent); sent.length = 0;

    process.env.SIMMMER_TEMPLATES = 'on'; await evening.GET(new Request(url, { headers: { authorization: 'Bearer c' } }));
    const t = sent[0].template; assert.equal(t.name, 'simmmer_manager'); assert.equal(t.components[0].parameters.length, 5); assert.equal(t.components[1].parameters[0].payload, yes); assert.match(t.components[0].parameters[2].text, /made up/);
    for (const p of t.components[0].parameters) assert.ok(p.text && !/[\n\t]| {5}/.test(p.text));
  } finally { globalThis.fetch = real; for (const k of [...Object.keys(env), 'SIMMMER_TEMPLATES']) delete process.env[k]; }
});
