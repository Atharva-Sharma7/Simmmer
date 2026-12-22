/* The guided path: a slim bar at the bottom of every page that says where you are and what comes next.
 * Home works it out from the scroll position. Other pages say it on their script element:
 * data-step (1 to 8), data-next (address) and data-next-label. */
(function () {
  'use strict';
  const me = document.currentScript, given = me ? me.dataset : {};
  const STEPS = [['The need', 'top'], ['Case studies', 'cases'], ['The story', 'story'], ['Before, after', 'two'], ['Seasons', 'year'], ['Try it', 'try'], ['Proof', 'proof'], ["What's next", 'next']];
  // Every stop on Home, in order: step, section, what the Next button calls it.
  const STOPS = [[1, 'top', 'Start again'], [1, 'problem', 'Why it matters'], [1, 'cost', 'What it costs'], [2, 'cases', 'Case studies'], [2, 'gap', 'The gap'],
    [3, 'story', 'One business'], [3, 'logger', 'The logger'], [3, 'ball', 'The black ball'], [3, 'shield', 'The shield'], [3, 'box', 'The box'], [3, 'score', 'One score'], [3, 'learn', 'What it learns'], [3, 'whatsapp', 'The message'], [3, 'team', 'The team'], [3, 'flow', 'The flowchart'],
    [4, 'two', 'Before and after'], [4, 'money', 'The money'], [4, 'business', 'Other businesses'], [4, 'benefits', 'Who gains'], [5, 'year', 'The seasons'], [5, 'india', 'Tomorrow in India'],
    [6, 'try', 'Try it'], [7, 'proof', 'Proof'], [8, 'next', "What's next"], [8, 'faq', 'Fair questions'], [8, 'end', 'The end']];
  // Stops that lead out to another page or view first. Each of those leads back to the stop that follows.
  const OUT = { score: ['logger.html', 'Watch it work'], team: ['./#board', 'Hear the board'], flow: ['story.html', 'Picture story'], india: ['lab.html', 'Simulator lab'], try: ['phone.html#start', 'Use your phone'], proof: ['./#evidence', 'All the proof'], next: ['./#testing', 'User tests'] };
  const VIEWS = { board: [3, './#flow', 'The flowchart'], plan: [6, './#proof', 'Proof'], evidence: [7, './#replay', 'Check a station'], replay: [7, './#next', "What's next"], testing: [8, './#faq', 'Fair questions'] };
  const home = document.getElementById('v-home');

  const css = document.createElement('style');
  css.textContent = `
.path{position:fixed;inset:auto 0 0;z-index:60;background:#1b1216;color:#fff;font:500 14px/1.2 "Host Grotesk","Host Grotesk Fallback",Arial,sans-serif;padding-bottom:env(safe-area-inset-bottom)}
.path__in{display:flex;align-items:center;gap:18px;width:min(100%,1440px);margin:auto;padding:0 clamp(16px,4.7vw,60px);height:56px}
.path ol{display:flex;flex:1;gap:6px;list-style:none;margin:0;padding:0}
.path li{flex:1;min-width:0}
.path li a{background:none!important;padding:0!important;margin:0;border-radius:0;font-size:14px;display:flex;flex-direction:column;justify-content:center;gap:8px;height:56px;color:#ffffffb8;text-decoration:none;white-space:nowrap}
.path li a::before{content:"";height:4px;border-radius:4px;background:#ffffff38}
.path li a:hover{color:#fff}
.path .seen a::before{background:#f3c03e}
.path [aria-current]{color:#fff}.path [aria-current]::before{background:#ff7a2f!important}
.path__now{display:none}
.path__next{flex:none;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 20px;border-radius:999px;background:#f3c03e;color:#1b1216;font-weight:600;text-decoration:none}
.path__next:hover{background:#fff}.path__next i{font-style:normal}.path__now small{white-space:nowrap}
.path a:focus-visible{outline:3px solid #fff;outline-offset:2px}
.path__next svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2}
@media(max-width:1120px){.path__in{gap:14px;flex-wrap:nowrap}.path ol{position:absolute;inset:0 0 auto;gap:2px}.path li a{height:5px;font-size:0!important;gap:0}.path li a::before{border-radius:0}.path__now{display:block;flex:1;min-width:0;padding-top:4px}.path__now b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-size:16px}.path__now small{font-size:12px;color:#ffffffb8}.path__next i{display:none}.path__next{white-space:nowrap;margin-top:5px;min-height:42px;padding:0 16px}}
@media print{.path{display:none}}
body{padding-bottom:calc(56px + env(safe-area-inset-bottom))}`;
  document.head.append(css);

  const bar = document.createElement('nav'); bar.className = 'path'; bar.setAttribute('aria-label', 'Guided path');
  bar.innerHTML = `<div class="path__in"><ol>${STEPS.map(([n, id], i) => `<li><a href="./#${id}" aria-label="Step ${i + 1}, ${n}">${n}</a></li>`).join('')}</ol><p class="path__now" style="margin:0"><small></small><b></b></p><a class="path__next"><span></span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5"/></svg></a></div>`;
  document.body.append(bar);
  const tour = document.createElement('script'); tour.src = 'tour.js'; document.body.append(tour);
  const li = [...bar.querySelectorAll('li')], next = bar.querySelector('.path__next');
  let seen = []; try { seen = JSON.parse(sessionStorage.getItem('simmmer.path')) || []; } catch { /* private window */ }

  let now = '';
  function show(step, href, label) {
    if (now === step + href) return; now = step + href;
    if (!seen.includes(step)) { seen.push(step); try { sessionStorage.setItem('simmmer.path', JSON.stringify(seen)); } catch { /* private window */ } }
    li.forEach((x, i) => { x.classList.toggle('seen', seen.includes(i + 1)); const a = x.firstChild; if (i + 1 === step) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    bar.querySelector('small').textContent = `Step ${step} of ${STEPS.length}`; bar.querySelector('b').textContent = STEPS[step - 1][0];
    next.href = href; next.firstChild.innerHTML = `${href.endsWith('#top') ? '' : '<i>Next: </i>'}${label}`;
  }
  if (!home) { show(+given.step || 6, given.next || './#try', given.nextLabel || 'Try it'); return; }

  function find() {
    const v = VIEWS[location.hash.slice(1)];
    if (home.hidden && v) return show(...v);
    let s = 0; STOPS.forEach(([, id], i) => { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top < innerHeight * .5) s = i; });
    const [step, id] = STOPS[s], n = STOPS[(s + 1) % STOPS.length]; show(step, ...(OUT[id] || ['./#' + n[1], n[2]]));
  }
  let wait = 0; addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; find(); }); }, { passive: true });
  addEventListener('hashchange', () => setTimeout(find)); find();
  // The same address twice does not fire a hash change, so scroll by hand.
  bar.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash && a.hash === location.hash) { const t = document.getElementById(a.hash.slice(1)); if (t && !home.hidden) { e.preventDefault(); t.scrollIntoView(); } } });
})();