/* Rebuilds app/data/lab-weather.js: the 22 days of real Ahmedabad weather that the simulator lab needs, cut out of data/demo.js.
 * Each value is two base-36 digits: (degrees + 5) x 10. Run: node tests/make_lab_weather.js */
const fs = require('node:fs'), path = require('node:path');
global.window = {}; require('../app/data/demo.js');
const D = window.SIMMMER_DEMO, from = 17 * 24, to = 39 * 24;   // 18 April to 9 May 2026
const pack = x => x.slice(from, to).map(v => { if (!Number.isFinite(v)) throw new Error('missing value'); return Math.round((v + 5) * 10).toString(36).padStart(2, '0'); }).join('');
const out = { from: '2026-04-18', t: pack(D.t), td: pack(D.td), ft: pack(D.f[1][0]), ftd: pack(D.f[1][1]) };
fs.writeFileSync(path.join(__dirname, '../app/data/lab-weather.js'), `/* Real weather at Ahmedabad, hour by hour, 18 April to 9 May 2026: air (t) and dew point (td) measured at the station, and the forecast made one day before (ft, ftd).
 * Two base-36 digits each: (degrees + 5) x 10. Made by tests/make_lab_weather.js from data/demo.js */
(function (r, d) { if (typeof module === 'object' && module.exports) module.exports = d; else r.LAB_WEATHER = d; })(typeof self !== 'undefined' ? self : this, ${JSON.stringify(out)});\n`);
