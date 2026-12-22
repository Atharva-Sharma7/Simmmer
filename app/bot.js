/* The Simmmer chat. The same file answers on WhatsApp (api/) and in the demo page (whatsapp.html).
 * It keeps no database: each button carries what it needs, as  command|language|role|place|date.
 *   place = demo, or latitude,longitude rounded to 2 decimals (about 1 km)
 * A reply is a list of messages: { text, buttons: [{ id, title }] } or { text, list: { button, rows } }. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f; else r.SimmmerBot = f(r.Heat, r.SIMMMER_BOT_WORDS, r.SIMMMER_BOT_EXAMPLE, r.SIMMMER_STATIONS); })(typeof self !== 'undefined' ? self : this, function (H, W, EXAMPLE, STATIONS) {
  'use strict';
  const LANGS = Object.keys(W), FROM = 6, TO = 23, HEAVY = 3, AIR = 0.3;   // same shift and air movement as the site's Try it page
  const MAIN = ['Ahmedabad', 'Surat', 'Mumbai', 'Delhi', 'Kolkata', 'Chennai', 'Hyderabad (Begumpet)', 'Bengaluru (HAL)'].map(n => STATIONS.find(s => s.name === n));
  const at = s => `${s.lat.toFixed(2)},${s.lon.toFixed(2)}`;
  const id = (...a) => a.join('|');

  /* ---------- the plan ---------- */
  async function hoursFor(place, get = fetch) {
    if (place === 'demo') return { date: EXAMPLE.date, sensor: true, hours: EXAMPLE.w.map((w, h) => ({ h, w })) };
    const [lat, lon] = place.split(',');
    const r = await get(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,dew_point_2m&forecast_days=3&timezone=auto`, { signal: AbortSignal.timeout(7000) });
    if (!r.ok) throw new Error('forecast status ' + r.status);
    const j = await r.json(), day = new Date(Date.now() + ((j.utc_offset_seconds || 0) + 86400) * 1000).toISOString().slice(0, 10), hours = [];
    j.hourly.time.forEach((t, i) => {
      const ta = j.hourly.temperature_2m[i], td = j.hourly.dew_point_2m[i];
      if (t.startsWith(day) && ta != null && td != null) hours.push({ h: +t.slice(11, 13), w: H.wbgtIndoor(ta, Math.min(td, ta), ta, AIR) });
    });
    return { date: day, sensor: false, hours };
  }
  async function planFor(place, get) {
    const x = await hoursFor(place, get), p = H.shiftPlan(x.hours.filter(z => z.h >= FROM && z.h < TO), HEAVY);
    if (!p) throw new Error('no forecast hours');
    return { ...p, date: x.date, sensor: x.sensor, place };
  }
  /* A plan made on the visitor's phone (phone.js, handOver). Its place is 'mine', so it is never replaced by a forecast.
   * kind = measured (a few readings in the room), weather (outdoor forecast) or example. Returns null if anything is off. */
  function ownPlan(x) {
    const spans = s => Array.isArray(s) && s.every(a => Array.isArray(a) && a.length === 2 && a.every(h => Number.isInteger(h) && h >= 0 && h <= 24) && a[0] < a[1]);
    if (!x || x.v !== 1 || !['measured', 'weather', 'example'].includes(x.kind) || !LANGS.includes(x.lang) || ![0, 1, 2].includes(x.level)) return null;
    if (!/^\d{4}-\d\d-\d\d$/.test(x.date) || !Date.parse(x.date) || !/^-?\d{1,2}(\.\d+)?,-?\d{1,3}(\.\d+)?$/.test(x.place) || !Number.isFinite(x.rest) || x.rest < 0 || x.rest > 60) return null;
    if (![x.highSpans, x.cautionSpans, x.heavySpans].every(spans) || !x.heavySpans.length || (x.level && !(x.level === 2 ? x.highSpans : x.cautionSpans).length)) return null;
    return { kind: x.kind, lang: x.lang, level: x.level, rest: x.rest, highSpans: x.highSpans, cautionSpans: x.cautionSpans, heavySpans: x.heavySpans, date: x.date, at: x.place, place: 'mine', sensor: x.kind !== 'weather' };
  }
  const n12 = h => (h + 11) % 12 + 1;
  const part = h => (h %= 24) < 4 ? 3 : h < 12 ? 0 : h < 16 ? 1 : h < 20 ? 2 : 3;
  function when(spans, l) {
    const w = W[l];
    return spans.map(([a, b]) => {
      if (!w.parts) { const ap = h => h % 24 < 12 ? 'AM' : 'PM'; return `${n12(a)}${ap(a) === ap(b) ? '' : ' ' + ap(a)} to ${n12(b)} ${ap(b)}`; }
      const pa = w.parts[part(a)], pb = w.parts[part(b)];
      return `${pa} ${n12(a)} – ${pa === pb ? '' : pb + ' '}${n12(b)}`;
    }).join(', ');
  }
  const dateText = (iso, l) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(W[l].tag, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', numberingSystem: 'latn' }); };
  function placeName(place, l) {
    if (place === 'demo') return W[l].kitchen;
    const i = MAIN.findIndex(s => at(s) === place);
    return i >= 0 ? W[l].cities[i] : STATIONS.find(s => at(s) === place)?.name || W[l].here;
  }
  /* The lines of a plan. Templates and chat messages both use them. */
  function lines(p, l) {
    const w = W[l], hot = p.level === 2 ? p.highSpans : p.cautionSpans;
    return {
      place: placeName(p.at || p.place, l), date: dateText(p.date, l),
      heat: p.level ? `${w.level[p.level]}: ${when(hot, l)}` : w.level[0],
      heavy: `${w.heavy}: ${when(p.heavySpans, l)}`, rest: p.rest ? w.rest(p.rest) : w.restMore, water: w.water, dizzy: w.dizzy,
      note: p.place === 'demo' || p.kind === 'example' ? w.example : p.sensor ? '' : w.outdoor
    };
  }
  const dot = p => p.level === 2 ? '🔴' : p.level === 1 ? '🟠' : p.sensor ? '🟢' : '🌤️';   // no green light without a sensor
  // A few readings on a phone are not enough to call a room normal, so that line is left out.
  const unsure = p => p.place === 'mine' && p.sensor && !p.level;
  const heat = (p, x) => `${unsure(p) ? '' : `${dot(p)} *${x.heat}*\n`}${x.note ? `_${x.note}_\n\n` : ''}`;   // the limits of the number sit right under it
  function managerPlan(p, l) {
    const w = W[l], x = lines(p, l), key = ['b', p.place, p.date];
    return { text: `*${x.place}*\n${x.date}\n\n${heat(p, x)}💪 ${x.heavy}\n🪑 ${x.rest}\n💧 ${x.water}\n\n${w.ask}`,
      buttons: [{ id: id('yes', l, ...key), title: w.yes }, { id: id('no', l, ...key), title: w.no }, { id: id('where', l, 'b'), title: w.other }] };
  }
  function workerPlan(p, l) {
    const w = W[l], x = lines(p, l);
    return { text: `*${x.place}*\n${x.date}\n\n${heat(p, x)}🪑 ${x.rest}\n💧 ${x.water}\n🤝 ${x.dizzy}`,
      buttons: [{ id: id('ok', l, 'w'), title: w.yes }, { id: id('sick', l, 'w'), title: w.ill }, { id: id('where', l, 'w'), title: w.other }] };
  }

  /* ---------- the conversation ---------- */
  const askLang = () => [{ text: 'Simmmer 🌡️\n\nChoose your language\nभाषा चुनें · ભાષા પસંદ કરો · भाषा निवडा\nভাষা বেছে নিন · மொழியைத் தேர்வுசெய்க\nభాషను ఎంచుకోండి · ಭಾಷೆ ಆರಿಸಿ', list: { button: 'Language / भाषा', rows: LANGS.map(l => ({ id: id('lang', l), title: W[l].name })) } }];
  const askRole = (l, place) => [{ text: W[l].hello, buttons: [['w', 'worker'], ['b', 'boss']].map(([r, k]) => ({ id: id('role', l, r, place || ''), title: W[l][k] })) }];
  const askWhere = (l, r) => [{ text: W[l].where, list: { button: W[l].choose, rows: [{ id: id('plan', l, r, 'demo'), title: W[l].kitchen }, ...MAIN.map((s, i) => ({ id: id('plan', l, r, at(s)), title: W[l].cities[i] })), { id: 'start', title: W[l].language }] } }];
  const sick = l => [{ text: W[l].sick }];

  // First aid is matched before anything else, in any language, whatever was being asked.
  const SICK = /dizz|faint|unwell|\bsick\b|vomit|\bill\b|headache|heat ?stroke|chakk?ar|behosh|\bulti\b|tabiyat|चक्कर|बेहोश|उल्टी|उलटी|बेशुद्ध|तबीयत|बीमार|आजारी|ચક્કર|બેભાન|ઊલટી|ઉલટી|તબિયત|બીમાર|মাথা ঘো|মাথা ঘু|অজ্ঞান|বমি|অসুস্থ|শরীর খারাপ|மயக்க|தலை ?சுற்ற|வாந்தி|కళ్లు తిరు|స్పృహ|వాంతి|ತಲೆ ?ಸುತ್ತ|ಪ್ರಜ್ಞೆ|ವಾಂತಿ|\b108\b/i;
  const SCRIPTS = [['gu', /[\u0A80-\u0AFF]/], ['bn', /[\u0980-\u09FF]/], ['ta', /[\u0B80-\u0BFF]/], ['te', /[\u0C00-\u0C7F]/], ['kn', /[\u0C80-\u0CFF]/]];
  const scriptLang = (t, known) => SCRIPTS.find(([, x]) => x.test(t))?.[0] || (/[\u0900-\u097F]/.test(t) ? known === 'mr' ? 'mr' : 'hi' : null);
  const plain = s => s.toLowerCase().replace(/\(.*?\)|airport/g, '').replace(/[.,!?।]/g, ' ').replace(/\s+/g, ' ').trim();
  function cityIn(text) {
    const t = ` ${plain(text)} `.replace(' bangalore ', ' bengaluru ').replace(' bombay ', ' mumbai ').replace(' calcutta ', ' kolkata ').replace(' madras ', ' chennai ').replace(' baroda ', ' vadodara ').replace(' cochin ', ' kochi ');
    const s = [...MAIN, ...STATIONS].find(x => t.includes(` ${plain(x.name)} `));
    if (s) return at(s);
    for (const l of LANGS) { const i = W[l].cities.findIndex(c => t.includes(c.toLowerCase())); if (i >= 0) return at(MAIN[i]); }
    return null;
  }

  /* input: { id } for a tap, { text }, or { lat, lon }.
   * me: what is remembered about this person, { lang, role, asked, place, team }. team = the bot can message the workers itself.
   * Returns { messages, me, tell }. tell = the plan to send to the workers now. */
  async function reply(input, me = {}, get) {
    const out = (messages, more = {}, tell) => ({ messages, me: { ...me, ...more }, tell });
    const find = place => place === 'mine' ? me.own : planFor(place, get);   // own = the visitor's plan, in the demo page only
    const plan = async (l, r, place) => {
      try { const p = await find(place); return out([r === 'b' ? managerPlan(p, l) : workerPlan(p, l)], { lang: l, role: r, asked: r === 'b' ? [place, p.date] : null }); }
      catch (e) { return out([{ text: W[l].fail, buttons: [{ id: id('plan', l, r, place), title: '🔄' }, { id: id('where', l, r), title: W[l].other }] }], { lang: l, role: r }); }
    };
    if (input.id != null) {
      const [cmd, l, r, place, date] = String(input.id).split('|');
      if (!LANGS.includes(l) || (r && r !== 'w' && r !== 'b') || (place && place !== 'demo' && !(place === 'mine' && me.own) && !/^-?\d{1,2}(\.\d+)?,-?\d{1,3}(\.\d+)?$/.test(place))) return out(askLang());
      if (cmd === 'lang') return out(askRole(l), { lang: l });
      if (cmd === 'role' && r) return place ? plan(l, r, place) : out(askWhere(l, r), { lang: l, role: r });
      if (cmd === 'where' && r) return out(askWhere(l, r), { lang: l, role: r });
      if (cmd === 'plan' && r && place) return plan(l, r, place);
      if (cmd === 'ok') return out([{ text: `👍\n💧 ${W[l].water}` }], { lang: l });
      if (cmd === 'sick') return out(sick(l), { lang: l });
      if (cmd === 'no' && place) return out([{ text: W[l].least, buttons: [{ id: id('team', l, 'b', place, date), title: W[l].team }, { id: id('where', l, 'b'), title: W[l].other }] }], { lang: l, role: 'b' });
      if ((cmd === 'yes' || cmd === 'team') && place) {
        let p; try { p = await find(place); } catch (e) { return plan(l, 'b', place); }
        if (date && date !== p.date) return out([managerPlan(p, l)], { lang: l, role: 'b' });   // an old message: show tomorrow's plan instead
        const own = me.team && place === me.place;
        return out([{ text: own ? W[l].sent : W[l].forward }, { text: workerPlan(p, l).text }], { lang: l, role: 'b' }, own ? p : undefined);
      }
      return out(askLang());
    }
    if (input.lat != null) {
      const place = `${(+input.lat).toFixed(2)},${(+input.lon).toFixed(2)}`;
      return me.lang ? me.role ? plan(me.lang, me.role, place) : out(askRole(me.lang, place)) : out(askRole('en', place), { lang: 'en' });
    }
    const text = String(input.text || '').slice(0, 500), l = scriptLang(text, me.lang) || me.lang;
    if (SICK.test(text) || LANGS.some(x => text.includes(W[x].ill))) return out(sick(l || 'en'), l ? { lang: l } : {});
    if (/^\s*(stop|unsubscribe|बंद|બંધ|বন্ধ|நிறுத்து|ఆపు|ನಿಲ್ಲಿಸು)/i.test(text)) return out([{ text: W[l || 'en'].stop }]);
    if (/\b(language|bhasha)\b|भाषा|ભાષા|ভাষা|மொழி|భాష|ಭಾಷೆ/i.test(text)) return out(askLang());
    const said = /^\s*(yes|ok|haan?|हाँ|हां|हो|હા|হ্যাঁ|ஆம்|అవును|ಹೌದು)(?=$|[\s.,!।])/i.test(text) ? 'yes' : /^\s*(no|nahi+n?|नहीं|नाही|ના|না|இல்லை|లేదు|ಇಲ್ಲ)(?=$|[\s.,!।])/i.test(text) ? 'no' : null;
    if (said && me.role === 'b' && l && (me.asked || me.place)) return reply({ id: id(said, l, 'b', ...(me.asked || [me.place])) }, me, get);
    const place = cityIn(text);
    if (place) return me.role ? plan(l || 'en', me.role, place) : out(askRole(l || 'en', place), { lang: l || 'en' });
    if (me.place && me.role && l) return plan(l, me.role, me.place);   // people on the team list get their own workplace
    if (!me.lang) return l ? out(askRole(l), { lang: l }) : out(askLang());
    if (/^\s*(hi|hello|hey|namaste|start|menu|नमस्ते|नमस्कार|નમસ્તે|নমস্কার|வணக்கம்|నమస్తే|ನಮಸ್ಕಾರ)/i.test(text)) return out(askRole(l), { lang: l });
    return out([{ ...(me.role ? askWhere(l, me.role) : askRole(l))[0], text: `${W[l].huh}` }], { lang: l });
  }
  return { LANGS, W, reply, planFor, ownPlan, lines, managerPlan, workerPlan, when };
});
