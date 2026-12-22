// Run after changing story.js, heat.js or story.woff2: node tests/stamp_story.js
// Writes each file's fingerprint into story.html, so browsers that saved the story fetch the new file.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const app = f => path.join(__dirname, '..', 'app', f);
const stamp = html => html.replace(/"([\w.-]+)\?v=\w*"/g, (_, f) => `"${f}?v=${crypto.createHash('sha256').update(fs.readFileSync(app(f))).digest('hex').slice(0, 8)}"`);
if (require.main === module) fs.writeFileSync(app('story.html'), stamp(fs.readFileSync(app('story.html'), 'utf8')));
module.exports = stamp;
