/* First page: the see/feel slider, one day in the example kitchen, the map and the small demos. */
window.SimmmerHome = function ({ H, W, $, esc, clock, model, boardHtml, planFor, ST }) {
  /* see / feel */
  const wipe = v => { const x = 640 + v * 8; $('wipeR').setAttribute('x', x); $('wipeR').setAttribute('width', Math.max(0, 1440 - x)); $('wipeL').setAttribute('transform', `translate(${x})`); };
  const set = v => { $('wipeI').value = v = Math.max(0, Math.min(100, v)); wipe(v); };
  $('wipeI').addEventListener('input', () => { stop = true; wipe(+$('wipeI').value); });
  const at = e => { const m = $('scene').getScreenCTM(); return ((e.clientX - m.e) / m.a - 640) / 8; };
  let drag = false, stop = false;
  $('scene').addEventListener('pointerdown', e => { if (at(e) < -4) return; drag = stop = true; $('scene').setPointerCapture(e.pointerId); set(at(e)); });
  $('scene').addEventListener('pointermove', e => { if (drag) set(at(e)); });
  for (const n of ['pointerup', 'pointercancel']) $('scene').addEventListener(n, () => { drag = false; });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !$('v-home').hidden) {
    const t0 = performance.now(), run = t => { if (stop) return; const k = Math.min(1, Math.max(0, t - t0 - 350) / 1300); set(100 - 60 * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(run); };
    set(100); requestAnimationFrame(run);
  }

  /* one day */
  const def = { src: 'demo', today: 37, weeks: 3, air: 0.3 }, day = model(def).days[0], hrs = day.hrs.filter(x => x.h >= 6 && x.h <= 22), lv = v => H.momBand(v).level, name = ['normal', 'caution', 'high heat'];
  function gap() {
    const h = +$('gapI').value, x = hrs.find(z => z.h === h), a = lv(x.pub), b = lv(x.w), svg = $('gapC'), w = svg.clientWidth || 900, small = w < 560, ht = small ? 270 : 360;
    $('gapI').setAttribute('aria-valuetext', clock(h));
    $('gapH').textContent = a === b ? `At ${clock(h)} both forecasts say ${name[a]}` : `At ${clock(h)} the city forecast says ${name[a]}. Simmmer says ${name[b]}.`;
    $('gapN').innerHTML = `<div><dt>City forecast</dt><dd class="c">${x.pub.toFixed(1)}</dd></div><div><dt>Simmmer, evening before</dt><dd class="k">${x.w.toFixed(1)}</dd></div><div><dt>What the kitchen reached</dt><dd>${x.seen.toFixed(1)}</dd></div>`;
    const P = 12, X = q => P + (q - 6) * (w - 2 * P) / 16, Y = v => 18 + (35 - v) * (ht - 52) / 12;
    const line = k => hrs.map((z, i) => (i ? 'L' : 'M') + X(z.h).toFixed(1) + ' ' + Y(z[k]).toFixed(1)).join('');
    const area = 'M' + hrs.map(z => `${X(z.h).toFixed(1)} ${Y(Math.max(z.w, z.pub)).toFixed(1)}`).join('L') + 'L' + [...hrs].reverse().map(z => `${X(z.h).toFixed(1)} ${Y(z.pub).toFixed(1)}`).join('L') + 'Z';
    svg.setAttribute('viewBox', `0 0 ${w} ${ht}`); svg.style.height = ht + 'px';
    svg.innerHTML = `<defs><linearGradient id="ga" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${Y(33.5)}" y2="${Y(26)}"><stop offset="0" stop-color="#ffc83d"/><stop offset=".4" stop-color="#f2602a"/><stop offset="1" stop-color="#8d2478"/></linearGradient></defs>
      <path d="M0 ${Y(32)}H${w}" stroke="#ff8a7a" stroke-dasharray="3 7" stroke-width="2"/><text x="${small ? w - P : P}" y="${Y(32) - 8}" fill="#ffb0a3"${small ? ' text-anchor="end"' : ''}>High heat starts at 32</text>
      <path d="${area}" fill="url(#ga)" opacity=".9"/><path d="${line('pub')}" fill="none" stroke="#9fd0ff" stroke-width="4" stroke-linejoin="round"/><path d="${line('w')}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
      ${hrs.map(z => `<circle cx="${X(z.h)}" cy="${Y(z.seen)}" r="${small ? 3 : 4.5}" fill="#170f2e" stroke="#fff" stroke-width="2"/>`).join('')}
      <path d="M${X(h)} 0V${ht - 30}" stroke="#fff" stroke-width="2" opacity=".55"/><circle cx="${X(h)}" cy="${Y(x.pub)}" r="8" fill="#9fd0ff"/><circle cx="${X(h)}" cy="${Y(x.w)}" r="10" fill="#ffc83d"/>
      ${hrs.filter(z => z.h % (small ? 4 : 2) === (small ? 2 : 0)).map(z => `<text x="${X(z.h)}" y="${ht - 6}" text-anchor="${z.h === 6 ? 'start' : z.h === 22 ? 'end' : 'middle'}">${clock(z.h)}</text>`).join('')}`;
  }
  $('gapI').addEventListener('input', gap); gap();
  $('gapC').addEventListener('pointermove', e => { const r = $('gapC').getBoundingClientRect(); if (e.pointerType === 'mouse') { $('gapI').value = Math.round(6 + (e.clientX - r.left - 12) / (r.width - 24) * 16); gap(); } });
  let w0 = 0; new ResizeObserver(e => { const w = e[0].contentRect.width; if (w && w !== w0) { w0 = w; gap(); } }).observe($('gapC').parentElement);

  /* 3 of 37 */
  $('plans').innerHTML = Array.from({ length: 37 }, (_, i) => `<i${[9, 17, 30].includes(i) ? ' class="on"' : ''}></i>`).join('');

  /* board */
  const board = l => { const p = planFor(day.hrs.filter(x => x.h >= 6 && x.h < 23), 3); $('hboard').lang = l; $('hboard').innerHTML = boardHtml(p, day.date, l, true); document.querySelectorAll('[data-hl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hl === l)); };
  document.querySelectorAll('[data-hl]').forEach(b => b.addEventListener('click', () => board(b.dataset.hl))); board('gu');

  /* map */
  const MX = s => (s.lon - 67.5) * 15.2, MY = s => (35.2 - s.lat) * 16.6, tag = { Ahmedabad: 1, Delhi: 1, 'New Delhi': 1, Mumbai: 1, Chennai: 1, Kolkata: 1, Hyderabad: 1 };
  const srt = [...ST].sort((a, b) => a.name.localeCompare(b.name)); $('map').setAttribute('viewBox', '-24 0 464 460');
  $('mapS').innerHTML = srt.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
  $('map').innerHTML = ST.map(s => `<g data-st="${s.id}" transform="translate(${MX(s).toFixed(1)} ${MY(s).toFixed(1)})"><circle r="15" fill="transparent"/><circle class="d${s.cor < s.pub ? ' on' : ''}" r="7"/></g>`).join('') + ST.filter(s => tag[s.name]).map(s => `<text x="${MX(s) + (s.lon < 73 && s.lat > 20 ? -17 : 17)}" y="${MY(s) + 5}"${s.lon < 73 && s.lat > 20 ? ' text-anchor="end"' : ''}>${esc(s.name)}</text>`).join('');
  function pick(id) {
    const s = ST.find(x => x.id === id), c = Math.round(100 * (1 - s.cor / s.pub)); $('mapS').value = id;
    $('map').querySelectorAll('[data-st]').forEach(g => g.classList.toggle('sel', g.dataset.st === id));
    $('mapT').innerHTML = `<b>${esc(s.name)}</b> ${s.cor < s.pub ? `Ours missed by ${s.cor.toFixed(1)} °C on average, the public forecast by ${s.pub.toFixed(1)} °C${c >= 1 ? `. That is ${c}% closer` : ''}.` : `The public forecast did as well or better here. It missed by ${s.pub.toFixed(1)} °C on average and ours by ${s.cor.toFixed(1)} °C.`}`;
  }
  $('mapS').addEventListener('change', () => pick($('mapS').value)); $('map').addEventListener('click', e => { const g = e.target.closest('[data-st]'); if (g) pick(g.dataset.st); });
  pick((ST.find(s => s.name === 'Ahmedabad') || ST[0]).id);

  /* one sensor, four places */
  $('houses').innerHTML = ['Kitchen', 'Bakery', 'Laundry', 'Workshop'].map((n, i) => `<g transform="translate(${60 + i * 230} 128)"><path d="M-46 0v-44L0-74l46 30V0z" class="hse"/><circle cy="-26" r="12" class="${i ? 'ghost' : 'blk'}"/><text y="30" text-anchor="middle">${n}</text></g>`).join('');

  $('stove').addEventListener('click', () => {
    const on = $('ball').classList.toggle('on'); $('stove').setAttribute('aria-pressed', on); $('stove').textContent = on ? 'Turn the stove off' : 'Turn the stove on';
    $('airT').textContent = on ? '36 °C' : '33 °C'; $('ballT').textContent = on ? '42 °C' : '35 °C';
    $('stoveMsg').textContent = on ? 'Stove on. The ball shows the extra heat your skin feels.' : 'Stove off. The two are close.';
  });
};
