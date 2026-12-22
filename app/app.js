{
/* Fonts load last, so a slow connection never holds the page back. */
const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..800&family=Anek+Devanagari:wght@400..800&family=Anek+Gujarati:wght@400..800&display=swap'; document.head.append(fl);
const H = window.Heat, D = window.SIMMMER_DEMO, EV = window.SIMMMER_EVIDENCE, ST = window.SIMMMER_STATIONS, W = window.SIMMMER_WORDS;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('simmmer.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('simmmer.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const clock = h => `${(h + 11) % 12 + 1} ${h % 24 < 12 ? 'AM' : 'PM'}`;
const span = ([a, b]) => a % 24 < 12 === b % 24 < 12 ? `${(a + 11) % 12 + 1} to ${clock(b)}` : `${clock(a)} to ${clock(b)}`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const dayOf = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d + n); };
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (d, o, l = 'en-IN') => d.toLocaleDateString(l, o);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

/* ---------- example site: real Ahmedabad weather, SIMULATED kitchen ---------- */
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const bump = (h, c, w) => Math.exp(-(((h - c) / w) ** 2));
// Invented stove line: follows the outdoor weather, plus two cooking peaks. Peaks land inside the
// 29.0 to 34.8 °C WBGT that Venugopal et al. 2015 measured in hotel kitchens in the hotter season.
function simulatedLogger(i) {
  const t = D.t[i], td = D.td[i]; if (t == null || td == null) return null;
  const h = i % 24, cook = Math.min(1, bump(h, 12.5, 1.9) + 0.85 * bump(h, 20, 1.6));
  const ta = 0.8 * t + 0.2 * 30 + 1.5 + 3 * cook + 0.4 * rnd(i);
  const dew = td + 1 + 1.8 * cook + 0.4 * rnd(i + 5000);
  return { h, ta, td: Math.min(dew, ta), tg: ta + 1.8 + 4.5 * cook + 0.4 * rnd(i + 9000) };   // tg: 50 mm globe
}
const readings = (r, ft, ftd, v) => ({ h: r.h, d: { ta: r.ta - ft, td: r.td - ftd, g: H.standardGlobe(r.tg, r.ta, v) - r.ta } });

/* ---------- state ---------- */
const state = Object.assign({ src: 'demo', today: 37, weeks: 3, site: 'Kitchen, stove line', from: 6, to: 23, work: 349, heavy: 3, air: 0.3, accl: true, lang: 'gu', lat: 23.03, lon: 72.58 }, store.get('set', {}));
const S = state; S.src = 'demo'; let live = null, day = 0, cur = null;

const fit = (from, to, v) => { const rows = []; for (let i = from * 24; i < to * 24; i++) { const r = simulatedLogger(i), [ft, ftd] = D.f[1]; if (r && ft[i] != null && ftd[i] != null) rows.push(readings(r, ft[i], ftd[i], v)); } return H.learnSite(rows); };
function model(S = state) {
  const v = S.air, days = [];
  if (S.src === 'demo') {
    const site = fit(S.today + 1 - 7 * S.weeks, S.today + 1, v);
    for (let L = 1; L <= 5; L++) {
      const [ft, ftd] = D.f[L], hrs = [];
      for (let h = 0; h < 24; h++) {
        const i = (S.today + L) * 24 + h, r = simulatedLogger(i), ok = ft[i] != null && ftd[i] != null;
        hrs.push({ h, w: ok ? H.siteWbgt(ft[i], ftd[i], h, site, v) : NaN, pub: ok ? H.wbgtIndoor(ft[i], Math.min(ftd[i], ft[i]), ft[i], v) : NaN,
          seen: r ? H.wbgtIndoor(r.ta, r.td, H.standardGlobe(r.tg, r.ta, v), v) : NaN });
      }
      days.push({ date: dayOf(D.start.slice(0, 10), S.today + L), hrs });
    }
    return { days, learned: S.weeks > 0 };
  }
  if (!live) return null;
  const site = H.learnSite(live.pairs.map(p => readings(p.r, p.ft, p.ftd, v)));
  for (const d of live.days) days.push({ date: d.date, hrs: d.hrs.map(x => ({ h: x.h, w: H.siteWbgt(x.t, x.td, x.h, site, v), pub: H.wbgtIndoor(x.t, Math.min(x.td, x.t), x.t, v), seen: NaN })) });
  return { days, learned: site.n > 0, n: site.n };
}
const place = () => S.src === 'live' && !(live?.pairs.length) ? `${live?.name || 'Your city'}, outdoors in the shade` : S.site;
const shift = hrs => hrs.filter(x => x.h >= S.from && x.h < S.to);
const hot = p => p.level === 2 ? p.highSpans : p.level === 1 ? p.cautionSpans : [];

/* ---------- plan ---------- */
const ICON = {
  clock: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="18"/><path d="M24 13v11l7 5"/></svg>',
  rest: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="19" cy="9" r="4.5" fill="currentColor" stroke="none"/><path d="M10 14v28M10 30h20v12M19 17v11h10l5 13M19 20l9 4"/></svg>',
  water: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 7h26l-4 35H15z" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M14 22h20l-2 17H16z" fill="#2f74d0"/></svg>' };
function steps(p) {
  const out = [];
  out.push(['clock', `Do the ${S.heavy} heaviest hours ${list(p.heavySpans.map(span))}`, 'These are the coolest hours of this shift. Move the work, keep the pay.']);
  if (p.level === 2) out.push(['rest', `Rest ${p.rest} minutes every hour, ${list(p.highSpans.map(span))}`, 'Take the breaks away from the stove or out of the sun. Count them as paid time.']);
  else if (p.level === 1) out.push(['rest', `Allow extra rest ${list(p.cautionSpans.map(span))}`, 'Let people step away from the heat when they need to.']);
  else if (!cur.learned) out.push(['rest', 'Do not treat this as an all-clear', 'Outdoor shade stays under the caution level, but stoves, ovens and tin roofs add heat.']);
  else out.push(['rest', 'Normal breaks are enough', 'No hour of this shift reaches the caution level.']);
  out.push(['water', p.level ? 'Cool water within reach, about 300 ml each hour' : 'Keep drinking water within reach', p.level ? 'Someone who is dizzy, confused or stops sweating needs to stop work and get help at once.' : 'Check again tomorrow evening.']);
  return out;
}
function drawPlan() {
  const m = model(); cur = null; $('demoCtl').hidden = S.src !== 'demo'; $('liveCtl').hidden = $('cityBox').hidden = $('liveMsg').hidden = S.src !== 'live';
  document.querySelectorAll('[data-src]').forEach(b => b.setAttribute('aria-pressed', b.dataset.src === S.src));
  $('todayOut').textContent = fmt(dayOf(D.start.slice(0, 10), +S.today), { day: 'numeric', month: 'long', year: 'numeric' });
  $('weeksOut').textContent = S.weeks == 0 ? 'no time yet' : S.weeks == 1 ? '1 week' : S.weeks + ' weeks';
  $('srcTag').textContent = S.src === 'demo' ? 'Example. Real Ahmedabad weather, made-up kitchen.' : 'Live forecast from Open-Meteo.';
  if (!m || !m.days.length) {
    $('where').textContent = ''; $('headline').textContent = 'Pick your city to see its heat'; $('subline').textContent = '';
    for (const id of ['days', 'bars', 'steps', 'check']) $(id).innerHTML = ''; $('strict').textContent = $('us').textContent = ''; $('copyPlan').disabled = true; return;
  }
  day = Math.min(day, m.days.length - 1);
  $('days').innerHTML = m.days.map((d, i) => { const p = H.shiftPlan(shift(d.hrs), S.heavy); return `<button data-i="${i}" aria-pressed="${i === day}">${fmt(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}<small>${p ? `<i class="shape s${p.level}"></i>${m.learned || p.level ? ['Normal', 'Caution', 'High heat'][p.level] : 'Outdoors only'}` : 'No data'}</small></button>`; }).join('');
  const d = m.days[day], hrs = shift(d.hrs), p = H.shiftPlan(hrs, S.heavy);
  $('where').textContent = `${place()}, ${fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}`;
  $('copyPlan').disabled = !p;
  if (!p) { $('headline').textContent = 'No forecast for this day'; $('subline').textContent = 'Pick another day.'; for (const id of ['bars', 'steps', 'check']) $(id).innerHTML = ''; $('strict').textContent = $('us').textContent = ''; return; }
  const hs = hot(p); cur = { p, d, learned: m.learned };
  $('headline').textContent = p.level === 0 ? (m.learned ? 'Normal heat all shift' : 'Outdoor heat only, for now') : `${p.level === 2 ? 'High heat' : 'Caution'} ${list(hs.map(span))}`;
  const miss = p.peak.w - p.peak.pub;
  $('subline').textContent = m.learned ? `Hottest around ${clock(p.peak.h)}.${miss >= .5 ? ` The city forecast alone would miss ${miss.toFixed(1)} °C of that heat.` : ''}` : 'This is the city forecast. Heat from stoves or a tin roof is missing until a sensor has been there, so it may be hotter where you work.';
  const vals = hrs.flatMap(x => [x.w, x.pub]).filter(Number.isFinite), lo = Math.floor(Math.min(...vals)) - 2, hi = Math.max(34, Math.ceil(Math.max(...vals))) + .3, y = v => Math.max(0, (v - lo) / (hi - lo) * 100);
  $('bars').innerHTML = hrs.map(x => { const b = Number.isFinite(x.w) ? H.momBand(x.w).level : 0; return `<div class="bar${p.heavy.includes(x.h) ? ' hv' : ''}" title="${clock(x.h)}: ${Number.isFinite(x.w) ? x.w.toFixed(1) + ' °C here, ' + x.pub.toFixed(1) + ' from the city forecast alone' : 'no data'}"><div class="t">${Number.isFinite(x.w) ? `<div class="f l${b}" style="height:${y(x.w)}%">${Math.round(x.w * 10) / 10}</div><div class="p" style="bottom:${y(x.pub)}%"></div>` : ''}</div><div class="x">${(x.h + 11) % 12 + 1}${x.h < 12 ? 'a' : 'p'}</div></div>`; }).join('');
  $('bars').setAttribute('aria-label', 'Heat score by hour: ' + hrs.map(x => `${clock(x.h)} ${Number.isFinite(x.w) ? x.w.toFixed(1) : 'no data'}`).join(', '));
  $('steps').innerHTML = steps(p).map(([i, a, b]) => `<li>${ICON[i]}<div><b>${a}</b>${b}</div></li>`).join('');
  const lim = H.nioshLimit(+S.work, S.accl), over = p.hours.filter(x => x.w > lim).length, stop = p.hours.filter(x => H.nioshRest(x.w, +S.work, S.accl) === null).length;
  $('us').textContent = over ? `A stricter US limit would call for extra care in ${over} of these ${p.hours.length} hours.` : '';
  $('strict').textContent = `The rest rule is Singapore's, written for heavy outdoor work and borrowed here. The stricter US NIOSH limit for this work is ${lim.toFixed(1)} °C. ${over} of ${p.hours.length} hours pass it${stop ? `, and in ${stop} of those even 45 minutes of rest an hour is not enough, so the place itself needs cooling or ventilation` : ''}.`;
  if (S.src === 'demo') {
    const c = m.days.map(x => { const s = shift(x.hrs).filter(z => Number.isFinite(z.seen) && Number.isFinite(z.w)); return s.length ? { d: x.date, f: Math.max(...s.map(z => z.w)), p: Math.max(...s.map(z => z.pub)), o: Math.max(...s.map(z => z.seen)) } : null; }).filter(Boolean);
    const e = k => mean(c.map(x => Math.abs(x[k] - x.o))).toFixed(1);
    $('check').innerHTML = `<p>Over these ${c.length} days the daily peak was off by ${e('f')} °C on average${S.weeks > 0 ? `, against ${e('p')} °C for the city forecast alone` : ', because no sensor has been here'}. The kitchen readings are made up, so this shows how the check works. It is not a result.</p><table><thead><tr><th>Day</th><th>Simmmer</th><th>City forecast</th><th>Kitchen, made up</th></tr></thead><tbody>${c.map(x => `<tr><td>${fmt(x.d, { weekday: 'short', day: 'numeric' })}</td><td>${x.f.toFixed(1)}</td><td>${x.p.toFixed(1)}</td><td>${x.o.toFixed(1)}</td></tr>`).join('')}</tbody></table>`;
  } else $('check').innerHTML = `<p>${m.learned ? `The plan uses ${m.n} sensor hours matched to past forecasts. Keep the sensor running and load a new file to compare the next days.` : 'This check starts when you add a sensor file.'}</p>`;
}
function message() {
  const { p, d } = cur;
  return [`Simmmer heat plan, ${fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}`, place(), $('headline').textContent, ...steps(p).map(s => '- ' + s[1]), S.src === 'demo' ? '(Example with made-up kitchen readings)' : '(Estimate for planning)', 'Can you do this? Reply YES or NO'].join('\n');
}
async function copy(text, el, done) {
  try { await navigator.clipboard.writeText(text); el.textContent = done; }
  catch { el.innerHTML = ''; const t = document.createElement('textarea'); t.rows = 6; t.value = text; t.readOnly = true; t.setAttribute('aria-label', 'Text to copy'); el.append('Copying is blocked here. Select the text and copy it:', t); t.select(); }
}

/* ---------- live forecast ---------- */
let asked = 0;
async function loadLive() {
  const me = ++asked, city = ST.find(x => x.lat === +$('lat').value && x.lon === +$('lon').value);
  live = null; drawPlan();
  const msg = $('liveMsg'), lat = +$('lat').value, lon = +$('lon').value;
  if (!$('lat').value.trim() || !$('lon').value.trim() || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) { msg.textContent = 'Latitude must be -90 to 90 and longitude -180 to 180.'; return; }
  let log = { rows: [], bad: [] };
  if ($('csv').files[0]) { try { log = H.parseLogger(await $('csv').files[0].text()); } catch (e) { msg.textContent = e.message; return; } if (!log.rows.length) { msg.textContent = 'No usable readings in that file.'; return; } }
  msg.textContent = 'Getting the forecast…';
  try {
    const v = 'temperature_2m,dew_point_2m,temperature_2m_previous_day1,dew_point_2m_previous_day1';
    const r = await fetch(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${v}&past_days=60&forecast_days=6&timezone=auto`);
    if (!r.ok) throw new Error('status ' + r.status);
    const body = await r.json(); if (me !== asked) return;
    const j = body.hourly, ix = new Map(j.time.map((t, i) => [t.slice(0, 13), i])), acc = new Map();
    for (const x of log.rows) { const k = `${x.date}T${String(x.h).padStart(2, '0')}`; if (!acc.has(k)) acc.set(k, []); acc.get(k).push(x); }
    const pairs = [];
    for (const [k, a] of acc) {
      const i = ix.get(k), ft = j.temperature_2m_previous_day1[i], ftd = j.dew_point_2m_previous_day1[i]; if (ft == null || ftd == null) continue;
      const ta = mean(a.map(x => x.ta)); pairs.push({ ft, ftd, r: { h: a[0].h, ta, td: H.dewPoint(ta, mean(a.map(x => x.rh))), tg: mean(a.map(x => x.tg)) } });
    }
    const now = isoOf(new Date()), by = {};
    j.time.forEach((t, i) => { const d = t.slice(0, 10); if (d > now && j.temperature_2m[i] != null && j.dew_point_2m[i] != null) (by[d] ??= []).push({ h: +t.slice(11, 13), t: j.temperature_2m[i], td: j.dew_point_2m[i] }); });
    live = { pairs, name: city?.name || 'Your place', days: Object.entries(by).slice(0, 5).map(([d, hrs]) => ({ date: dayOf(d, 0), hrs })) }; day = 0;
    msg.textContent = log.rows.length ? `Forecast loaded. ${pairs.length} sensor hours matched${log.bad.length ? `, ${log.bad.length} unreadable, starting at line ${log.bad[0]}` : ''}.` : 'Forecast loaded.';
    drawPlan();
  } catch (e) { if (me === asked) msg.textContent = 'The forecast service could not be reached. Check the internet connection, then pick the city again.'; }
}

/* ---------- board ---------- */
const n12 = h => (h + 11) % 12 + 1;
const whenText = (hs, l) => hs.map(([a, b]) => W[l].when(l === 'en' ? clock(a) : `${W[l].part(a)} ${n12(a)}`, l === 'en' ? clock(b) : `${W[l].part(b)} ${n12(b)}`));
function boardHtml(p, date, l, example) {
  const w = W[l], hs = hot(p), [r1, r2] = w.rest(p.rest);
  return `<div class="d"><span>${w.day}</span><span>${fmt(date, { day: 'numeric', month: 'long' }, w.date)}</span></div><div class="h l${p.level}"><strong><i class="shape s${p.level}"></i>${hs.length ? hs.map(([a, b]) => `<span class="hr">${n12(a)} – ${n12(b)}</span>`).join('') : w.lv[0]}</strong>${hs.length ? `<span>${w.lv[p.level]}</span>` : ''}</div><div class="pics"><div>${ICON.rest}<b>${r1}</b><small>${r2}</small></div><div>${ICON.water}<b>${w.water[0]}</b><small>${w.water[1]}</small></div></div>${example ? `<p lang="en" class="ex">${example === true ? 'Example, made-up kitchen' : example}</p>` : ''}`;
}
function drawBoard() {
  $('say').disabled = $('print').disabled = !cur?.learned;
  if (!cur?.learned) { $('board').innerHTML = '<div style="padding:40px"><p style="max-width:none">No board yet. A sensor needs to visit this workplace first, because an outdoor forecast could tell workers it is safe when it is not.</p><button data-src="demo">Show the example kitchen</button></div>'; $('voice').textContent = ''; return; }
  const { p, d } = cur, w = W[S.lang], hs = hot(p), when = whenText(hs, S.lang);
  $('board').lang = S.lang; $('board').innerHTML = boardHtml(p, d.date, S.lang, S.src === 'demo');
  $('voice').textContent = w.say(S.site, p.rest, p.level, when.join(w.and)); $('voice').lang = S.lang; $('sayMsg').textContent = '';
}
function speak() {
  const s = window.speechSynthesis, tag = W[S.lang].tag;
  const v = s?.getVoices().find(x => x.lang.replace('_', '-').startsWith(tag.slice(0, 2)));
  if (!s || !v) { $('sayMsg').textContent = 'This device has no voice for this language. Read the text below aloud, or record it once on a phone.'; return; }
  s.cancel(); const u = new SpeechSynthesisUtterance($('voice').textContent); u.lang = tag; u.voice = v; u.rate = .9; s.speak(u); $('sayMsg').textContent = 'Playing.'; u.onend = () => { $('sayMsg').textContent = ''; };
}

/* ---------- replay ---------- */
let rp = null, RP = null;
function drawReplay() {
  if (!RP) {   // 300 KB, so it loads only when this page is opened
    if (window.SIMMMER_REPLAY) RP = window.SIMMMER_REPLAY;
    else { if (!$('rdata')) { $('rstats').textContent = 'Loading the season…'; const t = document.createElement('script'); t.id = 'rdata'; t.src = 'data/replay.js'; t.onload = drawReplay; t.onerror = () => { t.remove(); $('rstats').textContent = 'The season data did not load. Check the connection and open this page again.'; }; document.body.append(t); } return; }
  }
  const s = RP.stations.find(x => x.id === $('stn').value), L = $('lead').value, [pub, cor] = s.f[L], o = s.obs, days = o.map((v, i) => i).filter(i => o[i] != null && pub[i] != null && cor[i] != null);
  const err = a => mean(days.map(i => Math.abs(a[i] - o[i]))), dz = days.filter(i => o[i] >= 41), hit = a => dz.filter(i => a[i] >= 41).length, ep = err(pub), ec = err(cor);
  $('rstats').innerHTML = `<div><b>${ec.toFixed(1)} °C</b>average miss, corrected. Public forecast: ${ep.toFixed(1)} °C</div><div><b>${Math.abs(100 * (1 - ec / ep)).toFixed(0)}% ${ec <= ep ? 'closer' : 'worse'}</b>${ec <= ep ? 'than the public forecast here' : 'than the public forecast here. The correction does not help everywhere'}</div>${dz.length ? `<div><b>${hit(cor)} of ${dz.length}</b>danger days caught. Public forecast: ${hit(pub)}</div>` : '<div><b>None</b>No danger days measured here</div>'}`;
  const svg = $('rchart'), w = svg.clientWidth || 700, h = 340, all = days.flatMap(i => [o[i], pub[i], cor[i]]).concat(41), lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.ceil(Math.max(...all) / 5) * 5;
  const X = i => 34 + i * (w - 44) / 121, Y = v => 312 - (v - lo) / (hi - lo) * 298;
  const path = a => { let s = '', on = false; a.forEach((v, i) => { if (v == null) on = false; else { s += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); on = true; } }); return s; };
  let g = ''; for (let v = lo; v <= hi; v += 5) g += `<line x1="34" x2="${w - 10}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v) + 4}">${v}</text>`;
  [['March', 0], ['April', 31], ['May', 61], ['June', 92]].forEach(([n, i]) => { g += `<text x="${X(i)}" y="334">${n}</text>`; });
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = g + `<line x1="34" x2="${w - 10}" y1="${Y(41)}" y2="${Y(41)}" stroke="var(--r)" stroke-width="1.5" stroke-dasharray="6 4"/>` + [[pub, 'var(--blue)', 1.8], [cor, 'var(--or)', 2.2], [o, 'var(--obs)', 2.2]].map(([a, c, k]) => `<path d="${path(a)}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linejoin="round"/>`).join('') + '<line id="rx" y1="14" y2="312" stroke="var(--soft)" visibility="hidden"/>';
  rp = { X, w, o, pub, cor };
}
function hover(e) {
  if (!rp) return; const r = $('rchart').getBoundingClientRect(), i = Math.max(0, Math.min(121, Math.round((e.clientX - r.left - 34) * 121 / (rp.w - 44)))), f = v => v == null ? 'no data' : v.toFixed(1) + ' °C', t = $('rtip');
  $('rx').setAttribute('x1', rp.X(i)); $('rx').setAttribute('x2', rp.X(i)); $('rx').setAttribute('visibility', 'visible');
  t.innerHTML = `<b>${fmt(dayOf(RP.start, i), { day: 'numeric', month: 'long' })}</b><br>Measured ${f(rp.o[i])}<br>Corrected ${f(rp.cor[i])}<br>Public ${f(rp.pub[i])}`; t.hidden = false;
  t.style.left = Math.min(Math.max(0, rp.X(i) + 12), rp.w - t.offsetWidth) + 'px';
}

/* ---------- evidence ---------- */
function drawEvidence() {
  const bar = (n, v, max, c, u) => `<div class="hb"><span>${n}</span><i style="width:${v / max * 100}%;background:${c}"></i><em>${u(v)}</em></div>`, deg = v => v.toFixed(2), pc = v => Math.round(v * 100) + '%';
  const L = EV.lead[1], a = EV.inapp, d = EV.danger[1], cuts = EV.cut.map(c => Math.round(c[0]));
  $('evid').innerHTML = `<h1>Our forecast came ${Math.min(...cuts)} to ${Math.max(...cuts)}% closer than the public one</h1>
  <p class="lead">We kept the 2026 hot season hidden while the model learned. Then we compared its forecasts with the heat measured at 46 Indian weather stations, and with the public forecast for the same days.</p>
  <div class="stats"><div><b>${EV.better} of 46</b>stations where ours was closer, 2 days ahead</div><div><b>${pc(d.m2[1])}</b>of our danger warnings were false alarms. Public forecast: ${pc(d.m0[1])}</div><div><b>${pc(d.m2[0])}</b>of danger days caught, the same as the public forecast</div></div>
  <h2>What this does not prove yet</h2><p>These are weather stations, not kitchens. No workplace has been measured, and we have not shown that anyone's health improves. The sensor comes next.</p>
  <div class="row"><a class="btn main" href="#replay">Check any city yourself</a></div>
  <details><summary>All the numbers</summary>
  <p style="margin-top:18px">The Phase 1 deck said 18 to 22%, from 27 stations. The later run covers all 46 qualifying stations, so these numbers replace the older ones. The gain is clear of chance across stations on all 5 forecast days.</p>
  <div class="evg">
  <div><h2>Average miss, 2 days ahead</h2>${bar('Public forecast', L.m0, 2.6, 'var(--blue)', deg)}${bar('Same as 2 days ago', L.p, 2.6, 'var(--soft)', deg)}${bar('Simple correction', L.m1, 2.6, 'var(--tan)', deg)}${bar('Our model', L.m2, 2.6, 'var(--or)', deg)}<p class="note">Daily maximum heat index, °C. ${EV.days.toLocaleString('en-IN')} station days.</p></div>
  <div><h2>What a few weeks of a logger adds</h2>${bar('No logger', EV.inapp0.mae, 2.6, 'var(--blue)', deg)}${a.filter(x => [1, 3, 6].includes(x.K)).map(x => bar(x.K === 1 ? '1 week' : x.K + ' weeks', x.mae, 2.6, 'var(--or)', deg)).join('')}<p class="note">The method this app runs, with weather stations standing in for workplaces and a simulated logger. Average miss in °C, 2 days ahead. The gain is clear of chance from 4 weeks on, not at 1 to 3 weeks. We added this method after the test season had been seen.</p></div>
  <div><h2>Danger days caught, 2 days ahead</h2>${bar('Public forecast', d.m0[0], 1, 'var(--blue)', pc)}${bar('Our model', d.m2[0], 1, 'var(--or)', pc)}${bar('Public, from 13 April', EV.inapp0.hit, 1, 'var(--blue)', pc)}${bar('App after 6 weeks', a.at(-1).hit, 1, 'var(--or)', pc)}<p class="note">Heat index of 41 °C or more. False alarms: public ${pc(d.m0[1])}, our model ${pc(d.m2[1])}, app ${pc(a.at(-1).fa)}, against ${pc(EV.inapp0.fa)} for the public forecast in the same weeks. The last two rows cover 13 April to 30 June only.</p></div>
  <div><h2>Where it does not win</h2><p>One day ahead, “same as today” is closer: ${EV.lead[0].p} against ${EV.lead[0].m2} °C.</p><p>On days of 40 °C or more our model catches ${pc(EV.hot2.m2)}. The public forecast catches ${pc(EV.hot2.m0)}, because the correction smooths the daily peak.</p><p>Our model catches no more danger days than the public forecast. Its gain is fewer false alarms.</p><p>These are weather stations. No workplace, no logger and no health effect has been measured.</p></div></div>
  <h2 style="margin-top:44px">All five days</h2><div class="scroll"><table><thead><tr><th>Days ahead</th><th>Public</th><th>Our model</th><th>Closer by</th><th>Same as before</th></tr></thead><tbody>${EV.lead.map((x, i) => `<tr><td>${i + 1}</td><td>${deg(x.m0)}</td><td>${deg(x.m2)}</td><td>${cuts[i]}%</td><td>${deg(x.p)}</td></tr>`).join('')}</tbody></table></div></details>`;
}

/* ---------- user tests ---------- */
const F = ['role', 'site', 'shown', 'hours', 'act', 'pay', 'quote', 'change'];
let tests = store.get('tests', []);
function drawTests() {
  const n = tests.length, c = (k, v) => tests.filter(t => t[k].startsWith(v)).length, asked = k => tests.filter(t => t[k]).length;
  $('tstats').innerHTML = `<div><b>${n}</b>${n === 1 ? 'person' : 'people'} tested</div>` + (asked('hours') ? `<div><b>${c('hours', 'Yes, first')} of ${asked('hours')}</b>read the hot hours first time</div>` : '') + (asked('act') ? `<div><b>${c('act', 'Yes')} of ${asked('act')}</b>would change the shift</div>` : '');
  $('tlist').innerHTML = n ? tests.map((t, i) => `<div class="test"><p><b>${esc(t.role)}</b>${t.site ? ', ' + esc(t.site) : ''}. Saw: ${esc(t.shown)}. ${esc(t.date)}</p>${t.quote ? `<blockquote>${esc(t.quote)}</blockquote>` : ''}${t.change ? `<p>We will change: ${esc(t.change)}</p>` : ''}<button data-del="${i}">Delete</button></div>`).reverse().join('') : '<p>No tests yet. The judges ask who you tested with, what you learned and what you changed, and this log keeps all three.</p>';
  $('t-copy').disabled = !n;
}
function saveTest() {
  if (!$('t-ok').checked) { $('t-msg').textContent = 'Ask for their agreement first, then tick the box.'; return; }
  const t = { date: isoOf(new Date()) }; F.forEach(k => { t[k] = $('t-' + k).value.trim(); });
  tests.push(t); const ok = store.set('tests', tests);
  $('t-msg').textContent = ok ? 'Saved.' : 'This browser cannot save. Copy the CSV before you close the page.';
  ['hours', 'act', 'pay', 'quote', 'change'].forEach(k => { $('t-' + k).value = ''; }); $('t-ok').checked = false; store.set('draft', {}); drawTests();
}
const cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };

/* ---------- wiring ---------- */
const views = ['home', 'plan', 'board', 'replay', 'evidence', 'testing'];
function route() {
  const id = location.hash.slice(1), v = views.includes(id) ? id : 'home', part = v === 'home' && id !== 'home' && $('v-home').querySelector('#' + CSS.escape(id || 'home'));
  views.forEach(x => { $('v-' + x).hidden = x !== v; });
  document.querySelectorAll('nav a').forEach(a => { if (v !== 'home' && a.hash === '#' + (v === 'replay' ? 'evidence' : v)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (v === 'board') drawBoard(); if (v === 'replay') drawReplay();
  if (part) part.scrollIntoView(); else window.scrollTo(0, 0);
}
function showCity(id) {
  $('city').value = id; S.src = 'live'; day = 0; location.hash = '#plan'; $('city').dispatchEvent(new Event('change'));
}
for (const [id, a, b] of [['from', 0, 23], ['to', 1, 24]]) $(id).innerHTML = Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}">${clock(a + i)}</option>`).join('');
for (const k of ['today', 'weeks', 'site', 'from', 'to', 'work', 'heavy', 'air', 'lat', 'lon', 'lang']) {
  $(k).value = S[k]; const num = !['site', 'lang'].includes(k);
  $(k).addEventListener(['today', 'weeks', 'site'].includes(k) ? 'input' : 'change', () => {
    S[k] = num ? +$(k).value : $(k).value;
    if (S.to <= S.from) { if (k === 'from') S.to = S.from + 1; else S.from = S.to - 1; $('from').value = S.from; $('to').value = S.to; }
    store.set('set', S); if (k === 'lang') drawBoard(); else drawPlan();
  });
}
$('accl').checked = S.accl; $('accl').addEventListener('change', () => { S.accl = $('accl').checked; store.set('set', S); drawPlan(); });
$('days').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { day = +b.dataset.i; drawPlan(); $('days').children[day].focus({ preventScroll: true }); } });
$('copyPlan').addEventListener('click', () => cur && copy(message(), $('planMsg'), 'Copied. Paste it into WhatsApp or SMS.'));
const cities = [...ST].sort((a, b) => a.name.localeCompare(b.name));
$('city').innerHTML = '<option value="">Pick a city</option>' + cities.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
$('city').addEventListener('change', () => {
  const c = cities.find(x => x.id === $('city').value); if (!c) return;
  $('lat').value = S.lat = c.lat; $('lon').value = S.lon = c.lon; $('csv').value = ''; store.set('set', S); loadLive();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-src]'); if (b) { S.src = b.dataset.src; day = 0; drawPlan(); if (!$('v-board').hidden) drawBoard(); }
});
$('load').addEventListener('click', () => { const c = cities.find(x => x.lat === +$('lat').value && x.lon === +$('lon').value); $('city').value = c?.id || ''; window.scrollTo(0, 0); loadLive(); });
$('say').addEventListener('click', speak);
$('print').hidden = window.self !== window.top; $('print').addEventListener('click', () => window.print());
$('stn').innerHTML = ST.map(s => `<option value="${s.id}"${s.name === 'Chennai' ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
$('stn').addEventListener('change', drawReplay); $('lead').addEventListener('change', drawReplay);
$('rchart').addEventListener('pointermove', hover); $('rchart').addEventListener('pointerdown', hover);
$('rchart').addEventListener('pointerleave', () => { $('rtip').hidden = true; $('rx')?.setAttribute('visibility', 'hidden'); });
const ro = new ResizeObserver(() => { if (!$('v-replay').hidden) drawReplay(); }); ro.observe($('rchart').parentElement);
const draft = store.get('draft', {}); F.forEach(k => { if (draft[k]) $('t-' + k).value = draft[k]; });
$('tform').addEventListener('input', () => store.set('draft', Object.fromEntries(F.map(k => [k, $('t-' + k).value]))));
$('t-save').addEventListener('click', saveTest);
$('tlist').addEventListener('click', e => { const i = e.target.dataset?.del; if (i == null) return; if (e.target.textContent === 'Delete') { e.target.textContent = 'Tap again to delete'; return; } tests.splice(+i, 1); store.set('tests', tests); drawTests(); });
$('t-copy').addEventListener('click', () => copy([['date', ...F].join(','), ...tests.map(t => ['date', ...F].map(k => cell(t[k])).join(','))].join('\r\n'), $('t-msg'), 'Copied. Paste it into a spreadsheet.'));
for (const id of ['ctl', 'tform']) $(id).addEventListener('submit', e => e.preventDefault());
window.speechSynthesis?.getVoices();
drawPlan(); drawEvidence(); drawTests(); 
window.SimmmerHome({ H, $, esc, model, boardHtml, ST, showCity, clock, span, list, kitchen: () => fit(17, 38, 0.3) });
window.addEventListener('hashchange', route); route();
}
