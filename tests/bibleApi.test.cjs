const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, imports = {}) {
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', source)((name) => imports[name] ?? require(name), module, module.exports);
  return module.exports;
}
const verse = { reference: 'John 3:16', text: 'For God so loved the world…', verses: [{ verse: 16 }] };

test('requests explicitly select WEB and have a finite timeout', async () => {
  let request;
  const api = load('services/bibleApi.ts', { axios: { get: async (...args) => { request = args; return { data: verse }; } } });
  assert.deepEqual(await api.getVerse('John', 3, 16), verse);
  assert.equal(request[0], 'https://bible-api.com/john%203%3A16');
  assert.equal(request[1].params.translation, 'web');
  assert.equal(request[1].params.single_chapter_book_matching, 'indifferent');
  assert.ok(request[1].timeout > 0 && request[1].timeout <= 15000);
});
test('duplicate simultaneous requests use one network call and successful responses are reused', async () => {
  let calls = 0;
  const api = load('services/bibleApi.ts', { axios: { get: async () => { calls++; return { data: verse }; } } });
  const results = await Promise.all([api.getReference('John 3:16'), api.getReference(' john 3:16 ')]);
  assert.deepEqual(results, [verse, verse]);
  await api.getReference('JOHN 3:16');
  assert.equal(calls, 1);
});
test('requests and cached verses stay separate for different translations', async () => {
  const requests = [];
  const api = load('services/bibleApi.ts', { axios: { get: (_url, options) => new Promise((resolve) => {
    requests.push({ translation: options.params.translation, resolve });
  }) } });
  const webRequest = api.getVerse('John', 3, 16);
  const kjvRequest = api.getVerse('John', 3, 16, 'kjv');
  const duplicateKjvRequest = api.getReference(' john 3:16 ', ' KJV ');
  assert.deepEqual(requests.map(({ translation }) => translation), ['web', 'kjv']);
  const webVerse = { ...verse, text: 'WEB wording', translation_id: 'web' };
  const kjvVerse = { ...verse, text: 'KJV wording', translation_id: 'kjv' };
  requests[0].resolve({ data: webVerse });
  requests[1].resolve({ data: kjvVerse });
  assert.deepEqual(await Promise.all([webRequest, kjvRequest, duplicateKjvRequest]), [webVerse, kjvVerse, kjvVerse]);
  assert.deepEqual(await api.getReference('John 3:16'), webVerse);
  assert.deepEqual(await api.getReference('John 3:16', 'kjv'), kjvVerse);
  assert.equal(requests.length, 2);
});
test('network failures can be retried instead of being cached forever', async () => {
  let calls = 0;
  const api = load('services/bibleApi.ts', { axios: { get: async () => { if (++calls === 1) throw new Error('offline'); return { data: verse }; } } });
  assert.equal(await api.getReference('John 3:16'), null);
  assert.deepEqual(await api.getReference('John 3:16'), verse);
});
test('empty or malformed API responses are treated as failures', async () => {
  for (const data of [{}, { reference: 'John', text: 'text', verses: [] }]) {
    const api = load('services/bibleApi.ts', { axios: { get: async () => ({ data }) } });
    assert.equal(await api.getChapter('John', 1), null);
  }
});
test('all 66 books have chapter limits, including single-chapter books', () => {
  const { ALL_BOOKS, BOOK_CHAPTERS } = load('constants/BibleBooks.ts');
  assert.equal(ALL_BOOKS.length, 66);
  assert.equal(Object.keys(BOOK_CHAPTERS).length, 66);
  assert.equal(BOOK_CHAPTERS.Genesis, 50);
  assert.equal(BOOK_CHAPTERS.Psalms, 150);
  assert.equal(BOOK_CHAPTERS.John, 21);
  assert.equal(BOOK_CHAPTERS.Jude, 1);
  assert.equal(BOOK_CHAPTERS.Revelation, 22);
});
