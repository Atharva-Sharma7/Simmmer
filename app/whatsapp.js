/* The demo page: two pretend phones that talk to the real bot code (bot.js). */
{
const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Anek+Latin:wdth,wght@75..125,400..800&family=Anek+Devanagari:wght@400..700&family=Anek+Gujarati:wght@400..700&display=swap'; document.head.append(fl);
const B = window.SimmmerBot, $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// *bold* and _small print_, built as elements so a typed message can never become markup.
function rich(node, text) { for (const s of text.split(/(\*[^*\n]+\*|_[^_\n]+_)/)) node.append(/^\*.+\*$/.test(s) ? el('b', '', s.slice(1, -1)) : /^_.+_$/.test(s) ? el('i', '', s.slice(1, -1)) : s); return node; }

function phone(box, title) {
  box.innerHTML = '<header><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#ff7a30"/><circle cx="20" cy="25" r="8" fill="#170f2e"/><path d="M14 13q-3-3 0-6M20 13q-3-3 0-6M26 13q-3-3 0-6" fill="none" stroke="#170f2e" stroke-width="2.4" stroke-linecap="round"/></svg><div><b>Simmmer</b><small></small></div></header><div class="log" role="log" aria-live="polite" tabindex="0"></div><form class="say"><input maxlength="200" autocomplete="off" placeholder="Message" aria-label="Message to Simmmer"><button aria-label="Send"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 20l19-8L3 4v6l12 2-12 2z"/></svg></button></form>';
  box.querySelector('small').textContent = title;
  const log = box.querySelector('.log'), form = box.querySelector('form'), input = box.querySelector('input');
  const p = { me: {}, run: 0, box };
  const down = () => { log.scrollTop = log.scrollHeight; };
  p.clear = me => { p.run++; p.me = me; log.textContent = ''; log.append(el('div', 'day', 'Demo chat')); };
  p.show = m => {
    log.querySelectorAll('.rows').forEach(x => x.remove());
    log.append(rich(el('div', 'm'), m.text));
    const items = m.buttons || m.list?.rows;
    if (items) { const o = el('div', 'opts' + (m.list ? ' rows' : '')); for (const b of items) { const k = el('button', '', b.title); k.type = 'button'; k.addEventListener('click', () => p.send({ id: b.id }, b.title)); o.append(k); } log.append(o); }
    down();
  };
  p.send = async (what, said) => {
    const run = p.run, me = el('div', 'm me', said); log.querySelectorAll('.rows').forEach(x => x.remove()); log.append(me);
    const dots = el('div', 'dots'); dots.append(el('i'), el('i'), el('i')); log.append(dots); down();
    const [r] = await Promise.all([B.reply(what, p.me), wait(calm ? 0 : 650)]);
    if (run !== p.run) return;
    dots.remove(); p.me = r.me; if (r.me.lang) p.lang(r.me.lang); r.messages.forEach(p.show);
    if (r.tell) p.tell?.(r.tell);
  };
  p.lang = () => {};
  form.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; p.send({ text: t }, t); });
  return p;
}
const boss = phone($('pb'), "Manager's phone"), worker = phone($('pw'), "Worker's phone"), lb = $('lb'), lw = $('lw');
for (const s of [lb, lw]) for (const l of B.LANGS) { const o = el('option', '', B.W[l].name); o.value = l; s.append(o); }
lb.value = 'en'; lw.value = 'hi';
boss.lang = l => { lb.value = l; }; worker.lang = l => { lw.value = l; };
boss.tell = async p => {
  const run = worker.run; await wait(calm ? 0 : 500); if (run !== worker.run) return;
  worker.show(B.workerPlan(p, lw.value)); $('pw').classList.remove('new'); void $('pw').offsetWidth; $('pw').classList.add('new');
  if ($('pw').classList.contains('off')) $('ping').hidden = false;
};
async function startBoss() { boss.clear({ lang: lb.value, role: 'b', place: 'demo', team: true }); const run = boss.run, p = await B.planFor('demo'); if (run !== boss.run) return; boss.me.asked = ['demo', p.date]; boss.show(B.managerPlan(p, lb.value)); }
async function startWorker() { const l = lw.value; worker.clear({ lang: l }); const r = await B.reply({ id: 'lang|' + l }, worker.me); worker.show(r.messages[0]); }
const tab = t => { document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t)); $('pb').classList.toggle('off', t !== 'b'); $('pw').classList.toggle('off', t !== 'w'); if (t === 'w') $('ping').hidden = true; const g = (t === 'b' ? $('pb') : $('pw')).querySelector('.log'); g.scrollTop = g.scrollHeight; };
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));
lb.addEventListener('change', startBoss); lw.addEventListener('change', startWorker);
$('again').addEventListener('click', () => { startBoss(); startWorker(); tab('b'); $('ping').hidden = true; });
startBoss(); startWorker();
}
