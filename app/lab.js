/* The simulator lab: pick a workplace, then follow one logger through its five steps.
 * The numbers come from lab-model.js, the rooms from rooms.js and the drawing from room3d.js. */
(function () {
'use strict';
const $ = id => document.getElementById(id), P = LAB_PLACES, M = LabModel, H = Heat, N = M.LEARN;
const STEPS = [['Measure', 'See what it learns'], ['Learn', 'See tomorrow'], ['Forecast', 'See the plan'], ['Plan', 'Tell everyone'], ['Tell', 'Play tomorrow']];
const LEVEL = ['Normal', 'Caution', 'High heat'], RED = '#d4392b', BLUE = '#2b78bd', INK = '#1b1216';
const HOT_DAY = 12;   // 30 April: warm, and inside the range measured in real places
const MORE = { garment: 'All irons on', kitchen: 'All burners on', bakery: 'A double batch', laundry: 'More steam', textile: 'All motors on', autoparts: 'Furnace door open', diecast: 'A second pot', glass: 'All doors open', construction: 'No shade at all' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { p: P[0], step: 0, t: 0, day: HOT_DAY, hour: 0, play: false, auto: false, hold: false, wifi: true, x: {}, days: 0, lift: 0, moved: false, said: 0, lang: 'hi', heat: false, wipe: 1, near: false, out: false, blink: 0 };
const cache = {}; let B, R = null, rows = [], words = null;

/* ---------- words ---------- */
const n12 = h => (h + 11) % 12 + 1, half = h => h % 24 < 12 ? 'AM' : 'PM';
const clock = h => { const m = Math.round(h * 6) * 10, a = Math.floor(m / 60) % 24, b = m % 60; return `${n12(a)}${b ? ':' + b : ''} ${half(a)}`; };
const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const when = spans => join(spans.map(([a, b]) => `${n12(a)}${half(a) === half(b) ? '' : ' ' + half(a)} to ${n12(b)} ${half(b)}`));
const dateOf = d => new Date(Date.UTC(2026, 3, 18 + d)).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const shape = l => `<i class="sh l${l}"></i>`, level = w => H.momBand(w).level, f1 = x => x.toFixed(1);
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const put = (id, html) => { const e = $(id); if (e.dataset.now !== html) { e.dataset.now = html; e.innerHTML = html; } };

/* ---------- what the room shows right now ---------- */
function now() {
  const p = S.p, open = S.hour >= p.open[0] && S.hour < p.open[1];
  if (S.step === 1) return { ...M.reading(p, Math.min(N - 1, Math.max(0, S.days - 1)), S.hour), open: true, busy: p.busy(S.hour) };
  if (S.step === 0) return { ...M.reading(p, S.day, S.hour, S.x), open: open || S.hour === p.open[1], busy: p.busy(S.hour) + (S.x.fire ? .5 : 0) };
  if (S.step === 4 && !S.out) return { ...M.reading(p, M.TODAY, S.hour), open, busy: p.busy(S.hour) };
  const h = Math.min(p.open[1] - 1, Math.floor(S.hour)), x = B.hours[h - p.open[0]], heavy = (S.step === 3 && !S.moved ? usual() : B.plan.heavy).includes(h);
  if (S.step === 4) return { ...M.reading(p, M.TOMORROW, S.hour), open: true, busy: p.busy(S.hour) * (heavy ? 1 : .75), heavy, forecast: x };
  return { w: x.w, open: true, busy: p.busy(h + .5), heavy, forecast: x };
}
const usual = () => { const [a, b] = S.p.usual; return Array.from({ length: b - a }, (_, i) => a + i); };

function show() {
  const p = S.p, r = now(), l = level(r.w), next = S.step === 2 || S.step === 3;
  const late = S.step === 4 && S.out && r.forecast && H.momBand(r.forecast.w).rest && S.hour % 1 > .55;   // the rest break, drawn longer than it is
  R?.set({ hour: S.step === 1 ? 9 + S.hour * .35 : S.hour, work: r.open ? Math.max(.22, r.busy) : p.id === 'glass' ? .4 : .08, level: S.step === 4 && !S.out ? 0 : r.forecast ? level(r.forecast.w) : l, pose: !r.open ? 2 : late ? 1 : 0, fan: S.x.fan ? 1 : 0, led: S.blink > 0 ? 1 : 0 });
  put('date', S.step === 0 ? `${dateOf(HOT_DAY)}` : S.step === 1 ? `Day ${Math.max(1, S.days)} of ${N}` : S.step === 4 && !S.out ? `${dateOf(M.TODAY)}, the evening before` : `Tomorrow, ${dateOf(M.TOMORROW)}`);
  const tag = $('tag'); tag.style.setProperty('--c', `var(--l${l})`); tag.hidden = S.near;
  put('tag', `<b>${f1(r.w)}</b><span>${shape(l)}${next ? 'forecast' : LEVEL[l].toLowerCase()}</span>`);
  put('when', `<b>${clock(S.hour)}</b><span>${S.step === 0 || (S.step === 4 && S.out) ? late ? 'rest break' : 'heat score' : S.step === 1 ? 'each day' : S.step === 4 ? 'the evening' : 'tomorrow'}</span>`);
  const [a, b] = p.open, k = (Math.min(b, Math.max(a, S.hour)) - a) / (b - a); const pin = $('now'); pin.style.left = k * 100 + '%'; pin.hidden = S.step === 4 && !S.out;
  const range = $('hour'); range.value = Math.round(S.hour * 6); range.setAttribute('aria-valuetext', `${clock(S.hour)}, heat score ${f1(r.w)}, ${LEVEL[l]}`);
  if (S.step === 0) { $('n-air').textContent = f1(r.ta); $('n-rh').textContent = Math.round(r.rh); $('n-ball').textContent = f1(r.tg); $('n-w').textContent = f1(r.w); put('n-l', `${shape(l)}${LEVEL[l]}`); $('sum').style.setProperty('--c', `var(--l${l})`); }
  if (S.near && r.ta != null) { put('c-ball', `<b>Black ball ${f1(r.tg)}°</b>feels the glowing heat`); put('c-shield', `<b>Air ${f1(r.ta)}°, damp ${Math.round(r.rh)}%</b>measured in the shade`); put('c-box', '<b>Box</b>saves one line an hour, then sends it'); }
  if (S.step === 2) cursor();
}

/* ---------- the day along the bottom ---------- */
function strip() {
  const [a, b] = S.p.open, tall = w => Math.round(Math.min(100, Math.max(14, (w - 23) / 13 * 100)));
  $('cols').innerHTML = Array.from({ length: b - a }, (_, i) => {
    const h = a + i, w = S.step === 0 ? rows[i]?.w : S.step === 1 ? null : B.hours[i].w;
    return `<i ${w == null ? '' : `class="l${level(w)}" `}style="--v:${w == null ? 14 : tall(w)}%"></i>`;
  }).join('');
  const wide = $('strip').clientWidth, every = wide < 300 ? Math.ceil((b - a) / 3) : b - a > 13 ? 3 : 2; let t = ''; for (let h = a; h <= b; h += every) if (b - h >= every * .6 || h === b) t += `<span style="left:${(h - a) / (b - a) * 100}%;transform:translateX(${h === a ? 0 : h === b ? -100 : -50}%)">${clock(h)}</span>`;
  put('ticks', t); const r = $('hour'); r.min = a * 6; r.max = b * 6;
}
function paint(i) { const c = $('cols').children[i], w = rows[i]?.w; if (c && w != null) { c.className = 'l' + level(w); c.style.setProperty('--v', Math.min(100, Math.max(14, (w - 23) / 13 * 100)) + '%'); } }

/* ---------- step 1: readings and the log ---------- */
const line = r => `<tr class="new"><td>${clock(r.h)}<td>${f1(r.ta)}<td>${Math.round(r.rh)}<td>${f1(r.tg)}<td>${shape(level(r.w))}${f1(r.w)}<td>yes<td class="${r.sent ? '' : 'wait'}">${r.sent ? 'yes' : 'waits'}</tr>`;
function log(upTo, live) {   // one line an hour, up to this hour
  const want = Math.min(S.p.open[1] - S.p.open[0], Math.floor(upTo - S.p.open[0] + 1e-6) + 1);
  if (want < rows.length) { rows.length = Math.max(0, want); $('rows').innerHTML = rows.map(line).join(''); strip(); }
  while (rows.length < want) {
    const h = S.p.open[0] + rows.length, r = M.reading(S.p, S.day, h, S.x); r.sent = S.wifi; rows.push(r); $('rows').insertAdjacentHTML('beforeend', line(r)); paint(rows.length - 1);
    if (live) { S.blink = .45; if (!S.near) { $('tag').classList.remove('tick'); void $('tag').offsetWidth; $('tag').classList.add('tick'); } }
  }
  const roll = $('roll'); roll.scrollTop = roll.scrollHeight; queue();
}
function queue() { const n = rows.filter(r => !r.sent).length; $('queue').textContent = n ? `${n} waiting on the card` : ''; }
let flush = 0;
function wifi(on) {
  S.wifi = on; const b = $('wifi'); b.setAttribute('aria-checked', on); b.textContent = on ? 'Wi-Fi on' : 'Wi-Fi off'; clearInterval(flush);
  if (on) flush = setInterval(() => { const i = rows.findIndex(r => !r.sent); if (i < 0) return clearInterval(flush); rows[i].sent = true; const c = $('rows').children[i].lastElementChild; c.className = ''; c.textContent = 'yes'; queue(); }, calm ? 0 : 130);
}
function save() {
  const d = new Date(Date.UTC(2026, 3, 18 + S.day)).toISOString().slice(0, 10), text = 'time,air_c,rh_pct,globe_c\n' + rows.map(r => `${d} ${String(r.h).padStart(2, '0')}:00,${f1(r.ta)},${Math.round(r.rh)},${f1(r.tg)}`).join('\n') + '\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = `sample-${S.p.id}-log.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- charts ---------- */
let G = null;   // the open chart: its scales, so that the cursor can follow the time
function frame(id, lo, hi, step, tick) {
  const e = $(id), w = e.clientWidth, h = e.clientHeight, big = w > 480, L = 34, X0 = L, X1 = w - 6, Y0 = 8, Y1 = h - 24, [a, b] = S.p.open;
  const x = t => X0 + (t - a) / (b - a) * (X1 - X0), y = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0); let s = '';
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-6; v += step) s += `<path d="M${X0} ${y(v).toFixed(1)}H${X1}" stroke="#e4e0dc"/><text x="${X0 - 7}" y="${(y(v) + 4.5).toFixed(1)}" text-anchor="end">${tick(v)}</text>`;
  const every = b - a > 13 ? 3 : 2; for (let t = a; t <= b; t += every) if (b - t >= every * .6 || t === b) s += `<text x="${x(t).toFixed(1)}" y="${h - 5}" text-anchor="${t === a ? 'start' : t === b ? 'end' : 'middle'}">${clock(t)}</text>`;
  return { e, w, h, x, y, s, X0, X1, Y0, Y1, big };
}
const path = (pts, x, y) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('');
const about = (x, X0, X1) => x < X0 + 70 ? 'start' : x > X1 - 70 ? 'end' : 'middle';

function learn(days) {
  const [a, b] = S.p.open, all = B.gaps.filter(g => g.h >= a && g.h < b), hi = Math.ceil(Math.max(...all.map(g => g.w)) + .4), lo = Math.min(-1, Math.floor(Math.min(...all.map(g => g.w))));
  const g = frame('learn', lo, hi, hi - lo > 8 ? 2 : 1, v => v > 0 ? '+' + v : v), upTo = all.filter(q => q.day < days), mean = [];
  for (let h = a; h < b; h++) { const q = upTo.filter(z => z.h === h); if (q.length) mean.push([h + .5, q.reduce((s, z) => s + z.w, 0) / q.length]); }
  const top = mean.reduce((m, q) => !m || q[1] > m[1] ? q : m, null), tx = top && g.x(top[0]);
  g.e.innerHTML = `<svg width="${g.w}" height="${g.h}" role="img" aria-label="How many points hotter than the city forecast, for each hour of the day">${g.s}<path d="M${g.X0} ${g.y(0)}H${g.X1}" stroke="${BLUE}" stroke-width="2.5"/>
    ${upTo.map(q => `<circle cx="${(g.x(q.h + .5) + ((q.day * 7 % 11) - 5) * 1.1).toFixed(1)}" cy="${g.y(q.w).toFixed(1)}" r="${g.big ? 4 : 3}" fill="${RED}" opacity="${q.day === days - 1 ? .95 : .3}"/>`).join('')}
    <path d="${path(mean, g.x, g.y)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${top && days >= N ? `<circle cx="${tx}" cy="${g.y(top[1])}" r="6" fill="${INK}" stroke="#fff" stroke-width="2"/><text class="big" x="${tx}" y="${Math.max(16, g.y(top[1]) - 14)}" text-anchor="${about(tx, g.X0, g.X1)}">+${f1(top[1])} at ${clock(top[0] - .5)}</text>` : ''}</svg>`;
  put('t1', days < N ? `For three weeks, each reading is set beside the city forecast for the same hour.` : `Around ${clock(top[0] - .5)} this ${S.p.it} is <b>${f1(top[1])} points hotter</b> than the city forecast says. Now Simmmer knows that for every hour.`);
}

function forecast() {
  const hrs = B.hours, lo = Math.floor(Math.min(...hrs.map(q => Math.min(q.w, q.city)))) - .4, hi = Math.max(33.6, Math.ceil(Math.max(...hrs.map(q => q.w))) + 1), g = G = frame('next-day', lo, hi, 2, v => v), k = S.lift;
  const c = hrs.map(q => [q.h + .5, q.city]), w = hrs.map(q => [q.h + .5, q.city + (q.w - q.city) * k]), pk = B.plan.peak, ck = hrs.reduce((m, q) => q.city > m.city ? q : m), px = g.x(pk.h + .5), cx = g.x(ck.h + .5);
  const apart = Math.abs(g.y(pk.w) - g.y(ck.city)) > 30;
  g.e.innerHTML = `<svg width="${g.w}" height="${g.h}" role="img" aria-label="Heat score for each hour of tomorrow: the city forecast and this place">${g.s}<path d="M${g.X0} ${g.y(32)}H${g.X1}" stroke="#5c5257" stroke-width="1.5" stroke-dasharray="6 4"/><text class="ink" x="${g.X0 + 4}" y="${g.y(32) - 6}">High heat from 32</text><path id="cur" stroke="${INK}" stroke-width="1.5"/>
    <path d="${path(w, g.x, g.y)}${path([...c].reverse(), g.x, g.y).replace('M', 'L')}Z" fill="${RED}" opacity="${.12 * k}"/><path d="${path(c, g.x, g.y)}" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${k ? `<path d="${path(w, g.x, g.y)}" fill="none" stroke="${RED}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${k === 1 ? `<circle cx="${px}" cy="${g.y(pk.w)}" r="6.5" fill="${RED}" stroke="#fff" stroke-width="2"/><text class="big" x="${px}" y="${Math.max(16, g.y(pk.w) - 13)}" text-anchor="${about(px, g.X0, g.X1)}">${f1(pk.w)} at ${clock(pk.h)}</text>` : ''}
    ${k === 0 || apart ? `<circle cx="${cx}" cy="${g.y(ck.city)}" r="5" fill="${BLUE}" stroke="#fff" stroke-width="2"/><text class="big" x="${cx}" y="${g.y(ck.city) + (k ? 24 : -12)}" text-anchor="${about(cx, g.X0, g.X1)}">${f1(ck.city)}</text>` : ''}</svg>`;
  put('t2', k < 1 ? 'Start with tomorrow’s free city forecast. Then add what the logger learned.' : `The city forecast says ${f1(ck.city)} at most. This ${S.p.it} will reach <b>${f1(pk.w)}</b> around ${clock(pk.h)}. ${['That is normal.', 'That calls for caution.', 'That is high heat.'][pk.level ?? level(pk.w)]}`); cursor();
}
function cursor() { const c = $('cur'); if (c && G && S.lift === 1) { const h = Math.min(S.p.open[1] - 1, Math.floor(S.hour)) + .5; c.setAttribute('d', `M${G.x(h).toFixed(1)} ${G.Y0}V${G.Y1}`); } }

/* ---------- step 4: the plan ---------- */
const KETTLE = '<svg width="17" height="19" viewBox="0 0 17 19" aria-hidden="true"><path d="M5 6.5 4 3.4A2 2 0 0 1 6 1h5a2 2 0 0 1 2 2.4l-1 3.1" fill="none" stroke="#fff" stroke-width="2"/><path d="M8.5 5a6.5 6.5 0 0 1 5.2 10.4L12.500 18h-8l-1.200-2.600A6.5 6.5 0 0 1 8.5 5z" fill="#fff"/></svg>';
function plan() {
  const { hours, plan: q } = B, n = hours.length, [a] = S.p.open;
  const cell = $('cells').clientWidth / n; $('cells').innerHTML = hours.map(z => `<i class="l${level(z.w)}">${cell > 33 ? f1(z.w) : cell > 21 ? Math.floor(z.w) : ''}</i>`).join('');   // rounded down, so that 31.8 never reads as 32
  $('jobs').innerHTML = q.heavy.map(() => `<div class="jobbox" style="width:calc(${100 / n}% - 2px)">${KETTLE}</div>`).join('');
  const every = n > 13 ? 3 : 2; let t = ''; for (let h = a; h < a + n; h += every) t += `<span style="left:${(h - a) / n * 100}%">${clock(h)}</span>`; put('marks', t); $('jobname').textContent = 'Heavy work: ' + S.p.job; move(S.moved);
}
function move(on) {
  const { hours, plan: q } = B, n = hours.length, a = S.p.open[0], fine = !q.level, at = on && !fine ? q.heavy : usual(), was = S.moved; S.moved = on;
  [...$('jobs').children].forEach((j, i) => { j.style.left = `calc(${(at[i] - a) / n * 100}% + 1px)`; j.style.transitionDelay = i * .12 + 's'; }); const J = $('jobs'); if (on && !was && !fine) { J.classList.remove('hop'); void J.offsetWidth; J.classList.add('hop'); }
  [...$('which').children].forEach((x, i) => x.setAttribute('aria-pressed', i === +on)); const top = hs => Math.max(...hs.map(h => hours[h - a].w)), before = top(usual()), after = top(q.heavy), all = hours.every(z => level(z.w)), job = S.p.job[0].toUpperCase() + S.p.job.slice(1);
  put('t3', !on ? `Today the heaviest work is done from ${when([S.p.usual])}, because nobody can see how hot that will be.` : fine ? 'Nothing needs to move tomorrow. Simmmer says so, so nobody loses work to a false alarm.' : all ? 'There are no cool hours here. Moving the work helps a little, so the place itself has to change too.' : 'The heaviest work moves to the coolest hours of the shift.');
  const rest = q.rest ? `Rest ${q.rest} minutes every hour, ${when(q.highSpans)}` : q.level ? `Extra water and breaks, ${when(q.cautionSpans)}` : 'Drink water often, as on any day';
  put('facts', !on ? `<li><span><b>${job}</b> in heat of up to <b>${f1(before)}</b></span></li><li><span>No breaks planned for the hot hours</span></li>` : fine ? `<li><span><b>${job}</b> stays at ${when([S.p.usual])}</span></li><li><span>${rest}</span></li>` : `<li><span><b>${job}:</b> ${when(q.heavySpans)}</span></li><li><span>The hottest hour of heavy work drops from ${f1(before)} to <b>${f1(after)}</b></span></li><li><span>${rest}</span></li>${all ? '<li><span>Then cool the place: shield the furnace, add fans</span></li>' : ''}`);
  show();
}

/* ---------- step 5: the message ---------- */
const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['gu', 'ગુજરાતી'], ['mr', 'मराठी'], ['bn', 'বাংলা'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ']];
const part = h => (h %= 24) < 4 ? 3 : h < 12 ? 0 : h < 16 ? 1 : h < 20 ? 2 : 3;
function message(l, boss) {   // the same words as the WhatsApp chat (bot-words.js)
  const w = words?.[l], q = B.plan, hot = q.level === 2 ? q.highSpans : q.cautionSpans; if (!w) return '';
  const at = spans => spans.map(([a, b]) => w.parts ? `${w.parts[part(a)]} ${n12(a)} – ${part(a) === part(b) ? '' : w.parts[part(b)] + ' '}${n12(b)}` : when([[a, b]])).join(', ');
  const day = new Date(Date.UTC(2026, 4, 9)).toLocaleDateString(w.tag, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', numberingSystem: 'latn' });
  const say = [`<b>${S.p.name}</b>, ${day}`, `${['🟢', '🟠', '🔴'][q.level]} <b>${w.level[q.level]}${q.level ? ': ' + at(hot) : ''}</b>`, q.level && `💪 ${w.heavy}: ${at(q.heavySpans)}`, q.level && `🪑 ${q.rest ? w.rest(q.rest) : w.restMore}`, `💧 ${w.water}`, boss && w.ask];
  return say.filter(Boolean).map(x => `<p>${x}</p>`).join('');
}
function chat() {
  const en = words?.en, c = $('chat'); if (!en) { c.innerHTML = '<em>Getting the message…</em>'; return; }
  c.innerHTML = `<div class="to">To ${S.p.boss}, the manager <em>7:00 PM</em></div><div>${message('en', true)}</div>${S.said ? `<div class="me">${en.yes}</div><div class="to">To ${S.p.worker} and the team <em>7:01 PM</em></div><div lang="${S.lang}" id="team">${message(S.lang)}</div>` : `<div class="ask"><button id="yes">${en.yes}</button><button id="no">${en.no}</button></div>`}`;
  $('langs').hidden = !S.said; if (S.said) $('team').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  $('yes')?.addEventListener('click', () => { S.said = 1; chat(); }); $('no')?.addEventListener('click', e => { stop(); e.target.parentElement.insertAdjacentHTML('beforebegin', `<div class="me">${en.no}</div><div>${en.least}</div>`); e.target.remove(); });
}
function getWords() { if (words) return chat(); const s = document.createElement('script'); s.src = $('langs').dataset.words; s.onload = () => { words = window.SIMMMER_BOT_WORDS; if (S.step === 4) chat(); }; s.onerror = () => { $('chat').innerHTML = '<em>The message could not be loaded. Check the internet connection, then open this step again.</em>'; }; document.head.append(s); chat(); }

/* ---------- moving between steps and places ---------- */
function go(step) {
  S.step = step; S.t = 0; S.out = false; S.play = false; const p = S.p, late = calm;
  document.querySelectorAll('.pane').forEach((e, i) => e.classList.toggle('on', i === step));
  [...$('steps').children].forEach((li, i) => { const b = li.firstChild; if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('past', i < step); });
  $('back').disabled = !step; $('next').textContent = STEPS[step][1];
  if (step) { S.x = {}; document.querySelectorAll('#what button').forEach(b => b.setAttribute('aria-pressed', false)); if (S.near) near(false); } $('near').hidden = !!step;
  if (step === 0) { rows = []; $('rows').innerHTML = ''; S.day = HOT_DAY; S.hour = late ? B.plan.peak.h : p.open[0]; strip(); log(S.hour); S.play = !late; }
  if (step === 1) { S.days = 0; S.hour = p.open[0] + 3; strip(); learn(S.days = late ? N : 1); put('real', real()); }
  if (step === 2) { S.lift = late ? 1 : 0; S.hour = B.plan.peak.h; strip(); $('here').textContent = 'This ' + p.it; forecast(); }
  if (step === 3) { S.hour = B.plan.peak.h; S.moved = false; strip(); plan(); if (late) move(true); }
  if (step === 4) { S.said = 0; S.hour = 19; strip(); put('t4', `The evening before, ${p.boss} gets one WhatsApp message. One tap sends it to the whole team in their own language.`); getWords(); }
  if (S.on && innerWidth <= 1000) scrollTo({ top: $('stage').getBoundingClientRect().top + scrollY - 8, behavior: calm ? 'auto' : 'smooth' });   // on a phone, room and words fit under each other
  S.on = true; show(); lamp(); history.replaceState(null, '', `#${p.id}${step ? '-' + (step + 1) : ''}`);
}
function real() {
  const r = S.p.real, by = `<a href="${r.url}" target="_blank" rel="noopener">${r.by}</a>`;
  if (r.say) return `Is that realistic? ${r.say} (${by}).`;
  return r.low ? `Is that realistic? ${r.what} in India measured ${f1(r.low)} to ${f1(r.high)} in the hot season, ${f1(r.mean)} on average (${by}).` : `Is that realistic? ${r.what} in India measured ${f1(r.mean[0])} to ${f1(r.mean[1])} on average (${by}).`;
}
function open(p) {
  S.p = p; B = cache[p.id] ||= M.build(p); document.title = `${p.name} | Simmmer simulator lab`; $('name').textContent = p.name; $('stage').style.setProperty('--sky', p.sky);
  [...$('places').children].forEach((b, i) => b.setAttribute('aria-pressed', P[i] === p)); $('places').children[P.indexOf(p)].scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
  put('t0', `This ${p.it} has ${p.source}. Every hour the logger feels the air, the damp and the glowing heat, and saves one line. <a href="logger.html">See inside the logger</a>`); $('what').children[1].textContent = MORE[p.id]; $('what').children[2].textContent = p.outdoor ? 'A breeze' : 'Fan on';
  if (R) R.open(Rooms[p.id]); else still(); wifi(true); go(S.step);
}
function still() { if (S.flat) { const i = $('still'); i.hidden = false; $('view').hidden = true; i.src = `lab/${S.p.id}.webp`; i.alt = `${S.p.name}, drawn in 3D`; } }
function near(on) { S.near = on; $('stage').classList.toggle('near', on); $('near').setAttribute('aria-pressed', on); R?.look(on ? 'box' : null, 2.9); for (const k of ['ball', 'shield', 'box']) $('c-' + k).hidden = !on; show(); }
function heat(on) { S.heat = on; $('hot').setAttribute('aria-pressed', on); $('scale').hidden = !on; }
function lamp() { $('day').classList.toggle('on', S.play); $('play').setAttribute('aria-label', S.play ? 'Pause the day' : 'Play the day'); $('run').classList.toggle('on', S.auto && !S.hold); $('runs').textContent = !S.auto ? 'Run the demo' : S.hold ? 'Continue' : 'Pause'; }
function stop() { if (S.auto) { S.auto = S.hold = false; lamp(); } }
function tomorrow() { S.out = true; S.hour = S.p.open[0]; S.play = true; lamp(); show(); }

/* ---------- time ---------- */
let last = 0, done = 0;
function tick(at) {
  requestAnimationFrame(tick); const dt = Math.min(.25, last ? (at - last) / 1000 : 0); last = at;
  const w = S.heat ? 0 : 1; if (S.wipe !== w) { S.wipe = calm ? w : S.wipe + Math.sign(w - S.wipe) * Math.min(Math.abs(w - S.wipe), dt / .9); R?.set({ wipe: S.wipe }); }
  if (S.blink > 0 && (S.blink -= dt) <= 0) R?.set({ led: 0 });
  if (S.hold || calm) return; S.t += dt;
  if (S.play) {
    const end = S.p.open[1]; S.hour = Math.min(end, S.hour + dt / (S.step === 4 ? .85 : 1.05)); if (S.step === 0) log(S.hour, true);
    if (S.auto && S.step === 0) { const k = (S.hour - S.p.open[0]) / (end - S.p.open[0]); if (k > .36 && k < .6 === S.wifi) wifi(!S.wifi); }
    if (S.hour >= end) { S.play = false; done = S.t; lamp(); } show();
  }
  if (S.step === 1) { const d = Math.min(N, 1 + Math.floor(S.t * 3)); S.hour = S.p.open[0] + 3 + Math.min(1, S.t / 7) * 5; if (d !== S.days) learn(S.days = d); if (S.t < 7.2) show(); }
  if (S.step === 2 && S.lift < 1) { const k = ease((S.t - 1.5) / 1.4); if (k !== S.lift) { S.lift = k; forecast(); } }
  if (S.step === 3 && !S.moved && !S.pinned && S.t > 1.9) move(true);
  if (S.auto) {   // the demo that runs by itself
    if (S.step === 0 && !S.play && S.t > done + 1) next(); else if (S.step === 1 && S.t > 10.5) next(); else if (S.step === 2 && S.t > 9) next(); else if (S.step === 3 && S.t > 10) next();
    else if (S.step === 4) { if (!S.said && words && S.t > 4.5) { S.said = 1; chat(); } else if (S.said && !S.out && S.t > 10) tomorrow(); else if (S.out && !S.play) stop(); }
  }
}
function next() { S.pinned = false; if (S.step < 4) go(S.step + 1); else tomorrow(); }
const step = i => { stop(); S.pinned = false; go(i); };

/* ---------- controls ---------- */
$('places').innerHTML = P.map(p => `<button style="--c:${p.sky}"><i></i>${p.short || p.name}</button>`).join('');
$('steps').innerHTML = STEPS.map(([n], i) => `<li><button style="--h:${['#187a44', '#8aa531', '#f3c03e', '#ff7a2f', '#d4392b'][i]};--d:${[12, 14, 16, 18, 20][i]}">${n}</button></li>`).join('');
[...$('places').children].forEach((b, i) => b.addEventListener('click', () => { stop(); open(P[i]); }));
[...$('steps').children].forEach((li, i) => li.firstChild.addEventListener('click', () => step(i)));
$('back').addEventListener('click', () => step(S.step - 1)); $('next').addEventListener('click', () => { stop(); if (S.step === 4 && words && !S.said) { S.said = 1; chat(); } next(); });
$('play').addEventListener('click', () => { stop(); if (S.play) S.play = false; else if (S.step === 0) { if (S.hour >= S.p.open[1]) return go(0); S.play = true; } else if (S.step === 4 && !S.out || S.hour >= S.p.open[1]) { if (S.step !== 4) go(4); return tomorrow(); } else if (S.step === 4) S.play = true; else { go(4); return tomorrow(); } lamp(); });
$('hour').addEventListener('input', e => { stop(); S.play = false; if (S.step === 1) go(0), S.play = false; if (S.step === 4) S.out = true; S.hour = e.target.value / 6; if (S.step === 0) log(S.hour); lamp(); show(); });
$('what').addEventListener('click', e => { const k = e.target.dataset.x; if (!k) return; S.x[k] = !S.x[k]; e.target.setAttribute('aria-pressed', S.x[k]); const i = rows.length - 1; if (i >= 0 && !S.play) { const sent = rows[i].sent; rows[i] = M.reading(S.p, S.day, rows[i].h, S.x); rows[i].sent = sent; $('rows').lastElementChild.outerHTML = line(rows[i]); paint(i); } show(); });
$('wifi').addEventListener('click', () => wifi(!S.wifi)); $('save').addEventListener('click', save);
$('which').addEventListener('click', e => { const i = [...$('which').children].indexOf(e.target); if (i < 0) return; stop(); S.pinned = true; move(!!i); });
$('langs').innerHTML = LANGS.map(([l, n]) => `<button lang="${l}" data-l="${l}" aria-pressed="${l === S.lang}">${n}</button>`).join('');
$('langs').addEventListener('click', e => { const l = e.target.dataset.l; if (!l) return; S.lang = l; for (const b of $('langs').children) b.setAttribute('aria-pressed', b === e.target); chat(); });
$('hot').addEventListener('click', () => heat(!S.heat)); $('near').addEventListener('click', () => near(!S.near));
const run = () => { if (S.auto) S.hold = !S.hold; else { S.auto = true; S.hold = false; S.pinned = false; wifi(true); go(0); } lamp(); };
$('run').addEventListener('click', run);
const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
$('full').hidden = !document.documentElement.requestFullscreen; $('full').addEventListener('click', full); document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'range' && e.key.startsWith('Arrow')) return; const k = e.key.toLowerCase();
  if (k >= '1' && k <= '9' && k.length === 1) { stop(); open(P[k - 1]); } else if (k === 'arrowright' && S.step < 4) step(S.step + 1); else if (k === 'arrowleft' && S.step) step(S.step - 1); else if (k === ' ' && !e.target.closest('button, summary, a')) { e.preventDefault(); run(); } else if (k === 'h') heat(!S.heat); else if (k === 'f') full();
});
document.addEventListener('click', e => { const d = $('sample'); if (d.open && !d.contains(e.target)) d.open = false; });
$('next-day').addEventListener('pointermove', e => { if (S.lift < 1 || !G || S.auto) return; const [a, b] = S.p.open, x = (e.clientX - G.e.getBoundingClientRect().left - G.X0) / (G.X1 - G.X0); if (x < 0 || x > 1) return; S.hour = Math.min(b - 1, a + Math.floor(x * (b - a))); show(); });
new ResizeObserver(() => { if (S.step === 1) learn(S.days); if (S.step === 2) forecast(); if (S.step === 3) plan(); }).observe($('panel'));

/* ---------- start ---------- */
const [id, n] = location.hash.slice(1).split('-'), first = P.find(p => p.id === id) || P[0]; S.step = Math.min(4, Math.max(0, (n | 0) - 1)); open(first); requestAnimationFrame(tick);
// labels follow the logger as the room turns: [label, part of the logger, where the label sits, in its own widths and heights, and a gap in pixels]
const PINS = [['tag', 'box', -1, -.3, -30], ['c-ball', 'ball', -1, -1, -26], ['c-shield', 'shield', 0, -1, 26], ['c-box', 'box', 0, 0, 62]];
function pins() {
  const v = $('view'), W = v.clientWidth;
  for (const [e, spot, dx, dy, gap] of PINS) { const el = $(e), p = !el.hidden && R.project(spot); if (!p) continue; const w = el.offsetWidth, x = Math.min(W - w - 6, Math.max(6, p.x + w * dx + gap)); el.style.transform = `translate(${(x + v.offsetLeft).toFixed(1)}px,${(p.y + el.offsetHeight * dy + v.offsetTop).toFixed(1)}px)`; }
}
document.addEventListener('DOMContentLoaded', () => {
  const flat = () => { S.flat = true; R = null; $('hot').hidden = $('near').hidden = true; const t = $('tag'); t.style.transform = ''; t.style.cssText += ';left:auto;right:16px;top:72px'; still(); };
  try { if (window.Room3D && window.Rooms) R = Room3D($('view'), { onDraw: pins, onFail: flat, force: /[?&]force/.test(location.search) }); else flat(); } catch { flat(); }
  if (!R) return; R.open(Rooms[S.p.id]); show();
  // small pictures of the other rooms, drawn here when there is time
  const box = [...$('places').querySelectorAll('i')], idle = window.requestIdleCallback || (f => setTimeout(f, 200)); let i = 0;
  const thumb = () => { if (!R || i >= P.length) return; const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), w = Math.round(box[i].clientWidth * k), h = Math.round(box[i].clientHeight * k); c.width = w; c.height = h; try { c.getContext('2d').putImageData(R.picture(Rooms[P[i].id], w, h, {}, { wide: 1.02, high: 1.02 }), 0, 0); box[i].replaceWith(c); } catch { return; } i++; idle(thumb, { timeout: 900 }); };
  setTimeout(() => idle(thumb, { timeout: 900 }), 700);
});
addEventListener('load', () => navigator.serviceWorker?.register('offline.js', { scope: 'lab.html' }).catch(() => {}));
})();
