/* Runs once a day, about 6 PM in India (vercel.json). Sends tomorrow's plan to the manager, who answers Yes or No.
 * Workers get theirs when the manager says Yes. */
import { bot, settings, sameText, send, managerMessage } from './_whatsapp.mjs';

export async function GET(request) {
  const cfg = settings();
  if (!cfg.cronSecret || !sameText(request.headers.get('authorization'), `Bearer ${cfg.cronSecret}`)) return new Response('Unauthorized', { status: 401 });
  if (!cfg.token || !cfg.phoneId || !cfg.manager) return Response.json({ sent: false, why: 'not set up' });
  try {
    const p = await bot.planFor(cfg.place);
    return Response.json({ sent: await send(cfg, cfg.manager.to, managerMessage(cfg, p, cfg.manager.lang)) });
  } catch (e) { console.error('No evening message:', e.message); return Response.json({ sent: false, why: 'no forecast' }, { status: 502 }); }
}
