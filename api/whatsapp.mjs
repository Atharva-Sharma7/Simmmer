/* WhatsApp calls this address. GET: Meta checks the address once. POST: someone wrote to the bot. */
import { bot, settings, sameText, signed, send, workerMessage } from './_whatsapp.mjs';

// Short-lived memory. Lost whenever the server restarts, so nothing depends on it, and no number is ever written to disk.
const seen = new Set(), told = new Set(), memory = new Map();
const cap = (c, n) => { while (c.size > n) c.delete(c.keys().next().value); };

export function GET(request) {
  const q = new URL(request.url).searchParams, cfg = settings();
  if (!cfg.verifyToken) return new Response('The WhatsApp bot is not set up yet.', { status: 503 });
  if (q.get('hub.mode') === 'subscribe' && sameText(q.get('hub.verify_token'), cfg.verifyToken)) return new Response(q.get('hub.challenge') || '', { headers: { 'Content-Type': 'text/plain' } });
  return new Response('Forbidden', { status: 403 });
}

export async function POST(request) {
  const cfg = settings(), raw = await request.text();
  if (!cfg.appSecret || !cfg.token || !cfg.phoneId) return new Response('The WhatsApp bot is not set up yet.', { status: 503 });
  if (!signed(raw, request.headers.get('x-hub-signature-256'), cfg.appSecret)) return new Response('Forbidden', { status: 403 });
  let body; try { body = JSON.parse(raw); } catch { return new Response('Bad request', { status: 400 }); }
  const changes = (body?.entry || []).flatMap(e => e.changes || []).map(c => c.value).filter(v => v?.metadata?.phone_number_id === cfg.phoneId);
  // One bad message must not make Meta send the whole batch again, so errors are logged and the answer is still 200.
  for (const m of changes.flatMap(v => v.messages || [])) {
    if (!m.id || !m.from || seen.has(m.id)) continue;
    seen.add(m.id); cap(seen, 2000);
    try { await answer(cfg, m); } catch (e) { console.error('Could not answer a message:', e.name); }
  }
  return new Response('OK');
}

export function read(m) {
  if (m.type === 'interactive') { const r = m.interactive?.button_reply || m.interactive?.list_reply; if (r) return { id: r.id }; }
  if (m.type === 'button') return { id: m.button?.payload };
  if (m.type === 'location') return { lat: m.location.latitude, lon: m.location.longitude };
  return { text: m.text?.body || '' };
}
async function answer(cfg, m) {
  if (m.type === 'reaction' || m.type === 'system') return;
  const boss = cfg.manager?.to === m.from ? cfg.manager : null, hand = boss ? null : cfg.workers.find(w => w.to === m.from);
  const known = boss || hand ? { lang: (boss || hand).lang, role: boss ? 'b' : 'w', place: cfg.place, team: !!boss && cfg.workers.length > 0 } : {};
  const r = await bot.reply(read(m), { ...known, ...memory.get(m.from) });
  const { lang, role, asked } = r.me;
  memory.delete(m.from); memory.set(m.from, { ...(lang && { lang }), ...(role && { role }), ...(asked && { asked }) }); cap(memory, 500);
  if (r.tell) {
    const key = r.tell.place + r.tell.date;
    if (!told.has(key)) {   // tapping Yes twice sends once
      const ok = await Promise.all(cfg.workers.map(w => send(cfg, w.to, workerMessage(cfg, r.tell, w.lang)).catch(() => false)));
      if (ok.every(Boolean)) { told.add(key); cap(told, 60); }
      else r.messages[0] = { text: bot.W[lang].forward };   // some did not get it, so ask the manager to pass it on
    }
  }
  for (const x of r.messages) await send(cfg, m.from, x);
}
