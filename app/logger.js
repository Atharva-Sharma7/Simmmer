/* How the logger works. The words scroll past one 3D model (logger3d.js), and the model acts out each part.
 * Flames, rays, moving air and the lines on their way to the phone are drawn on a second canvas on top.
 * The temperatures come from heat.js. The scene itself is made up: no logger has been built yet. */
(function () {
'use strict';
const $ = id => document.getElementById(id), H = Heat, INK = '#1b1216', SKY = ['#a6dcb4', '#f3c03e', '#ff9a5a'];
const stage = $('stage'), over = $('over'), g = over.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll('#words section')], links = [...document.querySelectorAll('#jump a')];
const f1 = x => x.toFixed(1), mix = (a, b, t) => a + (b - a) * t, held = (x, a, b) => Math.min(b, Math.max(a, x));
const LEVEL = ['Normal', 'Caution', 'High heat'], shape = l => `<i class="sh l${l}"></i>`;
const READ = { ta: 38, rh: 40, tg: 42 };                                                  // one made-up reading, used in the last four scenes
const wind = v => .12 + v * 1.4;                                                          // slider 0 to 1 in metres a second
const score = (ta, rh, tg, v = .3) => H.wbgtIndoor(ta, H.dewPoint(ta, rh), H.standardGlobe(tg, ta, v), v);
const S = { scene: '', fire: .55, wind: .2, plates: true, part: 0, beat: 0, run: !calm, since: 0, net: true, card: 0, sent: 0, next: 0, fly: [] };

/* ---------- the parts, with the prices from phase-1/hardware/bom/BOM.md ---------- */
const INSIDE = [
  ['board', 'Small computer', 'Reads the sensors, saves each line and sends it over Wi-Fi. (ESP32, ₹375)'],
  ['clock', 'Clock', 'Knows the date and time, so every reading gets the right hour. (DS3231, ₹164)'],
  ['card', 'Memory card', 'Keeps every line, even when there is no Wi-Fi. (16 GB with its holder, ₹548)'],
  ['battery', 'Battery', 'Runs the logger where there is no plug. (2,600 mAh with its holder, ₹196)'],
  ['charger', 'Charger', 'Fills the battery from any USB-C phone charger. (TP4056, ₹18)']];
const PRICES = [['Memory card and holder', 548], ['Steel ball and black paint', 478], ['Air and damp sensor', 399], ['Small computer', 375], ['White shield, made by hand', 327], ['Battery and holder', 196], ['Clock', 164], ['Box', 110], ['Wires and seals', 86], ['Thermometer in the ball', 59], ['Charger', 18]];
const BEATS = [
  ['Asleep', 'It rests between readings to save the battery. Only the clock keeps going.', { zoom: 1.12, turn: -24, tilt: 6, led: 0, heat: 0 }],
  ['Wakes up', 'The clock rings on the hour and the small computer starts.', { look: 'led', zoom: 2.3, turn: -8, led: 1 }],
  ['Feels the air', 'The sensor in the white shield reads the air and the damp.', { look: 'sht31', zoom: 2.1, turn: 12, xray: .75 }],
  ['Feels the glow', 'The thermometer in the black ball reads the glowing heat.', { look: 'ball', zoom: 2, turn: -14, xray: 1, heat: .8 }],
  ['Notes the time', 'The clock adds the day and the hour.', { look: 'clock', zoom: 2.7, turn: -6, tilt: 6, open: 1 }],
  ['Saves the line', 'The line goes on the memory card before anything else.', { look: 'card', zoom: 2.7, turn: 6, tilt: 6, open: 1 }],
  ['Sends it', 'The line travels over Wi-Fi to the phone. Then the logger goes back to sleep.', { look: 'box', zoom: 1.45, turn: -16, tilt: 4 }]];
const BEAT = [1700, 1900, 2700, 2700, 2100, 2300, 3300];
const LINE = [['Day', '8 May', 4], ['Time', '1 PM', 4], ['Air', '38.0°', 2], ['Damp', '40%', 2], ['Ball', '42.0°', 3], ['Sent', 'Yes', 6]];

/* ---------- what each part of the page shows: camera, background, labels ---------- */
const BASE = { explode: 0, open: 0, xray: 0, heat: .15, led: 1, turn: -26, tilt: 8, zoom: 1, look: null };
const SCENES = {
  meet: () => ({ cam: { zoom: .95 }, sky: SKY[0], pins: [['ball', .03, .05, '<b>Black ball</b><small class="w">feels glowing heat</small>'], ['shield', .97, .04, '<b>White shield</b><small class="w">keeps the air sensor honest</small>'], ['box', .97, .66, '<b>Box</b><small class="w">computer, clock, card, battery</small>']] }),
  ball: () => ({ cam: { look: 'ball', zoom: 1.75, turn: -12, tilt: 3, xray: 1, heat: S.fire }, sky: '#ffd9b0', pins: [['probe', .97, .1, `<b>${f1(ball().tg)}°</b>inside the ball`, 'num hot'], [null, .97, .74, `<b>${f1(ball().ta)}°</b>the air around it`, 'num']] }),
  shield: () => ({ cam: { look: 'sht31', zoom: 1.75, turn: 10, tilt: 3, xray: S.plates ? 0 : 1, heat: S.fire }, sky: '#ffd9b0', pins: [['sht31', .97, .08, `<b>${f1(S.plates ? ball().ta : bare())}°</b>${S.plates ? 'close to the real air' : `${f1(bare() - ball().ta)}° too hot`}`, S.plates ? 'num' : 'num hot']] }),
  box: () => ({ cam: { look: 'box', zoom: 1.6, turn: -7, tilt: 7, open: 1, heat: 0 }, sky: '#bfe3f2', pins: [[INSIDE[S.part][0], S.part % 2 ? .97 : .03, .1, `<b>${INSIDE[S.part][1]}</b>`, 'lit']] }),
  reading: () => ({ cam: BEATS[S.beat][2], sky: S.beat ? SKY[0] : '#2a2230', pins: [null, null, ['sht31', .97, .08, `<b>38.0°</b>air, 40% damp`, 'num'], ['probe', .97, .08, '<b>42.0°</b>black ball', 'num hot'], ['clock', .03, .1, '<b>1 PM</b>8 May', 'num'], ['card', .97, .1, '<b>Saved</b>', 'lit'], null].slice(S.beat, S.beat + 1).filter(Boolean) }),
  score: () => { const x = now(); return { cam: { zoom: .95, turn: -18, tilt: 5, xray: .8, heat: held(x.up / 14, .1, 1) }, sky: SKY[x.l], pins: [['ball', .03, .05, `<b>${f1(x.tg)}°</b>black ball`], ['sht31', .97, .05, `<b>${f1(x.ta)}°, ${x.rh}%</b>air and damp`], ['lid', .5, .07, `<b>${f1(x.w)}</b>heat score`, 'num lit']] }; },
  wifi: () => ({ cam: { look: 'card', zoom: 1.75, turn: -10, tilt: 6, open: 1, heat: 0 }, sky: S.net ? '#bfe3f2' : '#ded8d2', pins: [['card', .03, .08, `<b>${S.net ? 'Saved, then sent' : S.card - S.sent + ' waiting'}</b><small class="w">on the memory card</small>`, S.net ? '' : 'lit']] }),
  cost: () => ({ cam: { explode: 1, zoom: .92, turn: -34, tilt: 9 }, sky: SKY[1], pins: [['ball', .03, .04, '<b>₹478</b>steel ball, painted'], ['shield', .97, .04, '<b>₹327</b>shield'], ['sht31', .97, .34, '<b>₹399</b>air sensor'], ['board', .03, .5, '<b>₹375</b>computer'], ['battery', .97, .74, '<b>₹196</b>battery', 'w']] })
};
function ball() { const ta = 36, v = wind(S.wind), tr = ta + S.fire * 46, tg = H.globeFromRadiant(tr, ta, v, H.LOGGER_GLOBE_M); return { ta, v, tr, tg }; }
const bare = () => { const b = ball(); return H.globeFromRadiant(b.tr, b.ta, b.v, .005); };
function now() { const ta = +$('s-air').value, rh = +$('s-damp').value, up = +$('s-glow').value, tg = ta + up, w = score(ta, rh, tg), b = H.momBand(w); return { ta, rh, up, tg, w, l: b.level, rest: b.rest }; }

/* ---------- the model, or a still picture where 3D does not work ---------- */
const opt = { sway: !calm, force: /[?&]force/.test(location.search), onDraw: () => { if (!raf) paint(); }, onFail: () => { L = null; $('model').hidden = true; $('still').hidden = false; still(); } };
let L = null, W = 0, T = 0, Z = 1, cam = '', raf = 0, last = 0;
L = window.Logger3D ? Logger3D($('model'), opt) : opt.onFail() || null;
const still = () => { if (!$('still').hidden) $('still').src = ['box', 'reading', 'wifi'].includes(S.scene) ? 'logger-open.webp' : 'logger.webp'; };
const at = n => (L && n ? L.project(n) : null);

/* ---------- labels ---------- */
const made = []; for (let i = 0; i < 5; i++) { const d = document.createElement('div'); d.className = 'pin'; $('pins').append(d); made.push({ d, on: null }); }
function pins(list) {
  made.forEach((m, i) => {
    const p = L && list[i]; m.on = p || null; m.d.className = 'pin' + (p ? ' on ' + (p[4] || '') : ''); if (!p) return;
    if (m.html !== p[3]) { m.html = p[3]; m.d.innerHTML = p[3]; }
    const s = m.d.style; s.top = p[2] * 100 + '%'; s.left = p[1] > .9 ? 'auto' : p[1] * 100 + '%'; s.right = p[1] > .9 ? (1 - p[1]) * 100 + '%' : 'auto'; s.transform = p[1] === .5 ? 'translateX(-50%)' : '';
  });
}
function show() {
  const s = SCENES[S.scene](), key = JSON.stringify(s.cam);
  if (L && key !== cam) { cam = key; L.set({ ...BASE, ...s.cam }); }
  stage.style.setProperty('--sky', s.sky); stage.classList.toggle('night', S.scene === 'reading' && !S.beat);
  $('again').hidden = S.scene !== 'reading'; pins(s.pins); $('phone').classList.toggle('on', S.scene === 'wifi' || (S.scene === 'reading' && S.beat === 6));
}

/* ---------- drawing on top of the model ---------- */
function flame(x, y, s, t, o) {
  for (const [c, k] of [['#ff7a2f', 1], ['#ffb03e', .68], ['#ffe9a8', .36]]) {
    const w = s * .3 * k, h = s * k * (1 + .06 * Math.sin(t * 7 + o + k * 4)), b = Math.sin(t * 4.3 + o + k) * w * .35;
    g.fillStyle = c; g.beginPath(); g.moveTo(x + b, y - h);
    g.bezierCurveTo(x + b * .4 + w * .3, y - h * .7, x + w, y - h * .55, x + w, y - w); g.arc(x, y - w, w, 0, Math.PI);
    g.bezierCurveTo(x - w, y - h * .45, x + b * .4 - w * .4, y - h * .62, x + b, y - h); g.fill();
  }
}
function fire(x, y, k, t) {
  const s = mix(.07, .3, k) * W.h;
  flame(x - s * .3, y, s * .66, t, 1); flame(x + s * .3, y, s * .7, t, 3); flame(x, y, s, t, 0);
  g.fillStyle = INK; g.beginPath(); g.roundRect(x - W.h * .11, y - 3, W.h * .22, W.h * .028, 5); g.fill();
}
// One short wave on its way from a to b; k is how far it has come.
function wave(x0, y0, x1, y1, k, c, a) {
  const len = 44 * Z, D = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / D, uy = (y1 - y0) / D, head = k * (D + len), from = Math.max(0, head - len), to = Math.min(D, head);
  if (to - from < 2) return;
  g.beginPath(); for (let s = from; s <= to; s += 2) { const w = Math.sin((s - head) / 4.4 / Z) * 4.6 * Z; g.lineTo(x0 + ux * s - uy * w, y0 + uy * s + ux * w); }
  g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 3 * Z; g.stroke(); g.globalAlpha = 1;
}
function breeze(y0, y1, n, k, t, cx, cy, r) {
  g.strokeStyle = '#3a96e0'; g.lineWidth = 2.6 * Z;
  for (let i = 0; i < n; i++) {
    const seed = i * .618 % 1, sp = mix(.12, .75, k) * (.8 + .4 * (i * .37 % 1)), x = W.w * 1.15 - ((t * sp + seed) % 1) * W.w * 1.4, y = mix(y0, y1, (i + .5) / n), len = mix(26, 90, k) * Z;
    g.globalAlpha = mix(.35, .95, k); g.beginPath();
    for (let s = 0; s <= len; s += 6) { const px = x + s; let py = y; if (r) { const dx = px - cx, d0 = y - cy || 1; let d = d0; for (let q = 0; q < 6; q++) d = d0 + d * r * r / Math.max(r * r, dx * dx + d * d); py = cy + d; } g.lineTo(px, py); }
    g.stroke();
  }
  g.globalAlpha = 1;
}
const glow = (x, y, r, k) => { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(255,96,30,${.95 * k})`); c.addColorStop(.35, `rgba(255,110,40,${.5 * k})`); c.addColorStop(1, 'rgba(255,122,47,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); };
const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function stream(a, b, t, c, n = 4) { if (a && b) for (let i = 0; i < n; i++) { const k = (t * .7 + i / n) % 1; dot(mix(a.x, b.x, k), mix(a.y, b.y, k), (4.5 * Math.sin(k * Math.PI) + 1.5) * Z, c); } }
// A saved line, as a small slip of paper.
function slip(x, y, l, s = 1) { s *= Z; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 23 * s, y - 8 * s, 46 * s, 16 * s, 4 * s); g.fill(); g.fillStyle = SKY[l]; g.beginPath(); g.arc(x - 14 * s, y, 4 * s, 0, 7); g.fill(); g.fillStyle = INK; g.fillRect(x - 6 * s, y - 1.5 * s, 23 * s, 3 * s); }
function waves(x, y, r, on, t) {
  dot(x, y - r * .42, r * 1.15, '#fff'); g.lineWidth = 4; g.strokeStyle = INK;
  for (let i = 1; i <= 3; i++) { g.globalAlpha = on ? (calm || (t * 1.6 | 0) % 4 >= i ? 1 : .25) : .25; g.beginPath(); g.arc(x, y, r * i / 3, -Math.PI * .75, -Math.PI * .25); g.stroke(); }
  g.globalAlpha = 1; dot(x, y, 3.5, INK); if (!on) { g.strokeStyle = '#d4392b'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - r * .62, y - r * .95); g.lineTo(x + r * .62, y + r * .12); g.stroke(); }
}
function paint() {
  const r = stage.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = { w: r.width, h: r.height }; Z = held(W.h / 540, .8, 1.9); if (!W.w) return;
  if (over.width !== Math.round(W.w * d) || over.height !== Math.round(W.h * d)) { over.width = Math.round(W.w * d); over.height = Math.round(W.h * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W.w, W.h); g.lineCap = g.lineJoin = 'round';
  const t = T / 1000, a = at('ball'), b = at('shield'), unit = a && b ? Math.hypot(b.x - a.x, b.y - a.y) / 18 : 0;
  if (S.scene === 'ball' && a) {
    const R = unit * 3.05, x = W.w * .13, y = W.h * .86;
    breeze(a.y - R * 1.75, a.y + R * 1.5, 9, S.wind, t, a.x, a.y, R * 1.04);
    for (let i = 0; i < 9; i++) { const q = mix(2.2, 3.9, i / 8), tx = a.x + Math.cos(q) * R * .98, ty = a.y - Math.sin(q) * R * .98; wave(x, y - W.h * .09, tx, ty, ((calm ? .9 : t * .42) + i * .39) % 1, '#e2401c', held(S.fire * 1.5, 0, 1)); }
    glow(a.x, a.y, R * .9, S.fire); fire(x, y, S.fire, t);
  }
  if (S.scene === 'shield' && b) {
    const s = at('sht31'), x = W.w * .11, y = W.h * .86, edge = b.x - unit * 4.6;
    breeze(b.y - unit * 5, b.y + unit * 5.2, 8, S.wind + .15, t);
    for (let i = 0; i < 8; i++) {
      const k = ((calm ? .9 : t * .42) + i * .39) % 1, ty = b.y + unit * (i - 3.6) * 1.15, al = held(S.fire * 1.5, 0, 1);
      if (S.plates) { wave(x, y - W.h * .09, edge, ty, Math.min(1, k * 1.7), '#e2401c', k < .59 ? al : 0); if (k > .55) wave(edge, ty, edge - unit * 3.2, ty - unit * 3.6, (k - .55) / .45, '#e2401c', al * .45); }
      else wave(x, y - W.h * .09, s.x - unit * .6, s.y + (i - 3.5) * unit * .28, k, '#e2401c', al);
    }
    fire(x, y, S.fire, t);
  }
  if (S.scene === 'reading') {
    const to = at('box');
    if (S.beat === 2) breeze(W.h * .2, W.h * .8, 7, .3, t);
    if (S.beat === 3 && a) for (let i = 0; i < 6; i++) wave(0, W.h * (.45 + i * .1), a.x - unit * 2.6, a.y + (i - 2) * unit * .8, (t * .5 + i * .37) % 1, '#e2401c', .8);
    if (S.beat === 6 && to) { const k = calm ? 1 : held((T - S.since - 500) / 1500, 0, 1), q = k * k * (3 - 2 * k), p = phoneAt(); if (k < 1) slip(mix(to.x, p.x, q), mix(to.y, p.y, q) - Math.sin(q * Math.PI) * W.h * .16, 2, 1.25); waves(p.x, p.y - phoneH() * .62, W.h * .055, true, t); }
  }
  if (S.scene === 'score') { const m = { x: W.w * .5, y: W.h * .2 }; stream(a && { x: a.x + unit * 3, y: a.y - unit }, m, t, INK); stream(b && { x: b.x - unit * 4.6, y: b.y }, m, t, INK); }
  if (S.scene === 'wifi') {
    const c = at('card'), p = phoneAt(); if (c) {
      waves(p.x, p.y - phoneH() * .62, W.h * .055, S.net, t);
      const n = Math.min(8, S.card - S.sent - S.fly.length); for (let i = 0; i < n; i++) slip(W.w * .11 + (i % 2) * 3, W.h * .84 - i * 19 * Z, i * 2 % 3);
      for (const f of S.fly) { const k = held((T - f.t) / 900, 0, 1), q = k * k * (3 - 2 * k); slip(mix(c.x, p.x, q), mix(c.y, p.y, q) - Math.sin(q * Math.PI) * W.h * .14, f.l, 1.1); }
    }
  }
  // threads from the labels to the parts
  g.lineWidth = 1.6; g.strokeStyle = S.scene === 'reading' && !S.beat ? '#fff' : INK;
  for (const m of made) { const p = m.on && m.on[0] && S.scene !== 'score' && at(m.on[0]); if (!p) continue; if (m.d.offsetWidth === 0) continue;
    const e = m.d.getBoundingClientRect(), x0 = e.left - r.left, y0 = e.top - r.top, x = held(p.x, x0, x0 + e.width), y = held(p.y, y0, y0 + e.height); if (Math.hypot(p.x - x, p.y - y) < 12) continue;
    g.beginPath(); g.moveTo(x, y); g.lineTo(p.x, p.y); g.stroke(); dot(p.x, p.y, 6, '#fff'); dot(p.x, p.y, 3.6, INK); }
}
const phoneH = () => $('phone').offsetWidth * 1.67;
const phoneAt = () => { const e = $('phone').getBoundingClientRect(), r = stage.getBoundingClientRect(); return { x: e.left - r.left + e.width / 2, y: e.top - r.top + e.width * .7 }; };

/* ---------- the clock behind the moving parts ---------- */
const moving = () => !calm && (['ball', 'shield', 'reading', 'score', 'wifi'].includes(S.scene));
function tick(t) {
  raf = 0; if (document.hidden || !S.scene) return;
  const dt = Math.min(60, t - last || 16); last = t; T += dt;
  if (S.scene === 'reading' && S.run && T - S.since > BEAT[S.beat]) beat((S.beat + 1) % BEATS.length);
  if (S.scene === 'wifi') lines();
  paint(); if (moving()) raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
addEventListener('visibilitychange', wake); addEventListener('resize', wake);

/* ---------- one reading, step by step ---------- */
$('beats').innerHTML = BEATS.map(b => `<li><button>${b[0]}<small>${b[1]}</small></button></li>`).join('');
const steps = [...$('beats').querySelectorAll('button')];
$('line').innerHTML = LINE.map(c => `<div><span>${c[0]}</span><b></b></div>`).join('');
function beat(i) {
  S.beat = i; S.since = T;
  steps.forEach((b, n) => { b.classList.toggle('past', n < i); if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  [...$('line').querySelectorAll('b')].forEach((b, n) => { b.textContent = i >= LINE[n][2] ? LINE[n][1] : ''; });
  if (i === 6) { const w = score(READ.ta, READ.rh, READ.tg), l = H.momBand(w).level; $('got').innerHTML = `<rect x="14" y="26" width="62" height="74" rx="9" fill="${SKY[l]}"/><text x="45" y="42" text-anchor="middle" font-size="9.5">1 PM</text><text x="45" y="67" text-anchor="middle" font-size="24" font-weight="700" letter-spacing="-1">${f1(w)}</text><text x="45" y="85" text-anchor="middle" font-size="10.5" font-weight="600">${LEVEL[l]}</text>`; $('link').textContent = 'Manager’s phone'; }
  if (S.scene === 'reading') show(); wake();
}
const play = on => { S.run = on; S.since = T; $('again').textContent = on ? 'Pause' : 'Play'; wake(); };
steps.forEach((b, i) => { b.onclick = () => { play(false); beat(i); }; });
$('again').onclick = () => { if (!S.run && S.beat === 6) beat(0); play(!S.run); };

/* ---------- saved lines, with and without Wi-Fi ---------- */
function rowsOnPhone() { const n = Math.min(8, S.sent); $('got').innerHTML = Array.from({ length: n }, (_, i) => { const k = S.sent - n + i; return `<rect x="13" y="${16 + i * 15}" width="64" height="11" rx="3.5" fill="#f1ece6"/><circle cx="20" cy="${21.5 + i * 15}" r="3.2" fill="${SKY[k * 2 % 3]}"/><rect x="28" y="${20 + i * 15}" width="${34 + k % 3 * 5}" height="3" fill="${INK}"/>`; }).join(''); $('link').textContent = 'Manager’s phone'; }
function counts() { $('n-card').textContent = S.card; $('n-wait').textContent = S.card - S.sent; $('n-phone').textContent = S.sent; rowsOnPhone(); show(); }
function lines() {
  for (const f of S.fly.filter(f => T - f.t >= 900)) { S.fly.splice(S.fly.indexOf(f), 1); S.sent++; counts(); }
  if (T > S.next) { S.next = T + 1500; S.card++; counts(); if (!S.pressed && S.card % 5 === 0) network(S.card % 10 !== 5); }
  if (S.net && S.card - S.sent - S.fly.length > 0 && !(S.fly.length && T - S.fly[S.fly.length - 1].t < 260)) S.fly.push({ t: T, l: (S.sent + S.fly.length) * 2 % 3 });
}
function pair(box, fn) { const [a, b] = box.children, set = on => { a.setAttribute('aria-pressed', on); b.setAttribute('aria-pressed', !on); fn(on); }; a.onclick = () => { S.pressed = true; set(true); }; b.onclick = () => { S.pressed = true; set(false); }; return set; }
const network = pair($('net'), on => { S.net = on; if (calm) { if (on) S.sent = S.card; else S.card += 5; counts(); } show(); wake(); });
pair($('plates'), on => { S.plates = on; shield(); show(); wake(); });

/* ---------- sliders ---------- */
function shield() {
  const b = ball(); $('shield-out').innerHTML = S.plates ? `The real air is ${f1(b.ta)}°. The shaded sensor reads close to that, so the number can be trusted.` : `The real air is still ${f1(b.ta)}°, but the bare sensor reads about <b>${f1(bare())}°</b>. The fire has fooled it.`;
}
function heat() {
  const b = ball(), up = b.tg - b.ta, big = H.standardGlobe(b.tg, b.ta, b.v);
  $('o-fire').textContent = S.fire < .04 ? 'Off' : S.fire < .4 ? 'Low' : S.fire < .75 ? 'Medium' : 'High'; $('o-wind').textContent = S.wind < .12 ? 'Still' : S.wind < .5 ? 'Light' : 'Strong';
  $('ball-out').innerHTML = up < .3 ? 'With no fire, the ball and the air feel the same.' : `The ball reads <b>${f1(up)}° more</b> than the air. ${S.wind > .5 ? 'Moving air cools the ball, just as it cools you.' : 'A weather app can’t see that heat.'}`;
  $('ball-fine').textContent = `Heat rules use a ball 150 mm wide. This one is 50 mm, so it reads a little low near a fire. Simmmer corrects for that: ${f1(b.tg)}° here becomes ${f1(big)}°.`;
  shield();
}
for (const k of ['fire', 'wind']) $(k).oninput = e => { S[k] = e.target.value / 100; heat(); show(); wake(); };
function total() {
  const x = now(), b = Math.round(3 * H.standardGlobe(x.tg, x.ta, .3)) / 10, a = Math.round(x.w * 10 - b * 10) / 10;   // the two parts add up to the score as shown
  $('o-air').textContent = f1(x.ta) + '°'; $('o-damp').textContent = x.rh + '%'; $('o-glow').textContent = '+' + f1(x.up) + '°';
  $('mix').innerHTML = `<div style="flex:${a};background:#2b78bd">Air and damp<b>${f1(a)}</b></div><div style="flex:${b};background:#a33a12">Black ball<b>${f1(b)}</b></div>`;
  $('sum').style.setProperty('--c', `var(--l${x.l})`); $('sum').innerHTML = `<b>${f1(x.w)}</b><span><strong>${shape(x.l)}${LEVEL[x.l]}</strong>${['Normal breaks are enough.', 'Watch each other and drink often.', `Rest at least ${x.rest} minutes every hour.`][x.l]}</span>`;
  $('mix').setAttribute('role', 'img'); $('mix').setAttribute('aria-label', `Air and damp add ${f1(a)}, the black ball adds ${f1(b)}`);
}
for (const k of ['s-air', 's-damp', 's-glow']) $(k).oninput = () => { total(); show(); wake(); };

/* ---------- lists ---------- */
$('inside').innerHTML = INSIDE.map(p => `<li><button>${p[1]}<small>${p[2]}</small></button></li>`).join('');
const picks = [...$('inside').querySelectorAll('button')], pick = i => { S.part = i; picks.forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); if (S.scene === 'box') show(); };
picks.forEach((b, i) => { b.onclick = () => pick(i); });
$('parts').innerHTML = PRICES.map(p => `<li>${p[0]}<i style="--w:${p[1] / PRICES[0][1] * 100}%"></i><em>₹${p[1]}</em></li>`).join('');

/* ---------- which part of the page is being read ---------- */
function find() {
  const top = $('stage').getBoundingClientRect(), under = innerWidth <= 900 && top.width > innerWidth * .8 ? top.bottom : 0, y = under + (innerHeight - under) * .5;
  const s = sections.find(s => s.getBoundingClientRect().bottom > y) || sections[sections.length - 1]; if (s.id === S.scene) return;
  S.scene = s.id; opt.sway = !calm && s.id === 'meet'; links.forEach(a => { const on = a.hash === '#' + s.id; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'true'); a.parentNode.scrollTo({ left: a.offsetLeft - 40, behavior: calm ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); });
  if (s.id === 'reading') beat(0); if (s.id === 'wifi') { S.fly = []; S.next = 0; S.pressed = false; network(true); counts(); }
  still(); show(); wake();
}
let wait = 0; addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; find(); }); }, { passive: true }); addEventListener('resize', find);
pick(0); heat(); total(); beat(0); play(!calm); find();
if (L && !calm && S.scene === 'meet') { L.set({ explode: 1 }); setTimeout(() => { cam = ''; show(); }, 700); }
addEventListener('load', () => navigator.serviceWorker?.register('offline.js', { scope: 'logger.html' }).catch(() => {}));
})();
