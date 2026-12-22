/* First page: the 3D logger with its sample log, the live city result and the 46 places. The story in the middle is in kiran.js. */
window.SimmmerHome = function ({ H, $, esc, model, boardHtml, ST, showCity, clock, span, list, kitchen }) {
  /* one day in the example kitchen, from the same model the plan page uses */
  const day = model({ src: 'demo', today: 37, weeks: 3, air: 0.3 }).days[0];
  /* the Simulator lab menu closes like any menu: a click elsewhere, or Escape */
  const labs = $('labs');
  document.addEventListener('click', e => { if (labs.open && !labs.contains(e.target)) labs.open = false; });
  labs.addEventListener('keydown', e => { if (e.key === 'Escape' && labs.open) { labs.open = false; labs.querySelector('summary').focus(); } });

  /* 46 places */
  const gain = s => Math.round(100 * (1 - s.cor / s.pub)), srt = [...ST].sort((a, b) => a.name.localeCompare(b.name)), hues = ['food', 'repairs', 'company'];
  let k = 0;
  $('cities').innerHTML = srt.map(s => { const on = s.cor < s.pub, c = gain(s); return `<li><button class="street${on ? ' street--' + hues[k++ % 3] : ' street--no'}" data-city="${s.id}" data-8b-motion="lit" data-8b-enter="86% toggle"><span class="m-text-2 street__name">${esc(s.name)}</span>${on && c >= 1 ? `<span class="m-text-4 street__hours">${c}%</span>` : ''}</button></li>`; }).join('');
  $('cities').addEventListener('click', e => { const b = e.target.closest('[data-city]'); if (b) showCity(b.dataset.city); });

  /* The 3D logger. The model comes after the page is readable. No graphics chip or a very slow line: the still pictures stay. */
  const lite = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
  let script = null;
  function start3d(canvas, box, opt, ready) {
    if (lite) return;
    const go = () => {
      const L = window.Logger3D(canvas, { sway: true, force: /force3d/.test(location.search), ...opt, onFail: () => box.classList.remove('is3d') });
      if (L) { ready(L); box.classList.add('is3d'); }
    };
    if (window.Logger3D) return go();
    if (!script) { script = document.createElement('script'); script.src = 'logger3d.js'; document.body.append(script); }
    script.addEventListener('load', go);
  }
  let hero = null; const top = $('top');
  const soon = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => start3d($('modelCanvas'), $('model'), {}, l => { hero = l; tick(); }));
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon);

  /* Sample log: the example sewing floor from 9 AM to 3 PM, sped up. Made-up readings, real heat formula. */
  const S = window.SIMMMER_SHOP, rows = []; let minute = 9 * 60;
  const jit = a => (Math.random() - .5) * a, hm = m => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`;
  const mid = (a, m) => { const h = Math.floor(m / 60), f = m % 60 / 60; return a[h] * (1 - f) + a[h + 1] * f; };
  function tick() {
    const ta = mid(S.t, minute) + mid(S.site.ta, minute) + jit(.2), td = mid(S.td, minute) + mid(S.site.td, minute), tg = ta + mid(S.site.g, minute) + jit(.2), w = H.wbgtIndoor(ta, td, tg, .3);
    rows.unshift(`<tr><td>${hm(minute)}</td><td>${ta.toFixed(1)}</td><td>${Math.round(H.relHumidity(ta, td))}%</td><td>${tg.toFixed(1)}</td><td>${w.toFixed(1)}</td></tr>`); rows.length = Math.min(rows.length, 4);
    $('logRows').innerHTML = rows.join(''); $('logNow').textContent = w.toFixed(1);
    const b = H.momBand(w).level; $('logLevel').textContent = ['Normal', 'Caution', 'High heat'][b]; $('log').dataset.level = b; top.dataset.level = b;
    if (hero) hero.set({ heat: Math.max(.1, Math.min(1, (w - 28) / 5)) });
    minute = minute >= 15 * 60 ? 9 * 60 : minute + 20;
  }
  let near = true; new IntersectionObserver(e => { near = e.at(-1).isIntersecting; }).observe(top);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { minute = 12 * 60; for (let i = 0; i < 4; i++) tick(); }
  else { for (let i = 0; i < 4; i++) tick(); setInterval(() => { if (near && !document.hidden) tick(); }, 1500); }

  /* the story of one business */
  const money = v => v >= 1e7 ? `₹${(v / 1e7).toFixed(1)} crore` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)} lakh` : '₹' + (Math.round(v / 100) * 100).toLocaleString('en-IN');
  window.SimmmerStory({ H, $, clock, span, list, boardHtml, start3d, money });

  /* live result for one city, straight from the free forecast */
  $('cityGo').innerHTML = srt.map(s => `<option value="${s.id}"${s.name === 'Ahmedabad' ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  let which = 'live', room = 'out', data = null, when = null, ask = 0; const none = H.learnSite([]);
  /* the rest of the year: cold, rain, storms and fog, by season.js */
  const Season = window.Season;
  function tomorrow(j) {
    const d = new Date(Date.now() + (j.utc_offset_seconds + 86400) * 1000).toISOString().slice(0, 10), hrs = Season.fromApi(j).filter(x => x.t.startsWith(d));
    hrs.forEach(x => { x.w = x.ta == null || x.td == null ? null : H.wbgtIndoor(x.ta, Math.min(x.td, x.ta), x.ta, .3); });
    return hrs;
  }
  const seasonOf = hrs => Season.check(hrs, { work: 'moderate' });
  const KIND = { heat: 'l2', sticky: 'l2', cold: 'cold', rain: 'rain', thunder: 'rain', fog: 'fog' };
  const when2 = a => a.spans.length === 1 && a.spans[0][1] - a.spans[0][0] === 24 ? 'all day' : list(a.spans.slice(0, 2).map(span)) + (a.spans.length > 2 ? ' and later' : '');
  const SIX = ['Delhi', 'Amritsar', 'Ahmedabad', 'Kolkata', 'Mumbai', 'Chennai'].map(n => ST.find(s => s.name.startsWith(n))).filter(Boolean);
  async function india() {
    try {
      const r = await fetch(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${SIX.map(s => s.lat).join()}&longitude=${SIX.map(s => s.lon).join()}&hourly=${Season.HOURLY}&forecast_days=4&timezone=auto`);
      if (!r.ok) throw new Error('status ' + r.status);
      const all = await r.json(); let busy = 0;
      $('indiaRows').innerHTML = SIX.map((s, i) => {
        const hrs = tomorrow(all[i]), c = seasonOf(hrs), t = hrs.map(x => x.ta).filter(v => v != null), top = c.alerts.slice(0, 2);
        if (top.length) busy++;
        const what = top.length ? top.map(a => `<b class="tagk ${KIND[a.kind]}">${Season.say(a).title}, ${when2(a)}</b> ${Season.say(a).text}`).join('<br>') : c.missing.length ? 'Some of the forecast is missing, so we cannot say.' : '<b class="tagk ok">No warning</b> A good day for heavy work outdoors.';
        return `<li><span class="india__c">${esc(s.name)}</span><span class="india__t">${t.length ? `${Math.round(Math.min(...t))} to ${Math.round(Math.max(...t))} °C` : ''}</span><span class="india__w">${what}</span></li>`;
      }).join('');
      $('indiaSay').textContent = busy ? `${busy} of these ${SIX.length} cities need a different plan tomorrow.` : 'No warnings in these cities tomorrow.';
    } catch { $('indiaSay').textContent = 'The forecast did not load. Check the internet connection and open the page again.'; }
  }
  new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); india(); } }, { rootMargin: '900px' }).observe($('india'));

  async function load() {
    const me = ++ask, c = ST.find(x => x.id === $('cityGo').value); $('liveAt').textContent = 'Loading the forecast'; $('live').classList.add('busy');
    try {
      const r = await fetch(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&hourly=${Season.HOURLY}&forecast_days=4&timezone=auto`);
      if (!r.ok) throw new Error('status ' + r.status);
      const j = await r.json(); if (me !== ask) return;
      const now = new Date(Date.now() + j.utc_offset_seconds * 1000).toISOString(), next = tomorrow(j);
      const hrs = Season.fromApi(j).filter(x => x.ta != null && x.td != null);
      data = { name: c.name, now: hrs.find(x => x.t.slice(0, 13) === now.slice(0, 13)), day: next.filter(x => x.h >= 6 && x.h < 23 && x.ta != null && x.td != null), season: seasonOf(next) }; when = new Date(); draw();
    } catch { if (me === ask) { data = null; if (which === 'may') return; $('live').classList.remove('busy'); $('liveAt').textContent = 'No live forecast'; $('liveHead').textContent = 'The forecast did not load'; $('liveSay').textContent = 'Check the internet connection and pick the city again.'; $('liveBars').innerHTML = ''; $('liveSea').hidden = true; } }
  }
  function draw() {
    if (which === 'may') return may();
    if (!data || !data.day.length) return;
    $('live').classList.remove('busy');
    const site = room === 'kitchen' ? kitchen() : none;
    const hrs = data.day.map(x => ({ h: x.h, w: H.siteWbgt(x.ta, x.td, x.h, site, .3), pub: H.wbgtIndoor(x.ta, Math.min(x.td, x.ta), x.ta, .3) })), p = H.shiftPlan(hrs, 3);
    $('liveAt').textContent = `Updated ${when.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}${data.now ? `. Air in ${data.name} this hour: ${Math.round(data.now.ta)} °C` : ''}`;
    tell(data.name + ' tomorrow', hrs, p);
    const other = data.season.alerts.filter(a => a.isNew).slice(0, 2);   // heat already has its own headline
    $('liveSea').hidden = false;
    $('liveSea').innerHTML = other.length ? other.map(a => `<b class="tagk ${KIND[a.kind]}">${Season.say(a).title}, ${when2(a)}</b> ${Season.say(a).text}`).join(' ') + ` <small>${Season.TAG}</small>`
      : data.season.missing.length ? 'Part of the forecast is missing, so rain, storms and cold are unknown.' : `<b class="tagk ok">Rain, storms, cold, fog</b> Nothing to plan around tomorrow. <small>${Season.TAG}</small>`;
    $('liveNote').textContent = room === 'kitchen' ? 'Real forecast plus the heat of our made-up example kitchen.' : 'Forecast from Open-Meteo, for outdoor shade.';
  }
  // A hot day from the example season: real Ahmedabad weather, made-up kitchen.
  function may() {
    const hrs = day.hrs.filter(x => x.h >= 6 && x.h < 23).map(x => ({ h: x.h, w: room === 'kitchen' ? x.w : x.pub, pub: x.pub }));
    $('liveSea').hidden = true; $('live').classList.remove('busy'); $('liveAt').textContent = 'Saved forecast for 9 May 2026'; tell('Ahmedabad, 9 May', hrs, H.shiftPlan(hrs, 3));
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
