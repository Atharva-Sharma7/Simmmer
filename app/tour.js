/* The tour: a small bubble that points at the next thing to press, and a list of everything there is to try.
 * path.js loads it on every page. It never blocks the page. "Hide tips" turns it off for good, the list turns it on again,
 * and ?tour=off in the address does the same for a live talk. What was tried is remembered in this browser only.
 * To add something: one line in THINGS. page is the file, '' is Home. view is a Home view such as plan. */
(function () {
  'use strict';
  // [id, page, where the link goes, what to press, name in the list, verb, what it does]
  const THINGS = [
    ['turn', '', '#top', '#modelCanvas', 'Turn the 3D logger', 'Drag this', 'Turn the logger and look at every side.'],
    ['learn', '', '#learn', '[data-days]', 'Watch it learn a building', 'Click here', 'Pick 1 day, 1 week or 4 weeks and see the forecast get closer.'],
    ['chat', '', '#whatsapp', '#chatBoss .wc-act', 'Answer the WhatsApp message', 'Click here', "Answer as Kiran. The team's phone gets the plan."],
    ['lang', '', '#whatsapp', '#langTeam', "Change the team's language", 'Choose here', 'The team can read the plan in eight languages.'],
    ['wall', '', '#team', '#team [data-hl]', 'Change the wall board', 'Click here', 'See the picture board in another language.'],
    ['hour', '', '#two', '#hour, #play', 'Compare before and after', 'Drag this', 'Move through the day and compare the two workshops.'],
    ['money', '', '#money', '#calc input', 'Work out the money', 'Drag this', 'Put in your own business and see what heat costs.'],
    ['season', '', '#year', 'button[data-season]', 'Switch the season', 'Click here', 'Change to monsoon or winter and see the advice change.'],
    ['may', '', '#try', '[data-day]', 'See a hot day in a real city', 'Click here', 'Switch between tomorrow and a hot day in May.'],
    ['stove', '', '#try', '[data-room]', 'Stand beside a stove', 'Click here', 'See how much hotter it gets than the forecast says.'],
    ['city', '', '#try', '#cityGo', 'Pick your city', 'Choose here', "Load tomorrow's real forecast for any of 46 cities."],
    ['place', '', '#proof', '#cities button', 'Open a tested city', 'Click here', 'Tap any city to open its work plan for tomorrow.'],
    ['copy', '', '#plan', '#copyPlan', 'Copy a work plan', 'Click here', 'Copy the whole plan as a message.'],
    ['voice', '', '#board', '#say', 'Hear the worker board', 'Click here', 'The board reads the plan aloud.'],
    ['station', '', '#replay', '#stn', 'Check a weather station', 'Choose here', 'See our forecast against the real heat at any station.'],
    ['fire', 'logger.html', '#ball', '#fire', 'Heat the black ball', 'Drag this', 'Turn up the fire and watch the ball warm.'],
    ['plates', 'logger.html', '#shield', '#plates button', 'Take the shield off', 'Click here', 'See how wrong the air reading gets without it.'],
    ['beat', 'logger.html', '#reading', '#beats button', 'Follow one reading', 'Click here', 'It plays by itself. Press any step to see it again.'],
    ['net', 'logger.html', '#wifi', '#net button', 'Cut the Wi-Fi', 'Click here', 'See where the readings wait until it is back.'],
    ['demo', 'lab.html', '', '#run', 'Run the lab demo', 'Click here', 'Sit back. It plays a day at work, then rain and winter.'],
    ['room', 'lab.html', '', '#places button', 'Visit another workplace', 'Click here', 'There are nine, from a bakery to a building site.'],
    ['glow', 'lab.html', '', '#hot', 'See the heat', 'Click here', 'Colour the room by how hot each part is.'],
    ['year3d', 'lab.html', '#construction-monsoon', '#season button', 'Rain and winter in 3D', 'Click here', 'Run the same workplace through another season.'],
    ['story', 'story.html', '', '#play', 'Play the picture story', 'Click here', 'It reads the kitchen story aloud, scene by scene.'],
    ['phone', 'phone.html', '#start', '#askYes, #askHere, dialog [data-no], #locate, #cityGo', 'Use your phone', 'Click here', 'It asks first, then finds the weather where you are.'],
    ['kitchen', 'phone.html', '#start', '#example', 'Fill in a made-up kitchen', 'Click here', 'No thermometer? Fill the readings in with one tap.'],
    ['move', 'phone.html', '#start', '#move', 'Let the phone feel the work', 'Click here', 'It feels how hard the work is, for 30 seconds.'],
    ['send', 'phone.html', '#start', '#wa', 'See your plan on WhatsApp', 'Click here', 'Your own plan arrives in the demo chat.'],
    ['reply', 'whatsapp.html', '', '#pb .wc-act', 'Use the full chat', 'Click here', 'Answer as the manager. The worker gets the plan.'],
    ['ill', 'whatsapp.html', '', '#pw .wc-act', 'Answer as a worker', 'Click here', 'Be the worker. Say you feel unwell and see the first aid.'],
    ['type', 'whatsapp.html', '', '.wc-bar input', 'Type to the bot', 'Type here', 'Write a city name, or say that you feel dizzy.']
  ].map(([id, page, hash, sel, name, verb, text]) => ({ id, page, hash, sel, name, verb, text }));
  // Things that are hidden at first: what to press to reach them.
  const VIA = { move: '#example, #toPlan, #locate', send: '#example, #toPlan, #locate', voice: '#board [data-src=demo]', ill: '[data-tab="w"]', year3d: '#steps li:last-child button' };
  // Where to point, when it is not the first match; and what the bubble should sit under, so it does not cover a heading.
  const POINT = { hour: '#hour', season: 'button[data-season]:not([data-season=summer], [aria-pressed=true])', may: '[data-day=may]', stove: '[data-room=kitchen]', learn: '[data-days="28"]', plates: '#plates button:last-child', net: '#net button:last-child', wall: '[data-hl=hi]', room: '#places button:nth-child(2)' }, UNDER = new Set(['season', 'turn', 'may', 'stove', 'learn', 'city', 'copy', 'station', 'run', 'room', 'glow', 'demo', 'kitchen', 'move', 'send', 'voice']);
  const LAST = new Set(['reply', 'ill']);   // old messages keep their buttons, so point at the newest
  const GROUPS = [['The story on Home', ''], ['The logger', 'logger.html'], ['Simulator lab', 'lab.html'], ['Picture story', 'story.html'], ['Phone and WhatsApp', 'phone.html whatsapp.html']];

  const box = (kind, k) => ({ get: d => { try { return JSON.parse(window[kind].getItem('simmmer.' + k)) ?? d; } catch { return d; } }, set: v => { try { window[kind].setItem('simmmer.' + k, JSON.stringify(v)); } catch { /* private window */ } } });
  const doneBox = box('localStorage', 'tried'), offBox = box('localStorage', 'tips.off'), wantBox = box('sessionStorage', 'want'), skipBox = box('sessionStorage', 'skipped');
  const known = new Set(THINGS.map(t => t.id));
  let done = new Set(doneBox.get([]).filter(x => known.has(x))), off = offBox.get(false), want = wantBox.get(null); const skip = new Set(skipBox.get([]));
  if (/[?&]tour=off/.test(location.search)) offBox.set(off = true); if (/[?&]tour=on/.test(location.search)) offBox.set(off = false);
  if (/[?&]tour=(on|off)$/.test(location.search)) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]tour=\w+$/, '') + location.hash);   // or the next link to ./#... would load the page again
  const file = location.pathname.split('/').pop().replace(/^index\.html$/, ''), page = file && !/\./.test(file) ? file + '.html' : file, mine = THINGS.filter(t => t.page === page);
  const link = t => (t.page || './') + t.hash, esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const css = document.createElement('style');
  css.textContent = `
.tourtip{position:fixed;z-index:58;left:0;top:0;width:min(290px,calc(100vw - 32px));background:#1b1216;color:#fff;border-radius:16px;padding:13px 16px 9px;font:400 15px/1.4 "Host Grotesk","Host Grotesk Fallback",Arial,sans-serif;box-shadow:0 0 0 2px #fff,0 14px 40px #1b121666;text-align:left}
.tourtip[hidden],.tourring[hidden]{display:none}.tourtip p{margin:0;max-width:none}.tourtip b{display:block;color:#f3c03e;font-weight:600;font-size:17px}
.tourtip::after{content:"";position:absolute;left:var(--x);width:14px;height:14px;background:#1b1216;transform:translateX(-50%) rotate(45deg);bottom:-6px;box-shadow:2px 2px 0 #fff}.tourtip.under::after{bottom:auto;top:-6px;box-shadow:-2px -2px 0 #fff}
.tourtip div{display:flex;gap:18px;margin-top:2px}.tourtip button{all:unset;cursor:pointer;color:#ffffffc7;font-size:14px;min-height:36px;display:flex;align-items:center;text-decoration:underline;text-underline-offset:3px}.tourtip button:hover{color:#fff}.tourtip button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.tourring{position:fixed;z-index:57;pointer-events:none;border:3px solid #ff7a2f;box-shadow:0 0 0 2px #fff;border-radius:14px;animation:tourring 1.5s ease-in-out infinite}@keyframes tourring{50%{transform:scale(1.03);opacity:.55}}
.path__tour{flex:none;font:inherit;font-weight:600;min-height:44px;padding:0 16px;border-radius:999px;border:1.5px solid #ffffff80;background:none;color:#fff;cursor:pointer;white-space:nowrap}.path__tour:hover{background:#fff;color:#1b1216}.path__tour:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(max-width:1180px){.path__tour span{display:none}}@media(max-width:1120px){.path__tour{margin-top:5px;min-height:42px;padding:0 11px}}
.tourlist{position:fixed;inset:auto 16px calc(70px + env(safe-area-inset-bottom)) auto;margin:0;width:min(440px,calc(100vw - 32px));max-height:min(74vh,680px);overflow:auto;overscroll-behavior:contain;background:#fff;color:#1b1216;border:0;border-radius:24px;padding:24px;box-shadow:0 20px 70px #1b121680;font:400 16px/1.4 "Host Grotesk","Host Grotesk Fallback",Arial,sans-serif;text-align:left}
.tourlist h2,.tourleft h3{font:600 26px/1.15 "Host Grotesk","Host Grotesk Fallback",Arial,sans-serif;letter-spacing:-.02em;margin:0 0 6px}.tourlist h3{font:600 15px/1.3 "Host Grotesk","Host Grotesk Fallback",Arial,sans-serif;margin:18px 0 2px;letter-spacing:0}.tourlist p{margin:0;max-width:none}
.tourbar{height:8px;border-radius:8px;background:#ece6df;margin:14px 0 4px;overflow:hidden}.tourbar i{display:block;height:100%;background:#177a45}
.tourlist ul{list-style:none;margin:0;padding:0}.tourlist li a{display:flex;gap:12px;align-items:center;min-height:42px;color:inherit;text-decoration:none;border-radius:10px;padding:2px 6px;margin:0 -6px}.tourlist li a:hover{background:#f4efe6}
.tourlist li i{flex:none;width:20px;height:20px;border-radius:50%;border:2px solid #1b1216;box-sizing:border-box;display:grid;place-items:center}.tourlist .did i{background:#177a45;border-color:#177a45}.tourlist .did i::after{content:"";width:5px;height:9px;border:solid #fff;border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}.tourlist .did{color:#5f5558}
.tourlist .acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.tourlist .acts button{font:inherit;font-weight:600;min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid #1b1216;background:none;color:inherit;cursor:pointer}.tourlist .acts button:hover{background:#1b1216;color:#fff}
.tourleft{margin-top:34px}.tourleft ul{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}.tourleft a{display:block;background:#ffffff;color:#1b1216;border-radius:999px;padding:11px 18px;text-decoration:none;font-weight:500}.tourleft a:hover{background:#f3c03e}
@media(prefers-reduced-motion:reduce){.tourring{animation:none}}@media print{.tourtip,.tourring,.tourlist{display:none!important}}`;
  document.head.append(css);

  const make = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  const ring = make('div', 'tourring'), tip = make('div', 'tourtip', '<p><b></b><span></span></p><div><button type="button">Skip this one</button><button type="button">Hide tips</button></div>');
  ring.hidden = tip.hidden = true; ring.setAttribute('aria-hidden', 'true'); tip.setAttribute('role', 'note');
  const list = make('div', 'tourlist'), open = make('button', 'path__tour'); list.id = 'tourlist'; list.setAttribute('popover', ''); list.setAttribute('role', 'dialog'); list.setAttribute('aria-label', 'Everything you can try');
  open.type = 'button'; open.setAttribute('popovertarget', 'tourlist');
  document.body.append(ring, tip, list); document.querySelector('.path__in').insertBefore(open, document.querySelector('.path__next'));

  const items = ts => `<ul>${ts.map(t => `<li${done.has(t.id) ? ' class="did"' : ''}><a href="${link(t)}" data-go="${t.id}"><i></i><span>${esc(t.name)}</span></a></li>`).join('')}</ul>`;
  function draw() {
    const n = done.size, all = THINGS.length, left = THINGS.filter(t => !done.has(t.id));
    open.innerHTML = `${n} of ${all}<span> tried</span>`; open.setAttribute('aria-label', `${n} of ${all} things tried. Show the list`);
    list.innerHTML = `<h2>${n === all ? 'You have tried everything' : `${n} of ${all} things tried`}</h2><p>${n === all ? 'Nothing was missed.' : 'Pick any one and we will take you to it.'}</p><div class="tourbar"><i style="width:${n / all * 100}%"></i></div>${GROUPS.map(([g, p]) => `<h3>${g}</h3>${items(THINGS.filter(t => t.page === p || (t.page && p.includes(t.page))))}`).join('')}<div class="acts"><button type="button" data-act="tips">${off ? 'Show the tips' : 'Hide the tips'}</button><button type="button" data-act="again">Start over</button></div>`;
    const end = document.getElementById('tourLeft');
    if (end) end.innerHTML = left.length ? `<h3>${n ? `You have tried ${n} of ${all}. Still to try:` : 'Try these before you go:'}</h3><ul>${left.map(t => `<li><a href="${link(t)}" data-go="${t.id}">${esc(t.name)}</a></li>`).join('')}</ul>` : '<h3>You have tried everything on this site. Thank you.</h3>';
  }
  function tried(t) { if (want === t.id) wantBox.set(want = null); if (done.has(t.id)) return; done.add(t.id); doneBox.set([...done]); draw(); setTimeout(place, 500); }

  // Pressing the real thing counts, by mouse, finger or keyboard.
  const hit = e => { const el = e.target.closest ? e.target : null; if (el) for (const t of mine) if (el.closest(t.sel) && !(t.id === 'turn' && e.type !== 'pointerdown')) tried(t); };
  for (const k of ['click', 'input', 'change', 'pointerdown']) document.addEventListener(k, e => { if (k !== 'pointerdown' || (e.target.closest && e.target.closest('#modelCanvas, input[type=range]'))) hit(e); }, true);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seenOf = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !el.disabled && (!el.checkVisibility || el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) ? r : null; };
  const target = t => { const a = look(POINT[t.id] || t.sel); return a.length || !VIA[t.id] ? LAST.has(t.id) ? a.reverse() : a : look(VIA[t.id]); };
  const look = sel => [...document.querySelectorAll(sel)].map(el => [el, seenOf(el)]).filter(x => x[1] && !x[0].closest('dialog, [popover]'));
  // Nothing of the page, such as the menu bar, may lie over it.
  const clear = (el, r) => { const x = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find(e => !e.closest('.tourtip')); return !!x && (el.contains(x) || x.contains(el)); };
  const BAR = 62; let shown = null, brought = null;   // brought: each wanted thing is scrolled to once, then the visitor is left alone
  function place() {
    const busy = document.hidden || document.querySelector('dialog[open], [popover]:popover-open, details#labs[open], #move:disabled') || (!want && document.querySelector('button#run.on'));
    let best = null;
    if (!off && !busy) for (const t of mine) {
      if (done.has(t.id) || (skip.has(t.id) && want !== t.id)) continue;
      const at = target(t).find(([el, r]) => (t.id === 'turn' ? r.top + r.height * .24 > 90 && r.top + r.height * .36 < innerHeight - BAR - 130 : r.top > 4 && clear(el, r) && r.bottom < innerHeight - BAR - 4) && (t.id === 'turn' || r.left > -4) && r.left < innerWidth - 20); if (!at) continue;
      if (!best || want === t.id) best = [t, at[1]]; if (want === t.id) break;
    }
    tip.hidden = ring.hidden = !best;
    if (!best) { shown = null; const t = !busy && !off && mine.find(x => x.id === want), el = t && target(t)[0]?.[0]; if (el && el !== brought) { brought = el; guide(); } return; }
    const [t, r] = best, big = t.id === 'turn';
    { shown = t.id; tip.querySelector('b').textContent = t.verb; tip.querySelector('span').textContent = look(t.sel).length ? t.text : `This leads to the next thing: ${t.name[0].toLowerCase() + t.name.slice(1)}.`; }
    const g = 6, a = big ? { left: r.left + r.width * .2, top: r.top + r.height * .24, width: 0, height: 0, bottom: r.top + r.height * .36 } : r;
    ring.hidden = big; ring.style.cssText = `left:${a.left - g}px;top:${a.top - g}px;width:${a.width + g * 2 - 6}px;height:${a.height + g * 2 - 6}px`;
    const w = tip.offsetWidth, h = tip.offsetHeight, mid = a.left + a.width / 2, x = Math.max(16, Math.min(innerWidth - w - 16, mid - w / 2)), low = a.bottom + 20 + h < innerHeight - BAR, above = a.top - h - 20 > 70 && !(UNDER.has(t.id) && low), y = above ? a.top - h - 20 : a.bottom + 20;
    if (!above && y + h > innerHeight - BAR) { tip.hidden = ring.hidden = true; shown = null; return; }
    tip.classList.toggle('under', !above); tip.style.transform = `translate(${x}px,${y}px)`; tip.style.setProperty('--x', Math.max(18, Math.min(w - 18, mid - x)) + 'px');
  }
  let wait = 0; const soon = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; place(); }); };
  addEventListener('scroll', soon, { passive: true, capture: true }); addEventListener('resize', soon); setInterval(place, 600);

  const [skipIt, hide] = tip.querySelectorAll('button');
  skipIt.addEventListener('click', () => { if (shown) { skip.add(shown); skipBox.set([...skip]); if (want === shown) wantBox.set(want = null); place(); } });
  const setOff = v => { offBox.set(off = v); draw(); place(); };
  hide.addEventListener('click', () => setOff(true));
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'tips') { setOff(!off); if (!off) list.hidePopover?.(); } else { done = new Set(); doneBox.set([]); skip.clear(); skipBox.set([]); setOff(false); }
  });

  // A link from the list: go there, bring the thing into view and point at it.
  function guide(tries = 24) {
    const t = mine.find(x => x.id === want); if (!t) return;
    const at = target(t)[0]; if (!at) { if (tries) setTimeout(() => guide(tries - 1), 250); return; }
    if ((at[1].top < 230 && !at[0].closest('header')) || at[1].bottom > innerHeight - BAR - 10) at[0].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    setTimeout(place, 700);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-go]'); if (!a) return;
    wantBox.set(want = a.dataset.go); if (off) offBox.set(off = false); list.hidePopover?.(); const t = THINGS.find(x => x.id === want);
    if (t.page === page) { e.preventDefault(); if (look(t.sel).length || (VIA[t.id] && look(VIA[t.id]).length)) { guide(); return; } if (t.hash && location.hash !== t.hash) location.hash = t.hash; else if (t.hash) document.querySelector(t.hash)?.scrollIntoView(); setTimeout(guide, 350); }
  });
  draw(); if (want) setTimeout(guide, 600); setTimeout(place, 1200);
})();
