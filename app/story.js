/* The Simmmer story: one drawn street, a camera that moves along it, and small simulations.
 * No libraries. heat.js supplies the heat score; everything drawn is in story.html. */
{
const $ = id => document.getElementById(id), W = $('w'), stage = $('stage');
const css = (k, v) => stage.style.setProperty(k, v);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const lerp = (a, b, t) => a + (b - a) * t;
const clock = h => `${(h + 11) % 12 + 1} ${h < 12 ? 'AM' : 'PM'}`;
const DAY = '#a6dcb4', NIGHT = '#0d5c4c';

/* ---------- the example ----------
 * Same example kitchen as the planner on the main page: real Ahmedabad weather and forecasts, invented kitchen.
 * GAPS: 21 days (18 April to 8 May 2026), hours 6 to 22. Heat score in the kitchen minus the score from the
 * city forecast, in tenths of a degree plus 25, two base-36 digits each. */
const GAPS = '1m1c100n0d0s1e1c0k050e0h0p1d1s1o0y1615111611131m1x0z0m0c0e0r151v1n171n1f140q0w121e190q0d0a0e0r1e21211h1d170s0t0s161g1l110r0m0o0z1g1u1i0y1d17140v0r141j1s1h14120s121s28231d1h1b1a0y12191k1m0p0h0o0t0w1c2d1s0x1n19130v0l0v11160m080a080l111p1b0l0m0j0u0c0j0o120v0o0e0f050q17201q1d1c180z0t0x0v191c0v0g0g0u0i141n150y1d170v120z111n1i100m0k0h0q1826251e1b1e130t0u121d1d0s0h0g040e1f2520190y0u110r0r111h1a0x0d0c0h18202r241d15100o0r0v131m1g0p0k0j0x0w1d1k1d0z1614160u0x181c1h0q0d0i0n0m1g231p1418130w0x0x161g1o0p0m0j0x151c1x1q141k150s0q0o151d1f0r0d0w0i0s1r261t131a17150x0z191r1o160n0l0s0k1l1w1l10110z0w0o0s141q1k150j0s0m0p1i231e0j1m0u140w0z1n1o1i100r0l0p0s1g1u120w1115150x0y151l1f0x0b0e0g0k11181h0r0j0p0i0i0a0h0y110m09070b0h121l1k0x';
const DAYS = Array.from({ length: 21 }, (_, d) => Array.from({ length: 17 }, (_, i) => (parseInt(GAPS.substr((d * 17 + i) * 2, 2), 36) - 25) / 10));
const TOMORROW = { kitchen: [26.2,26.4,27,27.5,28.7,30.8,32.4,32.7,30.6,29.5,29.3,28.5,28.3,29.1,30.2,28.8,26.6], city: [24.3,25,26,27.1,28.4,29.6,30,30.3,30.1,30.1,29.8,29.1,28.1,27.1,26.4,25.9,25.2] };   // 9 May 2026, hours 6 to 22
// Average gap for each hour, pulled towards the overall average with the weight of 2 readings, as in heat.js.
function learned(n) {
  if (!n) return Array(17).fill(0);
  const seen = DAYS.slice(0, n), m = mean(seen.flat());
  return seen[0].map((_, i) => m + seen.reduce((s, d) => s + d[i] - m, 0) / (n + 2));
}

/* ---------- the camera ---------- */
let view = W.getAttribute('viewBox').split(' ').map(Number), raf = 0;
const tall = () => stage.clientWidth < Math.max(560, stage.clientHeight * 1.3);
const frame = s => tall() && s.tall || s.cam;   // the part of the street to show
function fly(to) {
  cancelAnimationFrame(raf);
  const from = view, t0 = performance.now(), show = v => { view = v; W.setAttribute('viewBox', v.map(x => x.toFixed(1)).join(' ')); };
  if (calm.matches || document.hidden) return show(to);
  const step = now => {
    const k = Math.min(1, Math.max(0, (now - t0) / 1100)), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
    show(from.map((a, i) => lerp(a, to[i], e)));
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

/* ---------- parts of the picture ---------- */
const flag = (name, on) => { stage.classList.toggle(name, !!on); };
const fire = n => { $('fires').setAttribute('class', 'n' + n); };
const board = lv => { const u = $('board'); ['#a6dcb4', '#f3c03e', '#ff7a2f'].forEach((c, i) => { u.style.setProperty('--s' + i, +(i === lv)); if (i === lv) u.style.setProperty('--c', c); }); };
const LV = ['Normal heat', 'Take care', 'High heat'];
const shape = lv => `<i class="sh l${lv}"></i>`, level = lv => `<b class="lv l${lv}">${shape(lv)}${LV[lv]}</b>`;
const press = (box, i) => [...$(box).children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
const say = (id, html) => { $(id).innerHTML = html; };

/* ---------- the chart in the sky ---------- */
let step = 52.5;
const hx = i => 1500 + step * (i - 8), gapY = v => 60 - 62 * v, scoreY = v => 200 - 45 * (v - 22);
const curve = p => p.map(([x, y], i) => {
  if (!i) return `M${x} ${y.toFixed(1)}`;
  const a = p[i - 2] || p[i - 1], b = p[i - 1], c = [x, y], d = p[i + 1] || c;
  return `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (d[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (d[1] - b[1]) / 6).toFixed(1)} ${x} ${y.toFixed(1)}`;
}).join('');
let days = 0, sum = 0, sumRaf = 0;
function chart(n = days, t = sum) {
  days = n; sum = t;
  const o = learned(n), base = o.map((_, i) => [hx(i), lerp(gapY(0), scoreY(TOMORROW.city[i]), t)]), top = o.map((g, i) => [hx(i), lerp(gapY(g), scoreY(lerp(TOMORROW.city[i], TOMORROW.kitchen[i], add)), t)]);
  $('base').setAttribute('d', curve(base)); $('kline').setAttribute('d', n ? curve(top) : '');
  const area = n ? curve(top) + curve([...base].reverse()).replace('M', 'L') + 'Z' : '';
  $('gap').setAttribute('d', area); $('kred').setAttribute('d', t > .6 ? area : '');
  $('t-city').setAttribute('x', lerp(hx(4), hx(8.4), t)); $('t-city').setAttribute('y', lerp(112, -88, t));
  $('kline').style.opacity = $('kred').style.opacity = add; $('gap').style.opacity = add * lerp(.3, .8, t);
  $('t-kit').textContent = n > 2 && add > .6 ? 'Asha’s kitchen' : ''; $('t-kit').setAttribute('x', lerp(hx(9.8), hx(14), t)); $('t-hot').setAttribute('x', hx(16) + 26); $('t-kit').setAttribute('y', lerp(-120, top[14][1] - 38, t));
  css('--t', t); [...$('stars').children].forEach((g, i) => g.classList.toggle('on', i < n));
}
let add = 1;
function layout() {   // more room between the hours on a wide screen
  step = tall() ? 52.5 : 100;
  $('stars').innerHTML = DAYS.map((d, k) => `<g>${d.map((v, i) => `<circle cx="${(hx(i) + (((k * 37 + i * 11) % 23) / 23 - .5) * step * .55).toFixed(0)}" cy="${gapY(v).toFixed(0)}" r="${4.5 + (k * 7 + i * 5) % 4}"/>`).join('')}</g>`).join('');
  $('hours').innerHTML = ['6 AM', '9', 'noon', '3', '6', '9 PM'].map((x, i) => `<text x="${hx(i * 3)}" y="284">${x}</text>`).join('');
}
function glide(from, to, done, ms = 1500) {
  cancelAnimationFrame(sumRaf);
  if (calm.matches || document.hidden) return done(to);
  const t0 = performance.now(), step = now => { const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k * k * (3 - 2 * k); done(lerp(from, to, e)); if (k < 1) sumRaf = requestAnimationFrame(step); };
  sumRaf = requestAnimationFrame(step);
}

/* ---------- things to try ---------- */
const HEATS = [['air', 'The air is hot. A normal thermometer can feel this one.'], ['damp', 'Steam makes the air damp. Her sweat can’t dry well, so it can’t cool her down.'], ['glow', 'The fire shines heat straight onto her skin, just like the sun. A normal thermometer mostly misses it.']];
function heats(i) { HEATS.forEach(([k], j) => flag(k, j === i)); css('--sw', +(i === 1)); press('heats', i); say('o-heats', HEATS[i]?.[1] ?? ''); }
const PARTS = ['The black ball feels the glowing heat from the stove and the roof. There’s a thermometer in the middle.', 'The white plates give shade to a tiny sensor. It feels only the air and the damp.', 'The little box is a tiny computer. It writes the numbers down all day and all night.'];
function parts(i) { press('parts', i); [0, 1, 2].forEach(j => css('--o' + j, j === i ? 1 : .28)); css('--in', 1); say('o-parts', PARTS[i]); }
const SIZE = ['off', 'small', 'medium', 'big'];
function ball(n) {
  $('i-ball').value = n; const air = 33 + n, b = Math.round(35 + 7 * n / 3);
  fire(n); $('rays').setAttribute('class', 'n' + n); css('--soak', n / 3); css('--heat', .1 + n * .22);
  $('r-air').textContent = air + '°'; $('r-ball').textContent = b + '°'; $('v-ball').textContent = SIZE[n]; $('i-ball').setAttribute('aria-valuetext', SIZE[n]);
  say('o-ball', n ? `The ball is <b>${b - air}° hotter</b> than the air. That extra is glowing heat, the kind you feel on your face near a fire.` : 'With the fire off, the two are close. Only the warm roof is glowing a little.');
}
function learn(n) {
  $('i-days').value = n; $('v-days').textContent = n; add = 1; chart(n, 0); const o = learned(n);
  say('o-days', n === 0 ? 'No dots yet. Slide to let the days pass.' : n < 6 ? 'The dots look messy. It’s too soon to be sure.' : n < 16 ? 'Two hills are growing. What happens at lunch and at dinner?' : `Now it knows. This kitchen gets about <b>${Math.round(o[6])}° hotter at lunch</b> and <b>${Math.round(o[14])}° hotter at dinner</b>, when the stoves are busy.`);
}
function sumUp(i) {
  press('add', i);
  say('o-add', i ? `${level(2)} from 12 to 2 PM. The city forecast on its own would have missed it.` : 'This is the city forecast for tomorrow. It never reaches the dotted line, so it looks fine.');
  if (sum < 1) { add = i; glide(sum, 1, t => chart(21, t)); } else if (add !== i) glide(add, i, a => { add = a; chart(21, 1); }, 1200);
}
function answer(i) { press('yes', i); flag('replied', i >= 0); flag('yes', i === 0); $('yn').textContent = i ? 'NO' : 'YES'; say('o-yes', i < 0 ? '' : i ? 'That’s useful to know. So it asks for the two things that matter most: a cool place to rest, and water close by.' : 'Great. Now the whole team gets it too, each in their own language.'); }
function hour(h) {
  $('i-day').value = h; $('v-day').textContent = clock(h); $('i-day').setAttribute('aria-valuetext', clock(h));
  const w = TOMORROW.kitchen[h - 6], lv = Heat.momBand(w).level, heavy = [6, 7, 22].includes(h), rush = Math.max(Math.exp(-(((h - 12.5) / 1.9) ** 2)), Math.exp(-(((h - 20) / 1.6) ** 2)));
  const up = (h - 5.4) / 13.6, dark = Math.min(1, Math.max(0, h - 18));
  css('--sx', lerp(800, 2070, up) + 'px'); css('--sy', (up > 1 ? 1200 : 760 - 520 * Math.sin(Math.PI * up)) + 'px');
  css('--night', dark); css('--sky', { 6: '#ffb58a', 7: '#fbd59b', 8: '#d3e3a9', 17: '#d3e3a9', 18: '#fbc47c', 19: '#e0855a' }[h] || (h > 19 ? NIGHT : DAY));
  stage.dataset.who = heavy ? 'heavy' : lv === 2 ? 'rest' : 'cook'; css('--hot', +(w > 30)); css('--heat', .1 + .6 * rush); fire(heavy ? 1 : Math.round(1 + 2 * rush)); board(lv);
  say('o-day', `${level(lv)} Score ${w}. ` + (heavy ? (h < 12 ? 'It’s cooler now, so Asha does the heavy jobs first.' : 'It’s cooler again. Time for the last heavy job.') : lv === 2 ? 'Rest 10 minutes every hour, away from the stove. Drink water.' : 'Cooking as usual, with water close by.'));
}
const PLACES = ['The sensor has finished here. Send it for a ride.', '<b>The laundry.</b> Hot machines and damp air. The sensor stays for about three weeks.', '<b>The bakery.</b> A big oven and lots of glowing heat. The laundry has its own plan now.', '<b>The workshop.</b> Sparks and a hot tin roof. One sensor, four places.'];
let stop = 0, rideT = 0;
function move(k) {
  clearTimeout(rideT); const ride = k > stop && !calm.matches; stop = k; const arrive = () => { [0, 1, 2, 3].forEach(j => flag('k' + j, j === k)); css('--load', k ? 0 : 1); };
  if (k) { flag('k' + (k - 1), 0); css('--load', 1); } css('--rx', [1985, 2566, 3166, 3766][k] + 'px');
  flag('p1', k > 1); flag('p2', k > 2); ride ? rideT = setTimeout(arrive, 1450) : arrive(); if (!k) { flag('k0', 0); css('--load', 1); }
  say('o-move', PLACES[k]); $('b-move').textContent = k > 2 ? 'Do it again' : 'Move the sensor'; if (tall()) fly([1700, 2150, 2750, 3350].map(x => [x, 520, 620, 510])[k]);
}
const TESTS = [
  ['29 of 46', 'places closer', 'Each gold dot is a place where Simmmer’s guess was closer than the city forecast. That’s 29 of 46. On average it missed by 2.0°, and the city forecast by 2.3°.'],
  ['3 → 2', 'false alarms in 10', 'Out of every 10 danger warnings, about 3 from the city forecast were false. With Simmmer it was about 2.'],
  ['7 of 10', 'hot days caught', 'Out of every 10 dangerous days, both caught about 7. Here Simmmer was no better, and we want to improve that.']];
const pips = (y, f) => Array.from({ length: 10 }, (_, i) => `<circle cx="${4676 + i * 39}" cy="${y}" r="15" ${f(i) ? 'fill="#f3c03e"' : 'fill="none" stroke="#6fb39b" stroke-width="4"'}/>`).join('');
function tests(i) {
  press('tests', i); say('o-tests', TESTS[i][2]);
  const row = (y, name, tail, body) => `<text x="4658" y="${y}" font-size="38">${name}</text>${tail ? `<text x="5046" y="${y}" font-size="38" text-anchor="end">${tail}</text>` : ''}${body}`;
  $('score').innerHTML = `<text x="4654" y="400" font-size="92" fill="#f3c03e">${i === 1 ? '3 <tspan font-size="54">is now</tspan> 2' : TESTS[i][0]}</text><text x="4658" y="462" font-size="46">${TESTS[i][1]}</text>` + (i === 0
    ? row(590, 'City forecast', '2.3° off', '<path d="M4658 612h388v30h-388z" fill="#a6dcb4"/>') + row(730, 'Simmmer', '2.0° off', '<path d="M4658 752h337v30h-337z" fill="#f3c03e"/>')
    : i === 1 ? row(590, 'City forecast', '', pips(628, j => j < 7)) + row(730, 'Simmmer', '', pips(768, j => j < 8))
      : row(590, 'City forecast', '', pips(628, j => j < 7)) + row(730, 'Simmmer', '', pips(768, j => j < 7)));
}
const mine = { city: 34, fires: 2, damp: 1, fan: 0 };
function turn() {
  const { city, fires, damp, fan } = mine, v = fan ? 1 : .3, ta = city + fires;
  const td = Math.min(ta, Heat.dewPoint(city, [30, 50, 70][damp]) + .3 * fires), still = ta + 2 + 4 / 3 * fires;   // same example ball as the fire slider
  const globe = Heat.globeFromRadiant(Heat.radiantTemp(still, ta, .3, Heat.LOGGER_GLOBE_M), ta, v, Heat.LOGGER_GLOBE_M);
  const w = Heat.wbgtIndoor(ta, td, Heat.standardGlobe(globe, ta, v), v), b = Heat.momBand(w);
  $('i-city').value = city; $('i-fire').value = fires; $('v-city').textContent = city + '°'; $('v-fire').textContent = fires; press('damp', damp); press('fanb', fan);
  fire(fires); css('--heat', Math.min(.85, .08 + fires * .2 + (city - 26) * .012)); css('--hot', +(b.level > 0)); flag('damp', damp > 1); css('--sw', +(b.level > 0)); flag('fan', fan); board(b.level);
  stage.dataset.who = b.level === 2 ? 'rest' : 'cook'; css('--ss', .6 + (city - 26) / 16);
  say('o-turn', `${level(b.level)} Score ${w.toFixed(1)}. ` + (w >= 36 ? 'Far too hot. Breaks alone aren’t enough. This kitchen needs cooling.' : b.level === 2 ? `Rest at least ${b.rest} minutes every hour.` : b.level ? 'Drink often and rest when you need to.' : 'Work as usual and keep drinking water.'));
}

/* ---------- the scenes ----------
 * start sets the scene up. auto shows the idea once if the visitor does nothing. demo is what "Play it for me" does. */
let autos = [];
const later = (f, ms) => autos.push(setTimeout(f, ms)), settle = () => { autos.forEach(clearTimeout); autos = []; cancelAnimationFrame(sumRaf); clearTimeout(rideT); };
const playing = () => $('play').classList.contains('on');
const wide = [900, 230, 1140, 800], home = [985, 330, 1030, 700];
const S = [
  { cam: wide, tall: home, fire: 2, heat: .5, hot: 1 },
  { cam: [90, 440, 640, 590], sun: [322, 552], fire: 2 },
  { cam: [1030, 330, 950, 700], tall: [1172, 440, 788, 590], fire: 2, heat: .55, hot: 1, sweat: 1 },
  { cam: [1330, 540, 440, 480], fire: 3, heat: .4, hot: 1, start: () => heats(0), demo: [() => heats(0), () => heats(1), () => heats(2)] },
  { cam: [1257, 487, 266, 178], who: 'none', on: ['k0'], fire: 0, start: () => parts(0), demo: [() => parts(0), () => parts(1), () => parts(2)] },
  { cam: [1230, 400, 700, 630], who: 'none', on: ['k0'], start: () => ball(0), auto: () => [1, 2, 3].forEach(n => later(() => ball(n), 900 + n * 650)), demo: [() => { ball(1); setTimeout(() => ball(2), 700); setTimeout(() => ball(3), 1400); }, 1500] },
  { cam: [640, -420, 1720, 800], tall: [1010, -420, 980, 800], sky: NIGHT, on: ['k0'], fire: 1, start: () => learn(0), auto: () => later(() => glide(0, 21, v => learn(Math.round(v)), 4500), 1300), demo: [() => glide(0, 21, v => learn(Math.round(v)), 6500), 6600] },
  { cam: [640, -420, 1720, 800], tall: [1010, -420, 980, 800], sky: NIGHT, on: ['k0'], fire: 1, start: () => { add = 0; chart(21, 0); sumUp(0); }, auto: () => later(() => sumUp(1), 3600), demo: [() => sumUp(0), () => sumUp(1)] },
  { cam: [436, 434, 614, 596], who: 'none', sky: NIGHT, night: 1, on: ['k0'], start: () => answer(-1), demo: [() => answer(0)] },
  { cam: [1000, 190, 1000, 840], tall: [1070, 470, 700, 560], on: ['k0', 'b1'], needsHeat: 1, start: () => hour(7), demo: [() => hour(7), () => hour(13), () => hour(17), () => hour(22)] },
  { cam: [1890, 480, 1960, 560], tall: [1700, 520, 620, 510], on: ['b1'], start: () => move(0), auto: () => later(() => move(1), 1700), demo: [() => move(1), () => move(2), () => move(3)] },
  { cam: [3980, 214, 1120, 816], start: () => tests(0), demo: [() => tests(0), () => tests(1), () => tests(2)] },
  { cam: [1080, 440, 860, 590], on: ['k0', 'b1'], sun: [950, 580], needsHeat: 1, start: turn, demo: [() => { Object.assign(mine, { fires: 3, damp: 2, fan: 0 }); turn(); }, () => { Object.assign(mine, { fires: 1, damp: 0, fan: 1 }); turn(); }] },
  { cam: [1000, 330, 2800, 700], tall: home, sun: [1790, 140], on: ['b1', 'p1', 'p2', 'p3'], fire: 2 }];
const secs = [...document.querySelectorAll('#says section')], ALL = ['k0', 'k1', 'k2', 'k3', 'b1', 'p1', 'p2', 'p3', 'air', 'damp', 'glow', 'fan', 'replied', 'yes'];
let at = 0;
function go(i, first) {
  at = Math.max(0, Math.min(S.length - 1, i)); const s = S[at], id = secs[at].id;
  settle(); stop = 0;
  secs.forEach((x, j) => x.classList.toggle('on', j === at)); [...$('ctl').children].forEach(c => c.classList.toggle('on', c.id === 'c-' + id)); $('panel').classList.toggle('solo', !$('c-' + id));
  stage.dataset.s = id; stage.dataset.who = s.who || 'cook'; ALL.forEach(f => flag(f, s.on?.includes(f)));
  css('--sky', s.sky || DAY); css('--night', s.night || 0); const [x, y] = s.sun || [1000, 330]; css('--sx', x + 'px'); css('--sy', (s.sky || s.night ? 1300 : y) + 'px');
  css('--heat', s.heat ?? .25); css('--hot', s.hot || 0); css('--in', 0); css('--sw', s.sweat || 0); css('--ss', 1); [0, 1, 2].forEach(j => css('--o' + j, 1)); fire(s.fire ?? 0); board(0); css('--soak', 0);
  if (s.needsHeat && !window.Heat) addEventListener('load', () => go(at, true), { once: true }); else { s.start?.(); if (!playing()) s.auto?.(); }
  fly(frame(s));
  [...$('prog').querySelectorAll('button')].forEach((b, j) => { b.parentNode.className = j < at ? 'past' : ''; j === at ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  $('back').disabled = !at; $('next').textContent = !at ? 'Start' : at === S.length - 1 ? 'Start again' : 'Next'; $('next').classList.toggle('go', at < S.length - 1); $('panel').scrollTop = 0;
  if (!first) try { history.replaceState(null, '', '#' + id); } catch {}
}
const next = () => go(at === S.length - 1 ? 0 : at + 1);

/* ---------- play it for me: reads aloud, tries each thing, moves on ---------- */
let run = 0; const synth = window.speechSynthesis, wait = ms => new Promise(r => setTimeout(r, ms));
function speak(text) {
  const words = text.split(/\s+/).length, quiet = wait(900 + words * 340); if (!synth || !text) return quiet;
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text), vs = synth.getVoices(), v = vs.find(x => x.lang === 'en-IN') || vs.find(x => /^en/.test(x.lang)); let began = false;
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN'; u.rate = .95;
    u.onstart = () => { began = true; }; u.onend = () => done(wait(350)); u.onerror = () => quiet.then(done);
    synth.cancel(); synth.speak(u); setTimeout(() => { if (!began) quiet.then(done); }, 2500); setTimeout(done, 4000 + words * 700);
  });
}
const heard = () => [...secs[at].querySelectorAll(document.body.classList.contains('deep') ? 'h1,h2,p,h3,li' : 'h1,h2,.say,h3,li')].map(x => x.textContent.trim().replace(/([^.?!])$/, '$1.')).join(' ');
const out = () => $('c-' + secs[at].id)?.querySelector('.out')?.textContent || '';
async function play() {
  const me = ++run; $('play').classList.add('on'); settle(); if (at === S.length - 1) go(0);
  while (me === run) {
    await speak(heard()); if (me !== run) return;
    for (const d of S[at].demo || []) { if (typeof d === 'number') { await wait(d); if (me === run) await speak(out()); } else { d(); if (typeof S[at].demo[1] !== 'number') { await wait(500); if (me === run) await speak(out()); } } if (me !== run) return; }
    if (at === S.length - 1) return halt(); go(at + 1); await wait(900);
  }
}
function halt() { run++; synth?.cancel(); $('play').classList.remove('on'); }

/* ---------- wiring ---------- */
const RISE = [[62, 145, 73], [228, 179, 42], [233, 122, 42], [212, 57, 43], [142, 27, 27]];   // the logo's bubbles, cool to hot
const warm = t => { const k = Math.min(3, t * 4 | 0), f = t * 4 - k; return `rgb(${RISE[k].map((v, c) => Math.round(lerp(v, RISE[k + 1][c], f)))})`; };
$('prog').innerHTML = secs.map((s, i) => `<li style="--h:${warm(i / (secs.length - 1))};--d:${10 + i * .7}px"><button aria-label="${s.querySelector('h1,h2').textContent}" title="${s.querySelector('h1,h2').textContent}"></button></li>`).join('');
layout();
const MAP = [[72.6,23.0,1],[92.6,23.8,1],[74.8,31.7,0],[74.6,15.8,1],[77.6,12.9,1],[77.7,13.2,1],[77.3,23.3,1],[85.8,20.2,0],[80.2,13.0,1],[77.1,28.6,0],[95.0,27.5,1],[87.2,23.6,0],[85.0,24.8,1],[73.8,15.4,0],[91.6,26.1,1],[75.1,15.3,1],[78.5,17.4,1],[78.4,17.2,1],[75.8,22.7,0],[75.8,26.8,1],[84.1,21.9,1],[78.8,14.5,1],[75.5,11.9,1],[76.4,10.2,1],[88.5,22.6,0],[75.8,11.2,1],[76.0,11.1,0],[94.1,27.3,0],[80.9,26.8,0],[74.9,12.9,0],[72.9,19.1,1],[76.7,12.3,0],[85.1,25.6,0],[92.7,11.6,1],[81.7,21.2,1],[81.8,17.1,1],[85.3,23.3,0],[78.1,11.8,1],[80.8,24.6,0],[72.7,21.1,1],[76.9,8.5,1],[78.0,8.7,1],[79.5,13.6,0],[73.9,24.6,1],[73.2,22.3,1],[82.9,25.4,0]], CITY = { 9: ['Delhi', 1], 30: ['Mumbai', -1], 8: ['Chennai', 1], 24: ['Kolkata', 1] };
$('dots').innerHTML = MAP.map(([lon, lat, ok], i) => { const x = 4052 + (lon - 68) * 20.5, y = 846 - (lat - 7) * 22, c = CITY[i]; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="10" ${ok ? 'fill="#f3c03e"' : 'fill="none" stroke="#6fb39b" stroke-width="4"'}/>` + (c ? `<text x="${(x + c[1] * 20).toFixed(0)}" y="${(y + 11).toFixed(0)}" font-size="29" fill="#fff" text-anchor="${c[1] > 0 ? 'start' : 'end'}">${c[0]}</text>` : ''); }).join('');
const hand = f => (...a) => { halt(); settle(); f(...a); };
$('next').onclick = hand(next); $('back').onclick = hand(() => go(at - 1)); $('play').onclick = () => playing() ? halt() : play();
$('prog').addEventListener('click', e => { const b = e.target.closest('button'); if (b) hand(go)([...$('prog').querySelectorAll('button')].indexOf(b)); });
for (const [id, f] of [['heats', heats], ['parts', parts], ['add', sumUp], ['yes', answer], ['tests', tests], ['damp', i => { mine.damp = i; turn(); }], ['fanb', i => { mine.fan = i; turn(); }]]) [...$(id).children].forEach((b, i) => { b.type = 'button'; b.onclick = hand(() => f(i)); });
for (const [id, f] of [['i-ball', ball], ['i-days', learn], ['i-day', hour], ['i-city', v => { mine.city = v; turn(); }], ['i-fire', v => { mine.fires = v; turn(); }]]) $(id).addEventListener('input', hand(() => f(+$(id).value)));
$('b-move').onclick = hand(() => move(stop > 2 ? 0 : stop + 1));
function detail(on) { document.body.classList.toggle('deep', on); $('more').setAttribute('aria-pressed', on); try { localStorage.setItem('simmmer.deep', +on); } catch {} }
$('more').onclick = () => detail(!document.body.classList.contains('deep')); try { detail(localStorage.getItem('simmmer.deep') === '1'); } catch { detail(false); }
addEventListener('keydown', e => { if (e.target.type === 'range' || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' && at < S.length - 1) hand(next)(); if (e.key === 'ArrowLeft') hand(() => go(at - 1))(); });
let tx = null; stage.addEventListener('pointerdown', e => { tx = [e.clientX, e.clientY]; });
stage.addEventListener('pointerup', e => { if (!tx) return; const dx = e.clientX - tx[0], dy = e.clientY - tx[1]; tx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) hand(() => dx < 0 ? at < S.length - 1 && next() : go(at - 1))(); });
let wasTall = tall(); new ResizeObserver(() => { if (wasTall !== tall()) { wasTall = tall(); layout(); chart(); }  if (stage.dataset.s !== 'moving-on' || !tall()) fly(frame(S[at])); }).observe(stage);
document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); });
const find = () => Math.max(0, secs.findIndex(s => '#' + s.id === location.hash));
addEventListener('hashchange', hand(() => { if (find() !== at) go(find()); }));
stage.classList.add('ready'); go(find(), true);
// The lettering comes last, so a slow connection shows a working story first.
new FontFace('Host Grotesk', `url(${document.body.dataset.font})`, { weight: '400 700' }).load().then(f => document.fonts.add(f)).catch(() => {});
// After this visit the story opens from this device, even with no internet.
addEventListener('load', () => navigator.serviceWorker?.register('story-sw.js', { scope: 'story.html' }).catch(() => {}));
}
