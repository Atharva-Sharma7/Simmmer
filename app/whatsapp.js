/* The demo page: two pretend phones that talk to the real bot code (bot.js) in the chat window of chat.js. */
{
const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..800&family=Anek+Devanagari:wght@400..700&family=Anek+Gujarati:wght@400..700&display=swap'; document.head.append(fl);
const B = window.SimmmerBot, $ = id => document.getElementById(id);

function phone(box, owner) {
  const p = { me: {}, run: 0, box, lang: () => {}, tell: null };
  const chat = p.chat = window.SimmmerChat(box, { owner, onTap: x => send({ id: x.id }, x.title), onText: t => send({ text: t }, t) });
  async function send(what, said) {
    const run = p.run; chat.mine(said);
    const [r] = await Promise.all([B.reply(what, p.me), chat.typing(1100)]);
    if (run !== p.run) return;
    p.me = r.me; if (r.me.lang) p.lang(r.me.lang);
    for (const [i, m] of r.messages.entries()) { if (i) { await chat.typing(700); if (run !== p.run) return; } chat.show(m); }
    if (r.tell) p.tell?.(r.tell);
  }
  p.clear = me => { p.run++; p.me = me; chat.clear(); };
  return p;
}
const boss = phone($('pb'), "Manager's phone"), worker = phone($('pw'), "Worker's phone"), lb = $('lb'), lw = $('lw');
for (const s of [lb, lw]) for (const l of B.LANGS) { const o = document.createElement('option'); o.textContent = B.W[l].name; o.value = l; s.append(o); }
lb.value = 'en'; lw.value = 'hi';
boss.lang = l => { lb.value = l; }; worker.lang = l => { lw.value = l; };
// The phone page (phone.html) leaves the visitor's own plan in this tab. Without one, the chat starts from the example kitchen.
let mine = null;
if (location.hash === '#mine') try { mine = B.ownPlan(JSON.parse(sessionStorage.getItem('simmmer.plan'))); } catch { /* a broken plan: show the example */ }
if (mine) {
  lw.value = mine.lang; $('mine').hidden = false;
  $('mine').textContent = { measured: 'This is your plan, from the reading you gave on the phone page.', weather: 'This is your plan, from the live weather for your place. It covers outdoor heat only.', example: 'This is the plan you just made, from the example kitchen.' }[mine.kind];
}
boss.tell = async p => {
  const run = worker.run; await worker.chat.typing(900); if (run !== worker.run) return;
  const m = B.workerPlan(p, lw.value); worker.chat.show(m); worker.chat.buzz();
  if ($('pw').classList.contains('off')) $('ping').hidden = false;
};
async function startBoss() {
  boss.clear({ lang: lb.value, role: 'b', place: mine ? 'mine' : 'demo', team: true, own: mine }); const run = boss.run, p = mine || await B.planFor('demo'); if (run !== boss.run) return;
  boss.me.asked = [p.place, p.date]; boss.chat.show(B.managerPlan(p, lb.value));
}
async function startWorker() { const l = lw.value; worker.clear({ lang: l }); const run = worker.run, r = await B.reply({ id: 'lang|' + l }, worker.me); if (run === worker.run) worker.chat.show(r.messages[0]); }
const tab = t => { document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t)); $('pb').classList.toggle('off', t !== 'b'); $('pw').classList.toggle('off', t !== 'w'); if (t === 'w') $('ping').hidden = true; const g = (t === 'b' ? $('pb') : $('pw')).querySelector('.wc-log'); g.scrollTop = g.scrollHeight; };
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));
lb.addEventListener('change', startBoss); lw.addEventListener('change', startWorker);
$('again').addEventListener('click', () => { startBoss(); startWorker(); tab('b'); $('ping').hidden = true; });
startBoss(); startWorker();
}
