/* Rebuilds app/data/bot-example.js from the site's own example kitchen, so the chat and the site show the same plan.
 * Needs Playwright. Run: node tests/make_bot_example.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.addInitScript(() => { let f; Object.defineProperty(window, 'SimmmerHome', { set(x) { f = x; }, get() { return a => { window.siteModel = a.model; return f(a); }; } }); });
  await p.goto('file://' + path.join(__dirname, '../app/index.html'), { waitUntil: 'domcontentloaded' });
  const day = await p.evaluate(() => { const d = window.siteModel({ src: 'demo', today: 37, weeks: 3, air: 0.3 }).days[0]; return { date: [d.date.getFullYear(), d.date.getMonth() + 1, d.date.getDate()].map(x => String(x).padStart(2, '0')).join('-'), w: d.hrs.map(x => Math.round(x.w * 100) / 100) }; });
  await b.close();
  fs.writeFileSync(path.join(__dirname, '../app/data/bot-example.js'), `/* Heat score by hour in the site's example kitchen (made-up kitchen, real weather). Made by tests/make_bot_example.js */
(function (r, d) { if (typeof module === 'object' && module.exports) module.exports = d; else r.SIMMMER_BOT_EXAMPLE = d; })(typeof self !== 'undefined' ? self : this, ${JSON.stringify(day)});\n`);
})();
