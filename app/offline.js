/* Keeps the story, the logger page and the lab working on bad internet: once opened, they open again even with none.
 * Each page registers this file for its own address only, and keeps its own shelf of saved files.
 * The page: ask the site first, but show the saved copy if the answer takes over 2 seconds.
 * Its other files carry a version in their address (?v=), so a saved one is never out of date. */
const page = registration.scope, shelf = () => caches.open(page);

// Save a new page only together with every file it needs, then drop what it no longer uses.
async function save(answer) {
  const html = await answer.clone().text(), box = await shelf();
  const files = [...html.matchAll(/"([\w./-]+\?v=\w+)"/g)].map(m => new URL(m[1], page).href);
  await Promise.all(files.map(async f => await box.match(f) || box.add(f)));
  await box.put(page, answer);
  for (const old of await box.keys()) if (old.url !== page && !files.includes(old.url)) await box.delete(old);
}

onactivate = () => caches.delete('story');   // the shelf that the first version used
oninstall = e => e.waitUntil(fetch(page).then(save));
onfetch = e => {
  const opening = e.request.mode === 'navigate';
  if (!opening && !e.request.url.includes('?v=')) return;
  e.respondWith((async () => {
    const saved = await (await shelf()).match(opening ? page : e.request.url);
    if (saved && !opening) return saved;
    const fresh = fetch(e.request);
    if (!saved) return fresh;
    e.waitUntil(fresh.then(r => r.ok && save(r.clone())).catch(() => {}));
    return Promise.race([fresh.catch(() => saved), new Promise(done => setTimeout(done, 2000, saved))]);
  })());
};
