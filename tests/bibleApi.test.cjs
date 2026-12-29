const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(file, imports = {}) {
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', source)((name) => imports[name] ?? (name.startsWith('.') ? load(`${path.join(path.dirname(file), name)}.ts`, imports) : require(name)), module, module.exports);
  return module.exports;
}
const verse = { reference: 'John 3:16', text: 'For God so loved the world…', verses: [{ verse: 16, text: 'For God so loved the world…' }] };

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
test('stray line breaks are removed from KJV but poetry lines stay in WEB', async () => {
  const text = 'and darkness\nwas\n upon the face of the deep.\n';
  const api = load('services/bibleApi.ts', { axios: { get: async () => ({ data: { reference: 'Genesis 1:2', text, verses: [{ verse: 2, text }] } }) } });
  const kjv = await api.getVerse('Genesis', 1, 2, 'kjv');
  assert.equal(kjv.text, 'and darkness was upon the face of the deep.');
  assert.equal(kjv.verses[0].text, kjv.text);
  assert.equal((await api.getVerse('Genesis', 1, 2, 'web')).verses[0].text, text);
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


const malayalamChapter = content => ({ data: { chapter: { number: 23, content } } });
test('Malayalam verses come from their chapter, with English keys and clean text', async () => {
  const urls = [];
  const api = load('services/bibleApi.ts', { axios: { get: async (url, options) => {
    urls.push(url);
    assert.ok(options.timeout > 0 && options.timeout <= 15000);
    return malayalamChapter([
      { type: 'hebrew_subtitle', content: ['ദാവീദിന്റെ ഒരു സങ്കീർത്തനം.'] },
      { type: 'verse', number: 1, content: [{ text: 'യഹോവ എന്റെ ഇടയനാകുന്നു;', poem: 1 }, { lineBreak: true }, { text: 'എനിക്കു മുട്ടുണ്ടാകയില്ല.', poem: 1 }, { lineBreak: true }] },
      { type: 'verse', number: 2, content: ['[', { noteId: 0 }, { text: 'രണ്ടാം വാക്യം', wordsOfJesus: true }, '.'] },
    ]);
  } } });
  const [first, second] = await Promise.all([api.getReference('psalm 23:1', 'mal'), api.getVerse('Psalms', 23, 2, 'mal')]);
  assert.deepEqual(urls, ['https://bible.helloao.org/api/mal_fbf/PSA/23.json']);
  assert.equal(first.reference, 'Psalms 23:1');
  assert.equal(first.text, 'യഹോവ എന്റെ ഇടയനാകുന്നു;\nഎനിക്കു മുട്ടുണ്ടാകയില്ല.');
  assert.deepEqual([first.verses[0].book_name, first.verses[0].chapter], ['Psalms', 23]);
  assert.equal(second.text, '[രണ്ടാം വാക്യം.');
  assert.equal((await api.getChapter('Psalms', 23, 'mal')).verses.length, 2);
  assert.equal(await api.getVerse('Psalms', 23, 99, 'mal'), null);
  assert.equal(urls.length, 1);
});
test('a failed Malayalam request can be retried', async () => {
  let calls = 0;
  const api = load('services/bibleApi.ts', { axios: { get: async () => {
    if (++calls === 1) throw new Error('offline');
    return malayalamChapter([{ type: 'verse', number: 16, content: ['വചനം'] }]);
  } } });
  assert.equal(await api.getReference('john 3:16', 'mal'), null);
  assert.equal((await api.getReference('john 3:16', 'mal')).text, 'വചനം');
});
test('every book has a Malayalam name and code, and references are shown in the Bible language', () => {
  const { ALL_BOOKS } = load('constants/BibleBooks.ts');
  const { BOOK_CODES, MALAYALAM_NAMES } = load('constants/malayalamBooks.ts');
  assert.equal(new Set(ALL_BOOKS.map(book => BOOK_CODES[book])).size, 66);
  assert.equal(new Set(ALL_BOOKS.map(book => MALAYALAM_NAMES[book])).size, 66);
  assert.deepEqual([BOOK_CODES.Malachi, BOOK_CODES.Matthew, BOOK_CODES.Revelation], ['MAL', 'MAT', 'REV']);
  const { displayReference } = load('services/references.ts');
  assert.equal(displayReference('John 3:16', 'mal'), 'യോഹന്നാൻ 3:16');
  assert.equal(displayReference('psalm 23:1', 'mal'), 'സങ്കീർത്തനങ്ങൾ 23:1');
  assert.equal(displayReference('John 3:16', 'web'), 'John 3:16');
  assert.equal(displayReference('John 3:16', ''), 'John 3:16');
  assert.equal(displayReference(displayReference('1 John 4:19', 'mal'), 'mal'), '1 യോഹന്നാൻ 4:19');
  assert.equal(displayReference('My own words', 'mal'), 'My own words');
});
