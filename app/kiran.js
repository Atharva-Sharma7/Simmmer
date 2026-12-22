/* The story on Home: Kiran Garments, a MADE-UP sewing workshop, before and after Simmmer.
 * The weather is a real forecast (data/shop.js). The heat score, the plan and the messages come from the
 * same code as the rest of the site. What the people do in the pictures is an illustration. */
window.SimmmerStory = function ({ H, $, clock, span, list, boardHtml, start3d, money }) {
  const S = window.SIMMMER_SHOP, AIR = 0.3, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const score = site => S.t.map((t, h) => ({ h, w: H.siteWbgt(t, S.td[h], h, site, AIR), pub: H.wbgtIndoor(t, S.td[h], t, AIR) })).filter(x => x.h >= S.from && x.h < S.to);
  const HRS = score(S.site), PLAN = H.shiftPlan(HRS, 3), at = h => HRS.find(x => x.h === h), lev = h => H.momBand(at(h).w).level;
  const near = (el, f, margin = '600px') => { const o = new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { o.disconnect(); f(); } }, { rootMargin: margin }); o.observe(el); };

  /* ---------- the workshop picture ---------- */
  const SKIN = ['#8a5a3c', '#a06a45', '#75492f', '#94603f', '#80523a'], TOP = ['#3a96e0', '#d4392b', '#0d5c4c', '#f3c03e', '#7a4f9c'];
  function person(i, x) {
    return `<g class="wk" data-p="${i}" transform="translate(${x} 236)"><g class="seat"><path d="M-22 74v34M8 74v34M-26 72H12" stroke="#6b4a36" stroke-width="5" stroke-linecap="round"/></g>
      <g class="body"><path d="M-18 74q-4-46 12-52q18 4 14 52z" fill="${TOP[i]}"/><path d="M-8 72h26q8 0 8 9v28" fill="none" stroke="#2c2328" stroke-width="13" stroke-linejoin="round"/>
      <g class="head"><circle cx="-1" cy="6" r="15" fill="${SKIN[i]}"/><path d="M-16 6q-3-20 15-20q15 0 15 14q-12-6-19-5q-3 4-4 13z" fill="#1b1216"/><g class="sweat" fill="#5cb3f0"><path d="M17 0q6 8 0 11q-6-3 0-11z"/><path d="M21 14q5 7 0 10q-5-3 0-10z"/></g></g>
      <path class="arm" d="M-2 34q12 20 34 18" fill="none" stroke="${SKIN[i]}" stroke-width="9" stroke-linecap="round"/><g class="cup"><path d="M-2 34q18 10 18-16" fill="none" stroke="${SKIN[i]}" stroke-width="9" stroke-linecap="round"/><path d="M10 0h14l-2 18H12z" fill="#5cb3f0"/></g></g>
      <g class="table"><path d="M22 62h62M30 62v48M78 62v48" stroke="#5a4436" stroke-width="6" stroke-linecap="round"/><path d="M36 60V44h30v-8q0-6 6-6h4v30z" fill="#1b1216"/><path class="needle" d="M40 44v13" stroke="#cfc8c4" stroke-width="3"/><path d="M26 60q12-7 24 0z" fill="${TOP[(i + 2) % 5]}"/></g></g>`;
  }
  const wave = Array.from({ length: 23 }, (_, i) => `q15 -9 30 0`).join('');
  const picture = label => `<svg class="shop" viewBox="0 0 700 400" role="img" aria-label="${label}">
    <rect class="sky" width="700" height="400"/><circle class="sun" cx="610" cy="52" r="30"/><rect class="room" x="30" y="112" width="640" height="248"/><rect class="hot" x="30" y="112" width="640" height="248"/>
    <path d="M10 116L350 42l340 74v14H10z" fill="#8d8f94"/><path d="M10 122${wave}" fill="none" stroke="#6e7075" stroke-width="4" clip-path="inset(0)"/><g class="rays" stroke="#ff7a2f" stroke-width="5" stroke-linecap="round" fill="none"><path d="M120 146q8 10 0 20t0 20"/><path d="M270 146q8 10 0 20t0 20"/><path d="M420 146q8 10 0 20t0 20"/><path d="M560 146q8 10 0 20t0 20"/></g>
    <rect x="30" y="346" width="640" height="16" fill="#5a4436"/><rect y="360" width="700" height="40" fill="#1b1216"/>
    ${[78, 192, 306, 420].map((x, i) => person(i, x)).join('')}
    <g class="press" transform="translate(540 236)"><path d="M-6 76h112M6 76v34M94 76v34" stroke="#5a4436" stroke-width="7" stroke-linecap="round"/><path d="M4 72h92v-12H4z" fill="#d8d0ca"/><path class="iron" d="M20 58h44q-2-24-26-24H24z" fill="#1b1216"/><g class="steam" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"><path d="M26 26q-9-10 0-20t0-20"/><path d="M48 24q-9-10 0-20t0-20"/><path d="M70 28q-9-10 0-20t0-20"/></g></g>
    <g class="unit" transform="translate(350 134) scale(1.45)"><path d="M-22 0h44M-16 0v13M16 0v11M2 0v30" stroke="#2a2427" stroke-width="4" stroke-linecap="round"/><circle cx="-16" cy="23" r="11" fill="#121212"/><path d="M8 13h17M9 20h15M10 27h13" stroke="#1b1216" stroke-width="7.5" stroke-linecap="round"/><path d="M8 13h17M9 20h15M10 27h13" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><rect x="-6" y="30" width="16" height="17" rx="3" fill="#fff" stroke="#1b1216" stroke-width="2"/></g>
  </svg>`;
  // What each of the four people does, hour by hour. w works, s slows down, r rests, g has gone home.
  const DAY = {
    before: { 7: 'wwww', 8: 'wwww', 9: 'wwww', 10: 'wwww', 11: 'wwws', 12: 'wsws', 13: 'ssss', 14: 'ssgs', 15: 'sggs', 16: 'sggs', 17: 'sggs', 18: 'wggs' },
    after: { 7: 'wwww', 8: 'wwww', 9: 'wwww', 10: 'wwww', 11: 'wwww', 12: 'rwww', 13: 'wrww', 14: 'wwrw', 15: 'wwwr', 16: 'rwww', 17: 'wwww', 18: 'wwww' }
  };
  const TELL = {
    before: { 7: 'The phone says a normal day. Work starts as usual.', 10: 'The roof is warming up. Nobody has a number for it.', 12: 'Steam pressing starts, in the hottest hours.', 13: 'Hands slow down. Mistakes creep in.', 14: 'One person feels dizzy and goes home.', 15: 'A second one leaves. The order falls behind.', 18: 'Overtime tomorrow. Same heat, same plan.' },
    after: { 7: 'Kiran read the message last night. Pressing is first.', 10: 'The hottest job is done before the roof heats up.', 12: 'High heat starts. Light work only.', 13: 'Ten minutes of rest every hour, taken in turns.', 14: 'Water within reach. Nobody is surprised.', 17: 'The worst is over. Work goes on.', 18: 'Everyone is still here.' }
  };
  const said = (o, h) => { while (!o[h]) h--; return o[h]; };
  const pressing = (mode, h) => mode === 'before' ? h >= S.heavyWas[0] && h < S.heavyWas[1] : PLAN.heavy.includes(h);
  function paint(svg, mode, h) {
    svg.dataset.level = lev(h); svg.classList.toggle('pressing', pressing(mode, h)); svg.classList.toggle('has', mode === 'after');
    svg.style.setProperty('--hot', Math.max(0, Math.min(1, (at(h).w - 27) / 6)).toFixed(2));
    [...DAY[mode][h]].forEach((s, i) => { svg.querySelector(`[data-p="${i}"]`).dataset.do = s; });
  }
  $('shopNow').innerHTML = picture('A sewing workshop under a tin roof on a hot afternoon. Two people have slowed down, one place is empty.').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" '); paint($('shopNow').firstChild, 'before', 14);

  /* ---------- one hot day, two ways ---------- */
  const A = $('twoA'), B = $('twoB'), range = $('hour'); A.innerHTML = picture('The workshop without Simmmer'); B.innerHTML = picture('The same workshop with Simmmer');
  let playing = 0;
  function show(h) {
    range.value = h; $('hourOut').textContent = clock(h);
    for (const [box, mode, line, tag] of [[A, 'before', 'sayA', 'tagA'], [B, 'after', 'sayB', 'tagB']]) {
      paint(box.firstChild, mode, h); $(line).textContent = said(TELL[mode], h); const l = lev(h); $(tag).textContent = `${at(h).w.toFixed(1)}  ${['Normal', 'Caution', 'High heat'][l]}`; $(tag).dataset.level = l;
    }
  }
  const stop = () => { clearInterval(playing); playing = 0; $('play').textContent = 'Play the day'; };
  const play = () => { if (+range.value >= S.to - 1) show(S.from); $('play').textContent = 'Pause'; playing = setInterval(() => { const h = +range.value + 1; if (h >= S.to) return stop(); show(h); }, 1300); };
  range.min = S.from; range.max = S.to - 1; show(calm ? 14 : S.from);
  range.addEventListener('input', () => { stop(); show(+range.value); }); $('play').addEventListener('click', () => playing ? stop() : play());
  if (!calm) near($('two'), () => { if (!playing) play(); }, '-35% 0px');
  // The numbers under the pictures are counted from the same day, not typed in.
  const hotHours = HRS.filter(x => H.momBand(x.w).level === 2).length, peak = hs => Math.max(...hs.map(h => at(h).w)).toFixed(1), was = HRS.filter(x => x.h >= S.heavyWas[0] && x.h < S.heavyWas[1]).map(x => x.h);
  const row = (a, b, t) => `<tr><th scope="row">${t}</th><td>${a}</td><td>${b}</td></tr>`;
  $('twoRows').innerHTML = row('None', 'The evening before', 'Warning') + row(peak(was), peak(PLAN.heavy), 'Heat score at the hottest hour of pressing') + row(`0 of ${hotHours}`, `${hotHours} of ${hotHours}`, 'High-heat hours with a planned rest') + row('Guesswork', 'Yes, in their language', 'Do the workers know the plan?');

  /* ---------- how the logger works ---------- */
  const box = $('logger'), steps = [...box.querySelectorAll('.scene__step')], dots = [...box.querySelectorAll('.work__dots li')], shut = { explode: 0, xray: 0, open: 0, heat: .3 }, POSE = [
    { ...shut, explode: 1, zoom: 1, look: null, turn: -24, tilt: 9 }, { ...shut, heat: 1, xray: .8, zoom: 2.1, look: 'ball', turn: -30, tilt: 6 }, { ...shut, xray: 1, zoom: 2, look: 'shield', turn: -22, tilt: 8 },
    { ...shut, open: 1, zoom: 1.7, look: 'board', turn: -8, tilt: 4 }, { ...shut, heat: .9, zoom: 1, look: null, turn: -34, tilt: 6 }], N = POSE.length;
  let step = -1, L = null; const pins = [...$('workPins').children], still = $('work3d').querySelector('img');
  const pose = () => { if (L) L.set(POSE[step]); else { const s = step === 0 || step === 3 ? 'logger-open.webp' : 'logger.webp'; if (!still.src.endsWith(s)) still.src = s; } };
  function onScroll() {
    const r = box.getBoundingClientRect(), n = Math.max(0, Math.min(N - 1, Math.floor(-r.top / Math.max(1, r.height - innerHeight) * N)));
    if (n === step || r.bottom < 0 || r.top > innerHeight * 2) return;
    step = n; box.dataset.at = n; steps.forEach((x, i) => x.classList.toggle('on', i === n)); dots.forEach((x, i) => x.classList.toggle('on', i <= n)); pose();
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  const one = at(13), ta = S.t[13] + S.site.ta[13], td = S.td[13] + S.site.td[13], ball = ta + S.site.g[13];
  $('mixBall').textContent = ball.toFixed(1) + ' °C'; $('mixAir').textContent = ta.toFixed(1) + ' °C'; $('mixDamp').textContent = Math.round(H.relHumidity(ta, td)) + '%'; $('mixScore').textContent = one.w.toFixed(1); $('mixCity').textContent = one.pub.toFixed(1);
  near(box, () => start3d($('workCanvas'), $('work3d'), { onDraw: l => { if (step === 0) for (const p of pins) { const q = l.project(p.dataset.pin); if (q) { p.style.left = q.x + 'px'; p.style.top = q.y + 'px'; } } } }, l => { L = l; if (step >= 0) pose(); }));

  /* ---------- what it learns: the site's own learning code on made-up, noisy readings ---------- */
  const noise = i => { const x = Math.sin((i + 1e5) * 91.7 + 13.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  function learned(days) {
    const rows = []; for (let d = 0; d < days; d++) for (let h = 0; h < 24; h++) { const i = d * 24 + h; rows.push({ h, d: { ta: S.site.ta[h] + 1.6 * noise(i), td: S.site.td[h] + 2 * noise(i + 4000), g: S.site.g[h] + 1.8 * noise(i + 9000) } }); }
    return score(H.learnSite(rows));
  }
  const X = h => 46 + (h - S.from) * (640 - 60) / (S.to - 1 - S.from), Y = v => 270 - (v - 24) * 25, line = (a, k) => a.map((x, i) => (i ? 'L' : 'M') + X(x.h).toFixed(1) + ' ' + Y(x[k]).toFixed(1)).join('');
  function chart(days) {
    const g = learned(days), miss = g.reduce((s, x, i) => s + Math.abs(x.w - HRS[i].w), 0) / g.length;
    $('learnSvg').innerHTML = `<rect x="46" y="${Y(35)}" width="580" height="${Y(32) - Y(35)}" fill="#ffd9c2"/><text x="52" y="${Y(35) + 20}">High heat</text>${[24, 26, 28, 30, 32, 34].map(v => `<path d="M46 ${Y(v)}h580" stroke="#1b12161f"/><text x="8" y="${Y(v) + 5}">${v}</text>`).join('')}${[7, 10, 13, 16, 18].map(h => `<text x="${X(h)}" y="296" text-anchor="middle">${clock(h)}</text>`).join('')}
      <path d="${line(g, 'w')}${[...HRS].reverse().map(x => `L${X(x.h).toFixed(1)} ${Y(x.pub).toFixed(1)}`).join('')}Z" fill="#ff7a2f" opacity=".2"/><path d="${line(HRS, 'pub')}" fill="none" stroke="#1f6fb2" stroke-width="4"/><path d="${line(HRS, 'w')}" fill="none" stroke="#1b1216" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><path d="${line(g, 'w')}" fill="none" stroke="#ff7a2f" stroke-width="5" stroke-linejoin="round"/>`;
    $('learnMiss').textContent = miss.toFixed(1) + ' °C'; $('learnSay').textContent = days ? H.shiftPlan(g, 3).level === 2 ? `The warning is there: high heat ${list(H.shiftPlan(g, 3).highSpans.map(span))}.` : 'Closer, but not sure yet.' : 'Without a logger there is only the city forecast. It shows no warning.';
    document.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.days === days));
  }
  $('learn').addEventListener('click', e => { const b = e.target.closest('[data-days]'); if (b) { clearInterval(auto); chart(+b.dataset.days); } });
  let auto = 0; chart(0); near($('learnSvg'), () => { if (calm) return chart(28); const q = [1, 7, 28]; auto = setInterval(() => { chart(q.shift()); if (!q.length) clearInterval(auto); }, 1500); }, '-25% 0px');

  /* ---------- the chat, answered by the real bot code ---------- */
  const bring = src => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = no; document.body.append(t); });
  const look = () => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'chat.css'; l.onload = ok; l.onerror = no; document.head.append(l); });
  let bot = null, boss = null, team = null, run = 0, told = false; const bossBox = $('chatBoss'), teamBox = $('chatTeam'), teamPhone = $('teamPhone'), lb = $('langBoss'), lt = $('langTeam');
  const P = { ...PLAN, date: S.date, sensor: true, place: '23.03,72.58' }, named = t => t.replace(/^\*[^*]*\*/, `*${S.name}*`);
  const teamPlan = () => team.show({ text: named(bot.workerPlan(P, lt.value).text) });
  async function tell(me) {
    await boss.typing(1100); if (me !== run) return; boss.show({ text: bot.W[lb.value].sent });
    teamPhone.classList.add('awake'); await team.typing(1100); if (me !== run) return; teamPlan(); team.buzz(); told = true; $('chatDone').hidden = false;
  }
  // The buttons of an answered message stop working, as only one answer makes sense here.
  let open = null;
  async function tap(x) {
    if (!open || !open.includes(x)) return; open = null; const me = run; boss.mine(x.title);
    if (x.id !== 'no') return tell(me);
    await boss.typing(1100); if (me !== run) return; const w = bot.W[lb.value]; ask(w.least, [{ id: 'team', title: w.team }]);
  }
  function ask(text, buttons) { open = buttons; boss.show({ text, buttons }); }
  async function begin() {
    const me = ++run, w = bot.W[lb.value]; told = false; open = null; boss.clear(); team.clear("Waiting for Kiran's answer"); teamPhone.classList.remove('awake'); $('chatDone').hidden = true;
    await boss.typing(1100); if (me !== run) return; ask(named(bot.managerPlan(P, lb.value).text), [{ id: 'yes', title: w.yes }, { id: 'no', title: w.no }]);
  }
  near($('whatsapp'), async () => {
    try { window.SIMMMER_BOT_EXAMPLE ||= { date: S.date, w: [] }; await Promise.all([look(), bring('chat.js'), bring('bot-words.js').then(() => bring('bot.js'))]); } catch { bossBox.textContent = 'The chat did not load. Check the connection.'; return; }
    bot = window.SimmmerBot; boss = window.SimmmerChat(bossBox, { owner: "Kiran's phone", onTap: tap }); team = window.SimmmerChat(teamBox, { owner: "A worker's phone" });
    for (const s of [lb, lt]) for (const l of bot.LANGS) { const o = document.createElement('option'); o.textContent = bot.W[l].name; o.value = l; s.append(o); }
    lb.value = 'en'; lt.value = 'gu'; near(bossBox, begin, '-20% 0px');
    lb.addEventListener('change', begin); lt.addEventListener('change', () => { if (told) { team.clear(); teamPlan(); } }); $('chatAgain').addEventListener('click', begin);
  });

  /* ---------- the board for the team ---------- */
  const board = l => { $('hboard').lang = l; $('hboard').innerHTML = boardHtml(PLAN, new Date(2026, 4, 9), l, 'Example, made-up workshop'); document.querySelectorAll('[data-hl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hl === l)); };
  document.querySelectorAll('[data-hl]').forEach(b => b.addEventListener('click', () => board(b.dataset.hl))); board('gu');

  /* ---------- the whole year: summer is the story's own day, the other two are made-up days from season.js ---------- */
  const Season = window.Season, YEAR = {
    summer: { say: 'High heat in the workshop', lab: 'garment-summer', note: 'Real forecast for 9 May 2026, on the made-up sewing floor.', hrs: () => S.t.map((ta, h) => ({ h, ta, td: S.td[h], wind: 8, rain: 0, code: 1 })) },
    monsoon: { say: 'Damp heat, then a storm', lab: 'garment-monsoon', note: 'A made-up rainy day at the same workshop.', hrs: Season.EXAMPLES.monsoon },
    winter: { say: 'A cold, foggy night shift', lab: 'garment-winter', note: 'A made-up winter day, outside the same workshop.', hrs: Season.EXAMPLES.winter }
  }, WHO = { heat: 'On the sewing floor', sticky: 'On the sewing floor', thunder: 'For roof work and deliveries', rain: 'For roof work and deliveries', cold: 'For the night guard', fog: 'For the van driver' };
  const drops = Array.from({ length: 34 }, (_, i) => `<path d="M${-150 + (i * 137) % 850} ${(i * 71) % 330}l-6 26"/>`).join('');
  const sky = `<g class="clouds" fill="#5f7480"><path d="M-120 78a26 26 0 0 1 8-50a36 36 0 0 1 68-6a28 28 0 0 1 24 56zM470 70a24 24 0 0 1 8-46a34 34 0 0 1 64-4a26 26 0 0 1 22 50z"/></g><path class="strike" d="M-66 78l-26 46h20l-14 44 48-60h-22l16-30z" fill="#f3c03e"/><g class="rainy" stroke="#e8f4fb" stroke-width="3.5" stroke-linecap="round">${drops}</g>
    <g class="fogs" fill="#fff"><rect x="-190" y="214" width="560" height="34" rx="17"/><rect x="-60" y="268" width="700" height="38" rx="19"/><rect x="-190" y="322" width="620" height="32" rx="16"/></g>`;   // drawn behind the building, so no rain falls indoors
  $('yearPic').innerHTML = picture('The same workshop through the year').replace('viewBox="0 0 700 400"', 'viewBox="-150 0 850 400" preserveAspectRatio="xMidYMid slice"').replace('<rect class="sky" width="700"', '<rect class="sky" x="-150" width="850"').replace('<rect y="360" width="700"', '<rect x="-150" y="360" width="850"').replace(/(<rect class="sky"[^>]*>(?:<\/rect>)?)/, '$1' + sky)
    .replace('</svg>', `<g class="guard" transform="translate(-78 246)"><path d="M-10 60v54M12 60v54" stroke="#2c2328" stroke-width="13" stroke-linecap="round"/><path d="M-24 66q-4-52 24-54q28 2 26 54z" fill="#3b4f3a"/><circle cx="1" cy="-4" r="16" fill="#8a5a3c"/><path d="M-17-6q0-20 18-20t18 20z" fill="#1b1216"/><path class="scarf" d="M-15 9q16 9 32 0v10q-16 8-32 0z" fill="#d4392b"/><g class="breath" fill="#fff"><circle cx="26" cy="-2" r="5"/><circle cx="36" cy="-8" r="7"/></g></g></svg>`);
  const TINT = { heat: 'hot', sticky: 'hot', cold: 'cold', thunder: 'storm', rain: 'rain', fog: 'fog' };
  const RARE = ['heat', 'sticky', 'cold', 'fog', 'rain', 'thunder'];   // the strip shows the rarest danger of each hour
  function season(k) {
    const y = YEAR[k], hrs = y.hrs().map(x => ({ ...x, w: H.siteWbgt(x.ta, x.td, x.h, S.site, AIR) })), c = Season.check(hrs, { work: 'moderate' }), svg = $('yearPic').firstChild, t = hrs.map(x => x.ta);
    $('year').dataset.season = k; document.querySelectorAll('[data-season][type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.season === k));
    svg.dataset.level = 0; svg.classList.add('has'); svg.style.setProperty('--hot', { summer: .9, monsoon: .75, winter: 0 }[k]); [0, 1, 2, 3].forEach(i => { svg.querySelector(`[data-p="${i}"]`).dataset.do = k === 'summer' && i === 1 ? 'r' : 'w'; });
    $('yearDeg').textContent = `${Math.round(Math.min(...t))} to ${Math.round(Math.max(...t))} °C outside`; $('yearHead').textContent = y.say;
    $('yearList').innerHTML = [...c.alerts].sort((a, b) => a.isNew - b.isNew).map(a => { const s = Season.say(a); return `<li><b class="tagk ${TINT[a.kind] === 'hot' ? 'l2' : TINT[a.kind] === 'storm' ? 'rain' : TINT[a.kind]}">${s.title}, ${list(a.spans.map(span))}</b><span><i>${WHO[a.kind]}.</i> ${s.text}</span>${s.tag ? `<small>${s.tag}</small>` : ''}</li>`; }).join('');
    $('yearDay').innerHTML = hrs.map(x => { const top = Season.hour(x, { work: 'moderate' }).sort((a, b) => RARE.indexOf(b.kind) - RARE.indexOf(a.kind))[0]; return `<i class="${top ? TINT[top.kind] : ''}">${x.h % 6 ? '' : `<span>${clock(x.h)}</span>`}</i>`; }).join('');
    $('yearDay').setAttribute('aria-label', 'The day hour by hour: ' + c.alerts.map(a => `${Season.say(a).title} ${list(a.spans.map(span))}`).join(', ')); $('yearNote').textContent = y.note + ' Cold, rain, storm and fog advice is new and not tested yet.'; $('yearLab').href = 'lab.html#' + y.lab;
  }
  let turn = 0; season('summer');
  $('year').addEventListener('click', e => { const b = e.target.closest('button[data-season]'); if (b) { clearInterval(turn); season(b.dataset.season); } });
  if (!calm) near($('yearPic'), () => { const q = ['monsoon', 'winter', 'summer']; turn = setInterval(() => { season(q.shift()); if (!q.length) clearInterval(turn); }, 4200); }, '-30% 0px');

  /* ---------- the money, as an estimate ---------- */
  const C = { people: S.people, pay: S.pay, days: S.hotDays, back: 50 };
  function calc() {
    $('cPeople').textContent = C.people; $('cPay').textContent = '₹' + C.pay.toLocaleString('en-IN'); $('cDays').textContent = C.days; $('cBack').textContent = C.back + '%';
    const all = C.people * C.pay * C.days; $('cOut').textContent = `${money(all * .02)} to ${money(all * .08)}`; $('cWin').textContent = `${money(all * .02 * C.back / 100)} to ${money(all * .08 * C.back / 100)}`;
  }
  $('calc').addEventListener('input', e => { C[e.target.dataset.c] = +e.target.value; calc(); }); calc();
};
