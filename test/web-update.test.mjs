import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('each web release reloads its assets together and serves them offline from the active cache', async () => {
  const source = await readFile(new URL('../web/sw.js', import.meta.url), 'utf8');
  const scope = 'https://example.test/TAGASUBAYBAY/';
  const events = {}, entries = new Map();
  let cacheName;
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        const url = new URL(request.url);
        assert.equal(request.cache, 'reload');
        assert.equal(url.searchParams.get('build'), cacheName);
        entries.set(url.pathname, request.url);
      }
    },
    match(request, options) {
      assert.equal(options.ignoreSearch, true);
      return entries.get(new URL(request.url).pathname);
    }
  };
  vm.runInNewContext(source, {
    self: { registration: { scope }, location: new URL(scope), addEventListener: (name, handler) => { events[name] = handler; } },
    caches: { open: async name => { if (cacheName) assert.equal(name, cacheName); cacheName = name; return cache; } },
    URL, Request, fetch: () => { throw new Error('Offline'); }
  });
  let pending;
  events.install({ waitUntil: value => { pending = value; } });
  await pending;
  for (const file of ['', 'app.js', 'core.js', 'theme.css', 'assets/book-crest.webp', 'assets/reading-courtyard.webp', 'assets/school-courtyard.webp']) {
    const url = new URL(file, scope);
    url.search = '?qa=1';
    events.fetch({ request: new Request(url), respondWith: value => { pending = value; } });
    assert.equal(new URL(await pending).searchParams.get('build'), cacheName);
  }
});
