/* Shared by the two functions here: the bot, the settings, and sending to WhatsApp. Files starting with _ are not served. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import './_window.mjs';
import '../app/data/stations.js';
import heat from '../app/heat.js';
import words from '../app/bot-words.js';
import example from '../app/data/bot-example.js';
import makeBot from '../app/bot.js';

export const bot = makeBot(heat, words, example, globalThis.window.SIMMMER_STATIONS);

const digits = s => String(s || '').replace(/\D/g, '');
// "919800000001 gu, 919800000002 hi" -> [{ to, lang }]
const people = s => String(s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean).map(x => {
  const lang = /\s([a-z]{2})$/.exec(x)?.[1];
  return { to: digits(x), lang: words[lang] ? lang : 'en' };
}).filter(x => x.to.length >= 10);

export function settings(env = process.env) {
  return {
    token: env.WHATSAPP_TOKEN, phoneId: env.WHATSAPP_PHONE_ID, appSecret: env.WHATSAPP_APP_SECRET, verifyToken: env.WHATSAPP_VERIFY_TOKEN, cronSecret: env.CRON_SECRET,
    place: env.SIMMMER_PLACE || 'demo', manager: people(env.SIMMMER_MANAGER)[0], workers: people(env.SIMMMER_WORKERS), templates: env.SIMMMER_TEMPLATES === 'on'
  };
}
export function sameText(a, b) {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}
export const signed = (raw, header, secret) => !!secret && sameText(header, 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex'));

export function toWhatsApp(to, m) {
  const base = { messaging_product: 'whatsapp', recipient_type: 'individual', to };
  if (m.template) return { ...base, type: 'template', template: m.template };
  if (m.buttons) return { ...base, type: 'interactive', interactive: { type: 'button', body: { text: m.text }, action: { buttons: m.buttons.map(b => ({ type: 'reply', reply: { id: b.id, title: b.title } })) } } };
  if (m.list) return { ...base, type: 'interactive', interactive: { type: 'list', body: { text: m.text }, action: { button: m.list.button, sections: [{ rows: m.list.rows }] } } };
  return { ...base, type: 'text', text: { body: m.text } };
}
// Never logs a phone number or a message.
export async function send(cfg, to, m) {
  const r = await fetch(`https://graph.facebook.com/v23.0/${cfg.phoneId}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(toWhatsApp(to, m)), signal: AbortSignal.timeout(8000) });
  if (r.ok) return true;
  const e = (await r.json().catch(() => ({}))).error || {};
  console.error('WhatsApp refused a message:', r.status, 'code', e.code);
  return false;
}

/* WhatsApp only delivers free text within 24 hours of a person's last message. After that it needs a template that
 * Meta has approved (docs/whatsapp-setup.md). SIMMMER_TEMPLATES=on switches to those. */
const full = x => x.note ? `${x.heat}. ${x.note}` : x.heat;   // the limits of the number travel with it
const params = (...t) => ({ type: 'body', parameters: t.map(text => ({ type: 'text', text })) });
export function managerMessage(cfg, p, lang) {
  const m = bot.managerPlan(p, lang), x = bot.lines(p, lang);
  if (!cfg.templates) return m;
  return { template: { name: 'simmmer_manager', language: { code: lang }, components: [params(x.place, x.date, full(x), x.heavy, x.rest), ...m.buttons.slice(0, 2).map((b, i) => ({ type: 'button', sub_type: 'quick_reply', index: String(i), parameters: [{ type: 'payload', payload: b.id }] }))] } };
}
export function workerMessage(cfg, p, lang) {
  const m = bot.workerPlan(p, lang), x = bot.lines(p, lang);
  if (!cfg.templates) return m;
  return { template: { name: 'simmmer_worker', language: { code: lang }, components: [params(x.place, x.date, full(x), x.rest)] } };
}
