// Run after changing a file that story.html, logger.html or lab.html loads with ?v= in its address: node tests/stamp.js
// Writes each file's fingerprint into the page, so browsers that saved the page fetch the new file.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const app = f => path.join(__dirname, '..', 'app', f), PAGES = ['story.html', 'logger.html', 'lab.html'].filter(p => fs.existsSync(app(p)));
const stamp = html => html.replace(/"([\w./-]+)\?v=\w*"/g, (_, f) => `"${f}?v=${crypto.createHash('sha256').update(fs.readFileSync(app(f))).digest('hex').slice(0, 8)}"`);
if (require.main === module) for (const p of PAGES) fs.writeFileSync(app(p), stamp(fs.readFileSync(app(p), 'utf8')));
module.exports = stamp;
