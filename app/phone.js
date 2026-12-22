/* Your phone as a Simmmer device (phone.html).
 * A phone has no room thermometer, so the page never shows a room temperature that it did not get from the
 * person or from a Bluetooth sensor. What the phone adds: place, live weather, movement, voice and memory.
 * Everything entered stays in this browser. Only a place rounded to about 1 km goes to Open-Meteo. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f; else { r.SimmmerPhone = f(r.Heat); if (r.document?.getElementById('phone')) r.SimmmerPhone.start(); } })(typeof self !== 'undefined' ? self : this, function (H) {
  'use strict';
  const AIR = 0.3, HEAVY = 3;                 // same air movement and heavy hours as the Try it page
  const NEAR = 3;                             // an hour counts as covered when a reading was taken within 3 hours of it
  const WARMER = 12, COOLER = -4;             // past these gaps we treat the room as heated or cooled (our own rule of thumb)
  const WORK = { light: 233, moderate: 349, heavy: 465 }, ORDER = ['light', 'moderate', 'heavy'];
  // A real hot day for the made-up kitchen, so a visitor in winter can see a warning: Open-Meteo's forecast for
  // Ahmedabad, 9 May 2026, one day ahead. Copied from data/demo.js, day 38; tests/phone.test.js compares them.
  const HOT = { date: '2026-05-09', name: 'Ahmedabad', spot: '23.03,72.58', t: [31.6,30.7,29.9,29,28.4,27.5,27.1,28.1,30.5,33.1,35.9,38.3,40.6,42.3,43.3,43.6,43.3,42.9,41.6,39.2,37.2,36.1,34.8,33.1], td: [12.4,15.2,16.7,18.2,19.6,20,20.9,21.4,20.7,19.9,19.3,19.2,16.7,14.7,12,11.3,11,8.6,7.6,8.8,10.5,11,11.2,14.2] };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

  /* ---------- weather ---------- */
  // Open-Meteo answers in the place's own clock time. now = the nearest full hour there.
  function readWeather(j, nowMs) {
    const at = ms => new Date(ms + (j.utc_offset_seconds || 0) * 1000).toISOString(), now = at(nowMs + 18e5).slice(0, 13), tomorrow = at(nowMs + 864e5).slice(0, 10);
    const all = j.hourly.time.map((t, i) => ({ date: t.slice(0, 10), h: +t.slice(11, 13), t: j.hourly.temperature_2m[i], td: j.hourly.dew_point_2m[i] })).filter(x => x.t != null && x.td != null);
    return { now: all.find(x => `${x.date}T${String(x.h).padStart(2, '0')}` === now) || null, date: tomorrow, hours: all.filter(x => x.date === tomorrow), got: nowMs };
  }

  /* ---------- one reading ---------- */
  const toC = (v, unit) => unit === 'F' ? (v - 32) * 5 / 9 : v;
  // Returns { air, rh, ball } in deg C and percent, with null for what was not measured, or { error, field }.
  function checkReading(raw, unit) {
    const num = s => { const t = String(s ?? '').trim().replace(',', '.'); return t === '' ? null : Number(t); };
    let air = num(raw.air), rh = num(raw.rh), ball = num(raw.ball);
    if (air === null) return { error: 'Type the temperature your thermometer shows.', field: 'air' };
    if (Number.isNaN(air)) return { error: 'The temperature must be a number, such as 34.5.', field: 'air' };
    const asC = toC(air, unit);
    if (unit !== 'F' && air > 60 && air < 140) return { error: `${air} °C is too hot for a room. If your thermometer shows °F, change the unit.`, field: 'air' };
    if (asC < -10 || asC > 60) return { error: 'That is outside what a room can be. Check the number and the unit.', field: 'air' };
    if (rh !== null && !(rh >= 1 && rh <= 100)) return { error: 'Humidity must be between 1 and 100.', field: 'rh' };
    if (ball !== null) {
      ball = toC(ball, unit);
      if (!(ball >= asC - 5 && ball <= asC + 50)) return { error: 'The black ball should read close to the room or hotter. Check that number.', field: 'ball' };
    }
    return { air: asC, rh, ball };
  }

  /* ---------- the plan for tomorrow ---------- */
  // readings: [{ h, air, rh, ball, t, td }], t and td being the outdoor air and dew point at that hour.
  function forecastRoom(readings, hours) {
    const rows = readings.map(r => {
      const td = r.rh == null ? NaN : H.dewPoint(r.air, r.rh);
      return { h: r.h, td, air: r.air, d: { ta: r.air - r.t, td: td - r.td, g: r.ball == null ? NaN : H.standardGlobe(r.ball, r.air, AIR) - r.air } };
    });
    const gap = mean(rows.map(r => r.d.ta)), steady = gap > WARMER || gap < COOLER, site = H.learnSite(rows), wet = rows.map(r => r.td).filter(Number.isFinite);
    return {
      gap, steady, hours: hours.map(x => {
        // A heated or cooled room does not follow the weather, so it is held at what was measured.
        const ta = steady ? mean(rows.map(r => r.air)) : x.t + site.ta[x.h], td = Math.min(ta, steady && wet.length ? mean(wet) : x.td + site.td[x.h]);
        const off = Math.min(...rows.map(r => { const d = Math.abs(r.h - x.h); return Math.min(d, 24 - d); }));
        return { h: x.h, w: H.wbgtIndoor(ta, td, ta + site.g[x.h], AIR), out: H.wbgtIndoor(x.t, Math.min(x.td, x.t), x.t, AIR), near: off <= NEAR };
      })
    };
  }
  const scoreNow = r => { const td = r.rh == null ? Math.min(r.td, r.air) : H.dewPoint(r.air, r.rh); return H.wbgtIndoor(r.air, td, r.ball == null ? r.air : H.standardGlobe(r.ball, r.air, AIR), AIR); };
  const planFor = (hours, from, to) => H.shiftPlan(hours.filter(x => x.h >= from && x.h < to), HEAVY);
  // What the demo chat needs, in the shapes bot.js uses.
  const handOver = (p, more) => ({ v: 1, ...more, level: p.level, rest: p.rest, highSpans: p.highSpans, cautionSpans: p.cautionSpans, heavySpans: p.heavySpans });
  // "Yesterday we expected": what was forecast for this place and hour, if this phone saved one.
  const lookBack = (saved, spot, date, h) => { const w = saved.find(s => s.spot === spot && s.date === date)?.w[h]; return Number.isFinite(w) ? w : null; };

  /* ---------- movement ----------
   * Mean amplitude deviation over 6-second blocks. 91 and 414 mg match 3 and 6 MET for walking and running with a
   * sensor on the hip (Vaha-Ypya et al. 2015, PLoS One, 29 adults). Not tested for kitchen or workshop work, and a
   * pocket can't feel busy arms, so the result may raise the person's own choice and never lowers it. */
  function movement(samples) {   // [{ t: ms, g: size of the acceleration in g }]
    const blocks = new Map(); if (!samples.length) return null;
    for (const s of samples) { const k = Math.floor((s.t - samples[0].t) / 6000); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(s.g); }
    const full = [...blocks.values()].filter(b => b.length >= 60);   // at least 10 a second
    if (full.length < 3) return null;
    return mean(full.map(b => { const m = mean(b); return 1000 * mean(b.map(x => Math.abs(x - m))); }));
  }
  const workOf = mg => mg >= 414 ? 'heavy' : mg >= 91 ? 'moderate' : 'light';
  const harder = (a, b) => ORDER[Math.max(ORDER.indexOf(a), ORDER.indexOf(b))];

  /* ---------- Bluetooth ---------- */
  // Standard Environmental Sensing service: temperature int16 and humidity uint16, both in hundredths.
  const essTemp = v => { const x = v.getInt16(0, true); return x === -32768 ? null : x / 100; };
  const essHum = v => { const x = v.getUint16(0, true); return x > 10000 ? null : x / 100; };
  // Xiaomi LYWSD03MMC room meter: int16 hundredths of a degree, then one byte of humidity.
  const XIAOMI = 'ebe0ccb0-7a0a-4b0c-8a1a-6ff2997da3a6', XIAOMI_DATA = 'ebe0ccc1-7a0a-4b0c-8a1a-6ff2997da3a6';
  const xiaomi = v => ({ air: v.getInt16(0, true) / 100, rh: v.getUint8(2) });

  /* ================= the page ================= */
  function start() {
    const $ = id => document.getElementById(id), root = $('phone'), ST = window.SIMMMER_STATIONS, SORTED = [...ST].sort((a, b) => a.name.localeCompare(b.name));
    const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..800&display=swap'; document.head.append(fl);
    const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('simmmer.phone.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('simmmer.phone.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
    const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const clock = h => `${(h + 11) % 12 + 1} ${h % 24 < 12 ? 'AM' : 'PM'}`, span = ([a, b]) => a % 24 < 12 === b % 24 < 12 ? `${(a + 11) % 12 + 1} to ${clock(b)}` : `${clock(a)} to ${clock(b)}`;
    const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
    const S = { spot: null, name: '', wx: null, reading: null, example: false, outside: false, work: 'moderate', moved: null, feel: 'ok', from: 8, to: 20, unit: 'C', ...store.get('set', {}) };
    const deg = c => S.unit === 'F' ? `${Math.round(c * 9 / 5 + 32)} °F` : `${c.toFixed(1)} °C`;
    const gapText = c => `${c >= 0 ? '+' : '−'}${Math.abs(S.unit === 'F' ? c * 9 / 5 : c).toFixed(S.unit === 'F' ? 0 : 1)}°`;
    const remember = () => store.set('set', { work: S.work, from: S.from, to: S.to, unit: S.unit });
    const say = (id, text, bad) => { $(id).textContent = text; $(id).classList.toggle('bad', !!bad); };

    function go(n) {
      if (n < 4 && S.kept) { Object.assign(S, S.kept); S.kept = null; }   // leave the hot day, back to today's weather
      document.body.classList.toggle('going', n > 1);
      document.querySelectorAll('[data-step-box]').forEach(b => { b.hidden = +b.dataset.stepBox !== n; });
      document.querySelectorAll('#dots li').forEach((d, i) => { d.classList.toggle('done', i + 1 < n); if (i + 1 === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
      const head = document.querySelector(`[data-step-box="${n}"] h2`); head.focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
    }

    /* ---------- 1. place ---------- */
    let asked = 0;
    async function weather() {
      const me = ++asked, [lat, lon] = S.spot.split(',');
      const r = await fetch(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,dew_point_2m&forecast_days=4&timezone=auto`, { signal: AbortSignal.timeout?.(12000) });
      if (!r.ok) throw new Error('status ' + r.status);
      const wx = readWeather(await r.json(), Date.now());
      if (me !== asked) return false;
      if (!wx.now || !wx.hours.length) throw new Error('no hours');
      S.wx = wx; return true;
    }
    async function setPlace(lat, lon, name) {
      S.spot = `${(+lat).toFixed(2)},${(+lon).toFixed(2)}`; S.name = name; say('placeMsg', 'Getting the weather there…');
      try {
        if (!await weather()) return;
        say('placeMsg', ''); $('outNow').textContent = deg(S.wx.now.t); $('outWhere').textContent = `${name}, ${clock(S.wx.now.h)}`; go(2);
      } catch { say('placeMsg', 'The weather service could not be reached. Check the internet connection and try again.', true); }
    }
    function locate() {
      const no = t => say('placeMsg', t + ' You can choose a city below instead.', true);
      if (!navigator.geolocation) return no('This browser cannot share a location.');
      say('placeMsg', 'Your phone will ask for permission…');
      navigator.geolocation.getCurrentPosition(p => setPlace(p.coords.latitude, p.coords.longitude, 'Your place'), e => no(e.code === 1 ? 'Location is switched off for this page.' : 'Your phone could not find its location.'), { timeout: 15000, maximumAge: 6e5 });
    }
    $('locate').addEventListener('click', locate);

    /* The first question: may Simmmer use this phone? "Try now" on the site links to phone.html#start. */
    const ask = $('ask'), touch = matchMedia('(pointer: coarse)').matches;
    $('askPhone').hidden = !touch; $('askScreen').hidden = touch; if (!touch) ask.setAttribute('aria-labelledby', 'askS');
    const open = () => { if (location.hash === '#start' && !ask.open) { go(1); ask.showModal(); } };
    ask.addEventListener('close', () => { if (location.hash === '#start') history.replaceState(null, '', location.pathname); });   // so "Try now" can open it again
    async function allow(motion) {
      ask.close(); const D = window.DeviceMotionEvent;
      // Movement first: iPhones only accept that question straight after a tap. A "no" is fine, step 3 has buttons.
      if (motion && D?.requestPermission) { say('placeMsg', 'Your phone will ask for permission…'); try { await D.requestPermission(); } catch { /* asked again in step 3 */ } }
      locate();
    }
    $('askYes').addEventListener('click', () => allow(true));
    $('askHere').addEventListener('click', () => allow(false));
    document.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', () => { ask.close(); say('placeMsg', 'No problem. Choose a city and carry on.'); $('city').focus(); }));
    addEventListener('hashchange', open);
    $('city').insertAdjacentHTML('beforeend', SORTED.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join(''));
    $('cityGo').addEventListener('click', () => { const s = ST.find(x => x.id === $('city').value); if (s) setPlace(s.lat, s.lon, s.name); else say('placeMsg', 'Choose a city first.', true); });

    /* ---------- 2. the room ---------- */
    const setUnit = u => { S.unit = u; document.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === u)); document.querySelectorAll('.u').forEach(x => { x.textContent = '°' + u; }); if (S.wx) $('outNow').textContent = deg(S.wx.now.t); remember(); };
    document.querySelectorAll('[data-unit]').forEach(b => b.addEventListener('click', () => setUnit(b.dataset.unit)));
    const useReading = (r, example, from) => { S.reading = { ...r, from }; S.example = example; S.outside = from === 'nothing'; say('roomMsg', ''); go(3); };
    $('roomForm').addEventListener('submit', e => {
      e.preventDefault();
      const r = checkReading({ air: $('air').value, rh: $('rh').value, ball: $('ball').value }, S.unit);
      ['air', 'rh', 'ball'].forEach(k => $(k).toggleAttribute('aria-invalid', r.field === k));
      if (r.error) { say('roomMsg', r.error, true); $(r.field).focus(); return; }
      useReading(r, false, $('roomForm').dataset.from || 'your thermometer');
    });
    $('roomForm').addEventListener('input', () => { delete $('roomForm').dataset.from; });
    const stove = () => {
      const n = S.wx.now, air = n.t + 6;   // a made-up stove line: 6 degrees over the weather, damper air, a ball 6 degrees over the air
      return { air, rh: Math.round(H.relHumidity(air, Math.min(n.td + 3, air))), ball: air + 6 };
    };
    $('example').addEventListener('click', () => useReading(stove(), true, 'made-up example'));
    $('noMeter').addEventListener('click', () => useReading({ air: S.wx.now.t, rh: Math.min(100, H.relHumidity(S.wx.now.t, S.wx.now.td)), ball: null }, false, 'nothing'));
    $('hotDay').addEventListener('click', () => {
      S.kept = { wx: S.wx, name: S.name, spot: S.spot };
      const hours = HOT.t.map((t, h) => ({ date: HOT.date, h, t, td: HOT.td[h] }));
      Object.assign(S, { wx: { now: hours[13], date: HOT.date, hours, got: Date.now() }, name: HOT.name, spot: HOT.spot });
      S.reading = { ...stove(), from: 'made-up example' }; finish();
    });
    $('bt').hidden = !navigator.bluetooth; $('btNo').hidden = !!navigator.bluetooth;
    $('bt').addEventListener('click', async () => {
      let dev;
      try {
        dev = await navigator.bluetooth.requestDevice({ filters: [{ services: ['environmental_sensing'] }, { name: 'LYWSD03MMC' }], optionalServices: [XIAOMI] });
        say('roomMsg', `Connecting to ${dev.name || 'the sensor'}…`);
        const gatt = await dev.gatt.connect(); let got;
        try {
          const s = await gatt.getPrimaryService('environmental_sensing');
          const read = async (c, f) => { try { return f(await (await s.getCharacteristic(c)).readValue()); } catch { return null; } };
          got = { air: await read('temperature', essTemp), rh: await read('humidity', essHum) };
        } catch {
          const c = await (await gatt.getPrimaryService(XIAOMI)).getCharacteristic(XIAOMI_DATA);
          got = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('quiet')), 15000); c.addEventListener('characteristicvaluechanged', e => { clearTimeout(t); ok(xiaomi(e.target.value)); }); c.startNotifications().catch(no); });
        }
        if (got.air == null) throw new Error('no temperature');
        $('air').value = (S.unit === 'F' ? got.air * 9 / 5 + 32 : got.air).toFixed(1); $('rh').value = got.rh == null ? '' : Math.round(got.rh);
        $('roomForm').dataset.from = 'your Bluetooth sensor'; say('roomMsg', 'Reading received. Check it, then press Next.');
      } catch (e) {
        say('roomMsg', e.name === 'NotFoundError' ? 'No sensor was chosen. You can type the numbers instead.' : 'The sensor did not send a temperature. You can type the numbers instead.', e.name !== 'NotFoundError');
      } finally { try { dev?.gatt.disconnect(); } catch { /* already gone */ } }
    });

    /* ---------- 3. work and feeling ---------- */
    const press = (attr, v) => document.querySelectorAll(`[data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === v));
    document.querySelectorAll('[data-work]').forEach(b => b.addEventListener('click', () => { S.work = b.dataset.work; S.moved = null; press('work', S.work); remember(); }));
    document.querySelectorAll('[data-feel]').forEach(b => b.addEventListener('click', () => { S.feel = b.dataset.feel; press('feel', S.feel); $('aid').hidden = S.feel !== 'ill'; if (S.feel === 'ill') $('aid').scrollIntoView({ block: 'nearest' }); }));
    let run = 0;
    $('move').addEventListener('click', async () => {
      const me = ++run, wait = ms => new Promise(r => setTimeout(r, ms)), D = window.DeviceMotionEvent;
      const end = (t, bad) => { say('moveMsg', t, bad); $('moveBar').hidden = true; $('move').disabled = false; };
      if (!D) return end('This device has no motion sensor. Choose the work above.', true);
      try { if (D.requestPermission && await D.requestPermission() !== 'granted') return end('Motion is switched off for this page. Choose the work above.', true); } catch { return end('Motion is switched off for this page. Choose the work above.', true); }
      $('move').disabled = true; let lock; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim */ }
      const seen = [], hear = e => { const a = e.accelerationIncludingGravity; if (a && a.x != null) seen.push({ t: performance.now(), g: Math.hypot(a.x, a.y, a.z) / 9.80665 }); };
      addEventListener('devicemotion', hear);
      try {
        for (let s = 5; s; s--) { say('moveMsg', `Put the phone in your trouser pocket. Starting in ${s}…`); await wait(1000); if (me !== run) return; }
        if (!seen.length) return end('No motion signal, so nothing was measured. This only works on a phone. Choose the work above.', true);
        seen.length = 0; navigator.vibrate?.(200); $('moveBar').hidden = false;
        for (let s = 0; s < 30; s++) { say('moveMsg', `Work as you normally do. ${30 - s} seconds left.`); $('moveBar').value = s; await wait(1000); if (me !== run) return; }
        navigator.vibrate?.([200, 100, 200]);
        const mg = movement(seen);
        if (mg == null) return end('The screen went off, so the phone stopped measuring. Keep it on and try again.', true);
        const m = workOf(mg), was = S.work; S.work = harder(was, m); S.moved = m; press('work', S.work); remember();
        end(`Your movement was ${m}. ${S.work !== was ? `We changed the work to ${S.work}.` : m === was ? 'That matches your choice.' : `We kept your choice, ${was}, because a pocket cannot feel busy arms or heavy loads.`}`);
      } finally { removeEventListener('devicemotion', hear); lock?.release?.(); $('moveBar').hidden = true; $('move').disabled = false; }
    });

    /* ---------- 4. the plan ---------- */
    let cur = null;
    $('toPlan').addEventListener('click', async () => {
      $('toPlan').disabled = true;
      if ($('move').disabled) { run++; say('moveMsg', ''); }   // moving on stops a measurement
      if (Date.now() - S.wx.got > 18e5) try { await weather(); } catch { /* the forecast from minutes ago still holds */ }
      $('toPlan').disabled = false; finish();
    });
    function finish() {
      const n = S.wx.now, one = { ...S.reading, ...(S.outside ? { air: n.t } : {}), h: n.h, date: n.date, t: n.t, td: n.td, spot: S.spot, feel: S.feel };
      const loose = S.example || S.outside, kept = store.get('log', []); let log = kept.filter(r => r.spot === S.spot);
      S.back = loose ? null : lookBack(store.get('plans', []), S.spot, n.date, n.h);
      if (loose) log = [one];   // nothing was measured, so nothing is saved
      else { log = [...log.filter(r => !(r.date === n.date && r.h === n.h)), one].slice(-200); S.saved = store.set('log', [...kept.filter(r => r.spot !== S.spot), ...log].slice(-500)); }
      const room = forecastRoom(log, S.wx.hours); if (S.outside) room.hours = room.hours.map(x => ({ ...x, w: x.out, near: true }));
      cur = { one, log, room };
      if (!loose) store.set('plans', [...store.get('plans', []).filter(p => !(p.spot === S.spot && p.date === S.wx.date)), { spot: S.spot, date: S.wx.date, w: Object.fromEntries(cur.room.hours.map(x => [x.h, +x.w.toFixed(2)])) }].slice(-20));
      draw(); go(4);
    }
    const GONE = 'Deleted. Only your work level, work hours and units are still saved on this phone.';
    const li = (a, b) => `<li><b>${a}</b><span>${b}</span></li>`;
    function draw() {
      const { one, log, room } = cur, hrs = room.hours.filter(x => x.h >= S.from && x.h < S.to), p = planFor(room.hours, S.from, S.to), out = S.outside, now = scoreNow(one), g = one.air - one.t;
      cur.p = p;
      const may = !!S.kept, at = may ? `At ${clock(one.h)}` : out ? 'Outside right now' : 'Right now';
      $('exTag').hidden = !S.example; $('exTag').textContent = may ? 'Example. The room is made up, the hot day is a real forecast from May 2026.' : 'Example. The room is made up, the weather is real.';
      $('hotDay').hidden = !S.example || may || p.level === 2; $('dayLead').textContent = may ? 'A hot day in Ahmedabad,' : 'Tomorrow,';
      $('pair').innerHTML = `<div><small>Outside, from the forecast</small><b>${deg(one.t)}</b></div>` + (out ? '<div class="blank"><small>Your room</small><b>Not measured</b></div>' : `<div class="l${H.momBand(now).level}"><small>${S.example ? 'Example room' : 'Your room'}</small><b>${deg(one.air)}</b></div>`);
      $('gap').textContent = out ? 'This plan is for outdoor shade only. A room with a stove, an oven or a tin roof is hotter.' : Math.abs(g) < 1 ? 'This room is about as warm as outside right now.' : g > 0 ? `This room is ${gapText(g).slice(1)} hotter than outside.${room.steady ? '' : ' A weather app would miss that.'}` : `This room is ${gapText(g).slice(1)} cooler than outside right now.`;
      $('nowBand').textContent = `${at}: ${['under the caution level', 'caution', 'high heat'][H.momBand(now).level]}`; $('nowBand').className = 'band-tag l' + H.momBand(now).level;
      $('back').hidden = S.back == null;
      if (S.back != null) { const a = S.back.toFixed(1), b = now.toFixed(1); $('back').textContent = `Yesterday this phone expected a heat score of ${a} here at this hour. Your reading gives ${b}, ${a === b ? 'the same' : `so it was ${Math.abs(a - b).toFixed(1)} too ${+a > +b ? 'high' : 'low'}`}.`; }
      $('when').textContent = new Date(S.wx.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
      const hot = p.level === 2 ? p.highSpans : p.level === 1 ? p.cautionSpans : [];
      $('head').textContent = p.level ? `${p.level === 2 ? 'High heat' : 'Caution'} ${list(hot.map(span))}` : out ? 'Outside stays under the caution level' : 'Under the caution level, on this rough estimate';
      const steps = [[`Do the ${Math.min(HEAVY, hrs.length)} heaviest hours ${list(p.heavySpans.map(span))}`, room.steady ? 'This room stays about the same all day, so the hours matter less than breaks and cooling.' : 'These are the coolest hours of the shift.']];
      steps.push(p.level === 2 ? [`Rest ${p.rest} minutes every hour, ${list(p.highSpans.map(span))}`, 'Somewhere cool, away from the heat, as paid time.'] : p.level === 1 ? ['Take extra rest in those hours', 'Step away from the heat when you need to.'] : S.feel !== 'ok' ? ['You said it is too hot, so rest anyway', 'How you feel counts more than this estimate.'] : ['This is not an all-clear', `${out ? 'Nobody has measured your room yet.' : log.length === 1 ? 'It comes from one reading.' : `It comes from ${log.length} readings.`} Rest whenever the heat bothers you.`]);
      steps.push(['Keep cool water close and drink often', 'If you feel dizzy, stop and tell someone.']);
      $('steps').innerHTML = steps.map(s => li(...s)).join('');
      const vals = hrs.flatMap(x => [x.w, x.out]), lo = Math.floor(Math.min(...vals)) - 2, hi = Math.max(33.5, Math.ceil(Math.max(...vals)) + .5), y = v => (v - lo) / (hi - lo) * 100;
      $('bars').innerHTML = hrs.map(x => `<div class="${x.near ? '' : 'far'}"><i class="l${H.momBand(x.w).level}" style="height:${y(x.w)}%"></i><u style="bottom:${y(x.out)}%"></u><s>${(x.h + 11) % 12 + 1}${x.h < 12 ? 'a' : 'p'}</s></div>`).join('') + `<em style="bottom:calc(22px + (100% - 22px)*${y(31) / 100})"><span>Caution, 31</span></em>`;
      $('bars').setAttribute('aria-label', `Heat score ${may ? 'that day' : 'tomorrow'}: ` + hrs.map(x => `${clock(x.h)} ${x.w.toFixed(1)}${x.near ? '' : ', a guess'}`).join('; '));
      $('farNote').hidden = hrs.every(x => x.near);
      const lim = H.nioshLimit(WORK[S.work], true), over = p.hours.filter(x => x.w > lim).length;
      $('strict').textContent = `For ${S.work} work, a stricter US limit (NIOSH, ${lim.toFixed(1)}) ${over ? `asks for extra care in ${over} of these ${p.hours.length} hours.` : 'is not passed in any of these hours.'}`;
      $('real').innerHTML = [
        [S.example ? 'Made up' : 'Measured', `${out ? (S.moved ? '' : 'Nothing in the room.') : S.example ? 'The example room.' : `Air temperature${one.rh == null ? '' : ', humidity'}${one.ball == null ? '' : ' and black ball'}, from ${esc(one.from)}.`}${S.moved ? ' Your movement, from this phone.' : ''}`],
        ['Forecast', `Outdoor weather for ${esc(S.name === 'Your place' ? 'your place' : S.name)}${may ? ' on 9 May 2026' : ''}, from Open-Meteo.`],
        ['Worked out', out ? 'A heat score from tomorrow’s outdoor forecast.' : room.steady ? 'Tomorrow, by keeping the room at your reading. It is so different from outside that it seems heated or cooled.' : may ? 'The plan, by adding the gap between the room and the weather to the forecast for that day.' : `Tomorrow, by adding the gap between the room and the weather to tomorrow's forecast.`],
        ['Not known', [out && 'how hot the room is, which matters most', !out && one.rh == null && 'the room’s humidity (we used the outdoor air, so steam is missed)', !out && one.ball == null && 'heat glowing from stoves, ovens or a tin roof, so the real heat may be higher', 'air movement (we assumed a light draught, 0.3 m/s)'].filter(Boolean).join('; ') + '.']
      ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
      $('logBox').hidden = S.example || out;
      $('wipe').hidden = !S.saved;
      $('logText').textContent = S.saved === null ? GONE : S.saved === false ? 'This browser does not allow saving, so the reading will be gone when you close the page.' : `${log.length} ${log.length === 1 ? 'reading' : 'readings'} for this place, saved only on this phone. More readings at other hours make the plan better. In our tests the improvement was clear after about 4 weeks of hourly readings, which is why the Simmmer logger does this job by itself.`;
      drawTalk();
    }
    for (const [id, a, b] of [['from', 4, 20], ['to', 7, 24]]) for (let h = a; h <= b; h++) $(id).add(new Option(h === 24 ? 'Midnight' : clock(h), h, false, h === S[id]));
    const hours = () => { let f = +$('from').value, t = +$('to').value; if (t < f + 3) { t = f + 3; $('to').value = t; } S.from = f; S.to = t; remember(); if (cur) draw(); };
    $('from').addEventListener('change', hours); $('to').addEventListener('change', hours);
    $('more').addEventListener('click', () => { $('roomForm').reset(); delete $('roomForm').dataset.from; go(2); });
    $('restart').addEventListener('click', () => { say('placeMsg', ''); go(1); });
    $('wipe').addEventListener('click', () => { try { for (const k of ['log', 'plans']) localStorage.removeItem('simmmer.phone.' + k); } catch { /* nothing was saved */ } S.back = S.saved = null; draw(); });

    /* ---------- the message, in the worker's language (words shared with the WhatsApp chat) ---------- */
    const B = () => window.SimmmerBot; let loading;
    const script = src => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => { t.remove(); no(); }; document.body.append(t); });
    const words = () => loading ||= (async () => { await script('bot-words.js'); await script('bot.js'); $('lang').innerHTML = B().LANGS.map(l => `<option value="${l}">${B().W[l].name}</option>`).join(''); })().catch(e => { loading = null; throw e; });
    async function drawTalk() {
      const was = $('lang').value || 'en'; $('msgBox').textContent = 'Loading…'; $('read').disabled = $('copy').disabled = true;
      try { await words(); } catch { $('msgBox').textContent = 'The message did not load. Check the connection, then change the language to try again.'; return; }
      $('lang').value = was; const w = B().W[was], x = B().lines({ ...cur.p, date: S.wx.date, place: S.spot, sensor: true }, was);
      // Under the caution level the message gives care steps only: a few readings are not enough to tell a worker it is safe.
      const say1 = [x.date, ...(cur.p.level ? [x.heat] : []), x.rest, x.water, x.dizzy, ...(S.example ? [w.example] : S.outside ? [w.outdoor] : [])];
      $('msgBox').textContent = `Simmmer, ${x.place}\n${say1.join('\n')}`; $('msgBox').lang = was; $('msgBox').dataset.say = say1.join('. ');
      // The demo chat (whatsapp.html#mine) starts from this plan. It stays in this tab and goes away with it.
      try { sessionStorage.setItem('simmmer.plan', JSON.stringify(handOver(cur.p, { kind: S.example ? 'example' : S.outside ? 'weather' : 'measured', lang: was, place: S.spot, date: S.wx.date, text: $('msgBox').textContent }))); } catch { /* the chat shows its own example instead */ }
      $('aiNote').hidden = was === 'en'; $('read').disabled = !window.speechSynthesis; $('copy').disabled = false; say('talkMsg', '');
    }
    $('lang').addEventListener('change', () => { window.speechSynthesis?.cancel(); drawTalk(); });
    $('read').addEventListener('click', () => {
      const s = window.speechSynthesis, tag = B().W[$('lang').value].tag, v = s.getVoices().find(a => a.lang.replace('_', '-').startsWith(tag.slice(0, 2)));
      if (!v && s.getVoices().length) return say('talkMsg', 'This phone has no voice for this language.', true);
      s.cancel(); const u = new SpeechSynthesisUtterance($('msgBox').dataset.say); u.lang = tag; if (v) u.voice = v; u.rate = .9; s.speak(u);
    });
    window.speechSynthesis?.getVoices();
    $('copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('msgBox').textContent); say('talkMsg', 'Copied.'); } catch { say('talkMsg', 'Copying is blocked here. Select the text and copy it.', true); }
    });

    setUnit(S.unit); press('work', S.work); press('feel', S.feel); open();
  }

  return { readWeather, checkReading, forecastRoom, scoreNow, planFor, handOver, lookBack, movement, workOf, harder, essTemp, essHum, xiaomi, WORK, HOT, start };
});
