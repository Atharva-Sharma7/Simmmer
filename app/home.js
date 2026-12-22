/* First page: numbers in the day cards, the worker board, the 46 places and the stove demo. */
window.SimmmerHome = function ({ H, $, esc, model, boardHtml, planFor, ST, showCity }) {
  /* one day in the example kitchen, from the same model the plan page uses */
  const day = model({ src: 'demo', today: 37, weeks: 3, air: 0.3 }).days[0];
  document.querySelectorAll('[data-h]').forEach(d => {
    const x = day.hrs.find(z => z.h === +d.dataset.h), v = d.querySelectorAll('dd');
    v[0].textContent = x.pub.toFixed(1) + ' °C'; v[1].textContent = x.w.toFixed(1) + ' °C';
  });

  /* board */
  const board = l => { const p = planFor(day.hrs.filter(x => x.h >= 6 && x.h < 23), 3); $('hboard').lang = l; $('hboard').innerHTML = boardHtml(p, day.date, l, true); document.querySelectorAll('[data-hl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hl === l)); };
  document.querySelectorAll('[data-hl]').forEach(b => b.addEventListener('click', () => board(b.dataset.hl))); board('hi');

  /* 46 places */
  const gain = s => Math.round(100 * (1 - s.cor / s.pub)), srt = [...ST].sort((a, b) => a.name.localeCompare(b.name)), hues = ['food', 'repairs', 'company'];
  let k = 0;
  $('cities').innerHTML = srt.map(s => { const on = s.cor < s.pub, c = gain(s); return `<li><button class="street${on ? ' street--' + hues[k++ % 3] : ' street--no'}" data-city="${s.id}" data-8b-motion="lit" data-8b-enter="86% toggle"><span class="m-text-2 street__name">${esc(s.name)}</span>${on && c >= 1 ? `<span class="m-text-4 street__hours">${c}%</span>` : ''}</button></li>`; }).join('');
  $('cities').addEventListener('click', e => { const b = e.target.closest('[data-city]'); if (b) showCity(b.dataset.city); });
  $('cityGo').innerHTML = srt.map(s => `<option value="${s.id}"${s.name === 'Ahmedabad' ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  $('goCity').addEventListener('click', () => showCity($('cityGo').value));

  /* black ball */
  document.querySelectorAll('[name=stove]').forEach(r => r.addEventListener('change', () => {
    const on = r.value === 'on'; $('ball').classList.toggle('on', on);
    $('airT').textContent = on ? '36 °C' : '33 °C'; $('ballT').textContent = on ? '42 °C' : '35 °C'; $('gapT').textContent = on ? '+6 °C' : '+2 °C';
    $('stoveMsg').textContent = on ? 'Stove on. The ball catches the heat a normal thermometer misses.' : 'Stove off. The two are close.';
  }));
};
