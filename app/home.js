/* First page: the 3D scene with its sample log, the cost estimate, the live city result, the worker board and the 46 places. */
window.SimmmerHome = function ({ H, $, esc, model, boardHtml, planFor, ST, showCity, clock, span, list, kitchen }) {
  /* one day in the example kitchen, from the same model the plan page uses */
  const day = model({ src: 'demo', today: 37, weeks: 3, air: 0.3 }).days[0];
  /* board */
  const board = l => { const p = planFor(day.hrs.filter(x => x.h >= 6 && x.h < 23), 3); $('hboard').lang = l; $('hboard').innerHTML = boardHtml(p, day.date, l, true); document.querySelectorAll('[data-hl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hl === l)); };
  document.querySelectorAll('[data-hl]').forEach(b => b.addEventListener('click', () => board(b.dataset.hl))); board('hi');

  /* 46 places */
  const gain = s => Math.round(100 * (1 - s.cor / s.pub)), srt = [...ST].sort((a, b) => a.name.localeCompare(b.name)), hues = ['food', 'repairs', 'company'];
  let k = 0;
  $('cities').innerHTML = srt.map(s => { const on = s.cor < s.pub, c = gain(s); return `<li><button class="street${on ? ' street--' + hues[k++ % 3] : ' street--no'}" data-city="${s.id}" data-8b-motion="lit" data-8b-enter="86% toggle"><span class="m-text-2 street__name">${esc(s.name)}</span>${on && c >= 1 ? `<span class="m-text-4 street__hours">${c}%</span>` : ''}</button></li>`; }).join('');
  $('cities').addEventListener('click', e => { const b = e.target.closest('[data-city]'); if (b) showCity(b.dataset.city); });

  /* 3D scene: four steps, chosen by how far the pinned part has scrolled */
  const top = $('top'), steps = [...top.querySelectorAll('.scene__step')], still = $('modelStill'), pins = [...$('pins').children];
  const POSE = [{ explode: 0, heat: .2, turn: -26, tilt: 8 }, { explode: 1, heat: .2, turn: -24, tilt: 9 }, { explode: 0, heat: 1, turn: -38, tilt: 4 }, { explode: 0, heat: .35, turn: -14, tilt: 8 }];
  let step = -1, L = null;
  function pose() {
    if (L) L.set(POSE[step]); else { const s = step === 1 ? 'logger-open.webp' : 'logger.webp'; if (!still.src.endsWith(s)) still.src = s; }
  }
  function onScroll() {
    const r = top.getBoundingClientRect(), n = Math.max(0, Math.min(3, Math.floor(-r.top / Math.max(1, r.height - innerHeight) * 4)));
    if (n === step || r.bottom < 0) return;
    step = n; steps.forEach((x, i) => x.classList.toggle('on', i === n)); top.dataset.at = n; if (n === 2) clockNow = Math.max(clockNow, 772); pose();
  }
  let clockNow = 625; addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // The model comes after the page is readable. No graphics chip: the still pictures stay.
  const lite = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
  const start3d = () => { const t = document.createElement('script'); t.src = 'logger3d.js'; t.onload = () => {
    const placePins = l => { if (step !== 1) return; pins.forEach(p => { const q = l.project(p.dataset.pin); if (q) { p.style.left = q.x + 'px'; p.style.top = q.y + 'px'; } }); };
    L = window.Logger3D($('modelCanvas'), { sway: true, onDraw: placePins, force: /force3d/.test(location.search), onFail: () => { L = null; $('model').classList.remove('is3d'); pose(); } });
    if (L) { pose(); $('model').classList.add('is3d'); }
  }; document.body.append(t); };
  if (!lite) { const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(start3d); if (document.readyState === 'complete') go(); else addEventListener('load', go); }

  /* sample log: made-up readings, run through the same heat formula as the rest of the site */
  const wet = (ta, rh, tg) => H.wbgtIndoor(ta, H.dewPoint(ta, rh), H.standardGlobe(tg, ta, .3), .3);
  const cool = { ta: 33.4, rh: 47, tg: 35.6 }, stove = { ta: 35.6, rh: 45, tg: 42.6 }, s = { ...cool }, rows = [];
  const jit = a => (Math.random() - .5) * a, hm = m => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`;
  function tick() {
    const aim = step === 2 ? stove : cool; for (const k in s) s[k] += (aim[k] - s[k]) * .34;
    const ta = s.ta + jit(.2), rh = s.rh + jit(.8), tg = s.tg + jit(.3), w = wet(ta, rh, tg); clockNow++;
    rows.unshift(`<tr><td>${hm(clockNow)}</td><td>${ta.toFixed(1)}</td><td>${Math.round(rh)}%</td><td>${tg.toFixed(1)}</td><td>${w.toFixed(1)}</td></tr>`); rows.length = Math.min(rows.length, 4);
    $('logRows').innerHTML = rows.join(''); $('logNow').textContent = w.toFixed(1);
    const b = H.momBand(w).level; $('logLevel').textContent = ['Normal', 'Caution', 'High heat'][b]; $('log').dataset.level = b;
    $('logSay').textContent = clockNow % 5 ? 'Saved on the card' : 'Last 5 readings sent';
  }
  for (let i = 0; i < 4; i++) tick();
  let near = true; new IntersectionObserver(e => { near = e.at(-1).isIntersecting; }).observe(top);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (near && !document.hidden) tick(); }, 1500);
  else addEventListener('scroll', () => { if (near) { for (let i = 0; i < 9; i++) tick(); } }, { once: true, passive: true });

  /* cost of heat: people x pay x hot days x 2% to 8% */
  const C = { people: 50, pay: 600, days: 40 };
  const money = v => v >= 1e7 ? `₹${(v / 1e7).toFixed(1)} crore` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)} lakh` : '₹' + (Math.round(v / 100) * 100).toLocaleString('en-IN');
  function calc() {
    $('cPeople').textContent = C.people; $('cPay').textContent = '₹' + C.pay.toLocaleString('en-IN'); $('cDays').textContent = C.days;
    const all = C.people * C.pay * C.days; $('cOut').textContent = `${money(all * .02)} to ${money(all * .08)}`;
  }
  $('calc').addEventListener('input', e => { C[e.target.dataset.c] = +e.target.value; calc(); }); calc();

  /* live result for one city, straight from the free forecast */
  $('cityGo').innerHTML = srt.map(s => `<option value="${s.id}"${s.name === 'Ahmedabad' ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  let which = 'live', room = 'out', data = null, when = null, ask = 0; const none = H.learnSite([]);
  async function load() {
    const me = ++ask, c = ST.find(x => x.id === $('cityGo').value); $('liveAt').textContent = 'Loading the forecast'; $('live').classList.add('busy');
    try {
      const r = await fetch(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&hourly=temperature_2m,dew_point_2m&forecast_days=2&timezone=auto`);
      if (!r.ok) throw new Error('status ' + r.status);
      const j = await r.json(); if (me !== ask) return;
      const now = new Date(Date.now() + j.utc_offset_seconds * 1000).toISOString();
      const hrs = j.hourly.time.map((t, i) => ({ t, h: +t.slice(11, 13), ta: j.hourly.temperature_2m[i], td: j.hourly.dew_point_2m[i] })).filter(x => x.ta != null && x.td != null);
      data = { name: c.name, now: hrs.find(x => x.t.slice(0, 13) === now.slice(0, 13)), day: hrs.filter(x => x.t.slice(0, 10) > now.slice(0, 10) && x.h >= 6 && x.h < 23) }; when = new Date(); draw();
    } catch { if (me === ask) { data = null; if (which === 'may') return; $('live').classList.remove('busy'); $('liveAt').textContent = 'No live forecast'; $('liveHead').textContent = 'The forecast did not load'; $('liveSay').textContent = 'Check the internet connection and pick the city again.'; $('liveBars').innerHTML = ''; } }
  }
  function draw() {
    if (which === 'may') return may();
    if (!data || !data.day.length) return;
    $('live').classList.remove('busy');
    const site = room === 'kitchen' ? kitchen() : none;
    const hrs = data.day.map(x => ({ h: x.h, w: H.siteWbgt(x.ta, x.td, x.h, site, .3), pub: H.wbgtIndoor(x.ta, Math.min(x.td, x.ta), x.ta, .3) })), p = H.shiftPlan(hrs, 3);
    $('liveAt').textContent = `Updated ${when.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}${data.now ? `. Air in ${data.name} this hour: ${Math.round(data.now.ta)} °C` : ''}`;
    tell(data.name + ' tomorrow', hrs, p);
    $('liveNote').textContent = room === 'kitchen' ? 'Real forecast plus the heat of our made-up example kitchen.' : 'Forecast from Open-Meteo, for outdoor shade.';
  }
  // A hot day from the example season: real Ahmedabad weather, made-up kitchen.
  function may() {
    const hrs = day.hrs.filter(x => x.h >= 6 && x.h < 23).map(x => ({ h: x.h, w: room === 'kitchen' ? x.w : x.pub, pub: x.pub }));
    $('live').classList.remove('busy'); $('liveAt').textContent = 'Saved forecast for 9 May 2026'; tell('Ahmedabad, 9 May', hrs, H.shiftPlan(hrs, 3));
    $('liveNote').textContent = room === 'kitchen' ? 'Real Ahmedabad weather plus the heat of our made-up example kitchen.' : 'Real Ahmedabad forecast, for outdoor shade.';
  }
  function tell(title, hrs, p) {
    const hs = p.level === 2 ? p.highSpans : p.level === 1 ? p.cautionSpans : [];
    $('liveHead').textContent = p.level ? `${title}: ${p.level === 2 ? 'high heat' : 'caution'} ${list(hs.map(span))}` : `${title}: ${room === 'kitchen' ? 'normal heat, even beside the stove' : 'no heat warning outdoors'}`;
    $('liveSay').textContent = p.level === 2 ? `Rest ${p.rest} minutes every hour then. Do the heaviest work ${list(p.heavySpans.map(span))}.` : p.level === 1 ? `Allow extra rest then. Do the heaviest work ${list(p.heavySpans.map(span))}.` : room === 'kitchen' ? `The score peaks at ${p.peak.w.toFixed(1)}, around ${clock(p.peak.h)}. Caution starts at 31.` : 'But a stove or a tin roof adds heat a forecast cannot see. Tap "Beside a stove".';
    const lo = Math.floor(Math.min(...hrs.map(x => Math.min(x.w, x.pub)))) - 2, hi = Math.max(34, Math.max(...hrs.map(x => x.w)) + .5), y = v => (v - lo) / (hi - lo) * 100;
    $('liveBars').innerHTML = hrs.map(x => `<div title="${clock(x.h)}: ${x.w.toFixed(1)}"><b><i class="l${H.momBand(x.w).level}" style="height:${y(x.w)}%"><em>${x.w.toFixed(1)}</em></i><u style="bottom:${y(x.pub)}%"></u></b><span>${clock(x.h)}</span></div>`).join('');
    $('liveBars').setAttribute('aria-label', 'Heat score by hour: ' + hrs.map(x => `${clock(x.h)} ${x.w.toFixed(1)}`).join(', '));
  }
  $('cityGo').addEventListener('change', () => { pickDay('live'); load(); });
  const pickDay = d => { which = d; document.querySelectorAll('[data-day]').forEach(x => x.setAttribute('aria-pressed', x.dataset.day === d)); };
  $('live').addEventListener('click', e => { const t = e.target.closest('[data-day]'); if (t) { pickDay(t.dataset.day); if (which === 'may' || data) draw(); else load(); return; }
    const b = e.target.closest('[data-room]'); if (!b) return; room = b.dataset.room; document.querySelectorAll('[data-room]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('goCity').addEventListener('click', () => { if (which === 'may') { document.querySelector('[data-src=demo]').click(); location.hash = '#plan'; } else showCity($('cityGo').value); });
  // Loads when the visitor gets near it, then again every 15 minutes while it is on screen.
  let shown = false; new IntersectionObserver(e => { shown = e.at(-1).isIntersecting; if (shown && !when && !ask) load(); }, { rootMargin: '900px' }).observe($('live'));
  setInterval(() => { if (shown && !document.hidden && when && Date.now() - when > 9e5) load(); }, 6e4);
};
