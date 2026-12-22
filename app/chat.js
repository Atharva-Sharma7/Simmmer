/* The chat window used on whatsapp.html and on Home. It copies how a WhatsApp chat behaves (times, ticks, typing,
 * reply buttons, list sheet) so that people know at once how to use it. It is a demo: it sends nothing.
 *   const c = SimmmerChat(box, { owner: "Manager's phone", onTap(item), onText(text) });
 *   c.show({ text, buttons, list })   a message from Simmmer, in the shape bot.js returns
 *   c.mine(text)                      the person's own message; c.typing(ms) shows the dots and turns its ticks blue */
'use strict';
window.SimmmerChat = function (box, { owner, onTap, onText }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const svg = (d, w = 24, more = '') => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${more}>${d}</svg>`;
  // *bold* and _small print_, built as elements so a typed message can never become markup.
  const rich = (node, text) => { for (const s of text.split(/(\*[^*\n]+\*|_[^_\n]+_)/)) node.append(/^\*.+\*$/.test(s) ? el('b', '', s.slice(1, -1)) : /^_.+_$/.test(s) ? el('i', '', s.slice(1, -1)) : s); return node; };
  const now = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const TICKS = '<svg class="wc-ticks" viewBox="0 0 18 11" width="18" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Sent"><path d="M1 6l3.2 3.4L11 1.5"/><path class="two" d="M7.6 8.6l.8.8L15.5 1.5"/></svg>';

  box.classList.add('wc');
  box.innerHTML = `<div class="wc-head">${svg('<path d="M15 5l-7 7 7 7"/>', 22)}<svg class="wc-face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#f3c03e"/><circle cx="20" cy="26" r="8.5" fill="#1b1216"/><circle cx="20" cy="26" r="1.8" fill="#f3c03e"/><circle cx="18" cy="8" r="2.8" fill="#d4392b"/><circle cx="22" cy="14" r="2.2" fill="#e97a2a"/></svg><div class="wc-who"><b>Simmmer</b><small></small></div><span class="wc-demo">Demo</span></div>
    <div class="wc-log" role="log" aria-live="polite" tabindex="0"></div>
    ${onText ? `<form class="wc-bar"><div class="wc-field">${svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.500q3.5 3.5 7 0M9 9.500v.1M15 9.500v.1"/>')}<input maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Message"></div><button aria-label="Send">${svg('<path d="M4 20l17-8L4 4v6l10 2-10 2z" fill="currentColor" stroke="none"/>', 22)}</button></form>` : ''}
    <div class="wc-sheet" hidden><div class="wc-card" role="dialog" aria-modal="true"><div class="wc-sheettop"><button type="button" aria-label="Close">${svg('<path d="M6 6l12 12M18 6L6 18"/>', 20)}</button><b></b></div><div class="wc-rows"></div></div></div>`;
  const log = box.querySelector('.wc-log'), status = box.querySelector('small'), sheet = box.querySelector('.wc-sheet'), form = box.querySelector('form');
  status.textContent = owner; log.setAttribute('aria-label', 'Chat, ' + owner);
  const down = () => { log.scrollTop = log.scrollHeight; };
  const stamp = extra => { const t = el('span', 'wc-time', now()); if (extra) t.insertAdjacentHTML('beforeend', extra); return t; };
  let opener = null;
  const close = () => { if (sheet.hidden) return; sheet.hidden = true; opener?.focus({ preventScroll: true }); };
  function open(list, from) {
    opener = from; sheet.querySelector('b').textContent = list.button; sheet.querySelector('.wc-card').setAttribute('aria-label', list.button);
    const rows = sheet.querySelector('.wc-rows'); rows.textContent = '';
    for (const r of list.rows) { const b = el('button', '', r.title); b.type = 'button'; b.append(el('i')); b.addEventListener('click', () => { sheet.hidden = true; onTap?.(r); }); rows.append(b); }
    sheet.hidden = false; rows.scrollTop = 0; sheet.querySelector('button').focus({ preventScroll: true });
  }
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.wc-sheettop button')) close(); });
  sheet.addEventListener('keydown', e => {
    if (e.key === 'Escape') return close(); if (e.key !== 'Tab') return;
    const b = [...sheet.querySelectorAll('button')], end = e.shiftKey ? b[0] : b.at(-1); if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? b.at(-1) : b[0]).focus(); }
  });
  form?.addEventListener('submit', e => { e.preventDefault(); const i = form.querySelector('input'), t = i.value.trim(); if (t) { i.value = ''; onText(t); } });
  form?.querySelector('input').setAttribute('aria-label', 'Message to Simmmer, ' + owner);

  const api = {
    wait,
    clear(note) { sheet.hidden = true; status.textContent = owner; log.textContent = ''; log.append(el('p', 'wc-day', 'Today'), el('p', 'wc-note', note || 'Demo chat. Nothing here is sent on WhatsApp.')); },
    show(m) {
      const wrap = el('div', 'wc-in'), b = el('div', 'wc-m'); b.append(rich(el('span', 'wc-text'), m.text), stamp()); wrap.append(b);
      const act = (title, icon, f) => { const k = el('button', 'wc-act'); k.type = 'button'; k.innerHTML = svg(icon, 18); k.append(el('span', '', title)); k.addEventListener('click', () => f(k)); wrap.append(k); };
      for (const x of m.buttons || []) act(x.title, '<path d="M9 7L4 12l5 5M4 12h10q6 0 6 6"/>', () => onTap?.(x));
      if (m.list) act(m.list.button, '<path d="M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1"/>', k => open(m.list, k));
      log.append(wrap); down(); return wrap;
    },
    mine(text) { const b = el('div', 'wc-m wc-me'); b.append(rich(el('span', 'wc-text'), text), stamp(TICKS)); log.append(b); down(); setTimeout(() => b.classList.add('got'), calm ? 0 : 350); return b; },
    async typing(ms) {
      await wait(ms * .4); log.querySelectorAll('.wc-me').forEach(b => { b.classList.add('got', 'read'); b.querySelector('.wc-ticks').setAttribute('aria-label', 'Read'); });
      const d = el('div', 'wc-m wc-dots'); d.append(el('i'), el('i'), el('i')); d.setAttribute('aria-hidden', 'true'); log.append(d); status.textContent = 'typing…'; down();
      await wait(ms * .6); d.remove(); if (!log.querySelector('.wc-dots')) status.textContent = owner;
    },
    buzz() { box.classList.remove('wc-buzz'); void box.offsetWidth; box.classList.add('wc-buzz'); }
  };
  api.clear(); return api;
};
