const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

const compiled = new Map();
const tick = () => new Promise(resolve => setImmediate(resolve));

function boot(files = new Map(), platform = 'android', browser = new Map()) {
  const schemes = [];
  let activeWrites = 0;
  let maxWrites = 0;
  const fileSystem = {
    documentDirectory: '/docs/',
    async getInfoAsync(path) { await tick(); return { exists: files.has(path) }; },
    async readAsStringAsync(path) { return files.get(path); },
    async writeAsStringAsync(path, content) {
      activeWrites++;
      maxWrites = Math.max(maxWrites, activeWrites);
      await tick();
      files.set(path, content);
      activeWrites--;
    },
    async deleteAsync(path) { files.delete(path); },
  };
  const globals = { localStorage: {
    getItem: key => browser.get(key) ?? null,
    setItem: (key, value) => browser.set(key, value),
    removeItem: key => browser.delete(key),
  } };
  const modules = new Map();
  function load(name) {
    if (modules.has(name)) return modules.get(name).exports;
    if (!compiled.has(name)) {
      compiled.set(name, ts.transpileModule(fs.readFileSync(`services/${name}.ts`, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
      }).outputText);
    }
    const module = { exports: {} };
    modules.set(name, module);
    const imports = id => {
      if (id === 'expo-file-system/legacy') return fileSystem;
      if (id === 'react-native') return { Platform: { OS: platform }, Appearance: { setColorScheme: scheme => schemes.push(scheme) } };
      if (id.startsWith('./')) return load(id.slice(2));
      return require(id);
    };
    new Function('require', 'module', 'exports', 'globalThis', compiled.get(name))(imports, module, module.exports, globals);
    return module.exports;
  }
  return { load, schemes, getMaxWrites: () => maxWrites };
}

test('imports legacy bookmarks without duplicates and preserves their metadata and existing highlights', async () => {
  const files = new Map([
    ['/docs/bookmarks.json', JSON.stringify([
      { reference: 'John 3:16', text: 'legacy John', savedAt: '2026-01-01', emotion: 'hope' },
      { reference: 'Psalms 23:1', text: 'legacy Psalm', savedAt: '2026-01-02' },
    ])],
    ['/docs/reading.json', JSON.stringify({ version: 0, state: {
      bookmarks: [{ reference: 'John 3:16', text: 'current John' }], highlights: ['John 1:1'],
    } })],
  ]);
  const reading = boot(files).load('readingStore');
  await reading.waitForReadingStore();
  await reading.flushReadingStore();
  const state = reading.useReadingStore.getState();
  assert.equal(state.bookmarks.length, 2);
  assert.deepEqual(state.bookmarks.find(verse => verse.reference === 'John 3:16'), {
    reference: 'John 3:16', text: 'current John', savedAt: '2026-01-01', emotion: 'hope',
  });
  assert.deepEqual(state.highlights, ['John 1:1']);
  assert.equal(JSON.parse(files.get('/docs/bookmarks.json')).length, 2, 'retain the original backup');
});

test('saving during hydration waits for existing bookmarks and shares one collection with the reader', async () => {
  const files = new Map([['/docs/bookmarks.json', JSON.stringify([{ reference: 'John 3:16', text: 'John' }])]]);
  const app = boot(files);
  const reading = app.load('readingStore');
  const storage = app.load('storage');
  assert.equal(reading.useReadingStore.getState().hydrated, false);
  await storage.saveBookmark({ reference: 'Genesis 1:1', text: 'Genesis', translation: 'kjv', emotion: 'hope' });
  assert.equal(await storage.isBookmarked('John 3:16'), true);
  assert.equal((await storage.getBookmarks()).length, 2);
  const added = reading.useReadingStore.getState().bookmarks.find(verse => verse.reference === 'Genesis 1:1');
  assert.equal(added.translation, 'kjv');
  assert.equal(added.emotion, 'hope');
  assert.ok(added.savedAt);
});

test('cleared legacy bookmarks stay cleared after restart while highlights persist', async () => {
  const files = new Map([['/docs/bookmarks.json', JSON.stringify([{ reference: 'John 3:16', text: 'John' }])]]);
  const app = boot(files);
  const reading = app.load('readingStore');
  await reading.waitForReadingStore();
  reading.useReadingStore.getState().toggleHighlight('John 2:1');
  await app.load('storage').clearBookmarks();
  const restarted = boot(files).load('readingStore');
  await restarted.waitForReadingStore();
  await restarted.flushReadingStore();
  assert.deepEqual(restarted.useReadingStore.getState().bookmarks, []);
  assert.deepEqual(restarted.useReadingStore.getState().highlights, ['John 2:1']);
});

test('rapid bookmark changes serialize writes and retain the latest snapshot', async () => {
  const files = new Map();
  const app = boot(files);
  const reading = app.load('readingStore');
  await reading.waitForReadingStore();
  const state = reading.useReadingStore.getState();
  state.toggleBookmark({ reference: 'Luke 1:1', text: 'Luke' });
  state.toggleBookmark({ reference: 'Mark 1:1', text: 'Mark' });
  state.toggleBookmark({ reference: 'Luke 1:1', text: 'Luke' });
  await reading.flushReadingStore();
  assert.equal(app.getMaxWrites(), 1);
  assert.deepEqual(JSON.parse(files.get('/docs/reading.json')).state.bookmarks.map(verse => verse.reference), ['Mark 1:1']);
});

test('web bookmarks and metadata survive reload and removal uses the same store', async () => {
  const browser = new Map();
  let app = boot(new Map(), 'web', browser);
  await app.load('storage').saveBookmark({ reference: 'Romans 8:28', text: 'Romans', emotion: 'faith', translation: 'web' });
  app = boot(new Map(), 'web', browser);
  const storage = app.load('storage');
  const bookmarks = await storage.getBookmarks();
  assert.equal(bookmarks[0].reference, 'Romans 8:28');
  assert.equal(bookmarks[0].emotion, 'faith');
  assert.equal(bookmarks[0].translation, 'web');
  await storage.removeBookmark('Romans 8:28');
  assert.equal((await storage.getBookmarks()).length, 0);
  assert.deepEqual(JSON.parse(browser.get('shepherdverse-reading')).state.bookmarks, []);
});

test('settings serialize rapid changes and persist font and translation on native and web', async () => {
  const files = new Map();
  const app = boot(files);
  let settings = app.load('settingsService');
  await Promise.all([18, 20, 24].map(fontSize => settings.saveSettings({ ...settings.DEFAULT_SETTINGS, translation: 'kjv', fontSize })));
  assert.equal((await settings.loadSettings()).fontSize, 24);
  assert.equal((await settings.loadSettings()).translation, 'kjv');
  assert.equal(app.getMaxWrites(), 1);
  const browser = new Map();
  settings = boot(new Map(), 'web', browser).load('settingsService');
  await settings.saveSettings({ ...settings.DEFAULT_SETTINGS, translation: 'kjv', fontSize: 22 });
  settings = boot(new Map(), 'web', browser).load('settingsService');
  assert.equal((await settings.loadSettings()).translation, 'kjv');
  assert.equal((await settings.loadSettings()).fontSize, 22);
});

test('dark mode is restored from saved settings after a restart', async () => {
  const files = new Map();
  let app = boot(files);
  const { saveSettings, DEFAULT_SETTINGS } = app.load('settingsService');
  assert.equal(app.load('themeStore').useThemeStore.getState().dark, false);
  await saveSettings({ ...DEFAULT_SETTINGS, darkMode: true });
  app = boot(files);
  const theme = app.load('themeStore').useThemeStore;
  await theme.getState().load();
  assert.equal(theme.getState().dark, true);
  assert.deepEqual(app.schemes, ['dark']);
  theme.getState().setDark(false);
  assert.deepEqual(app.schemes, ['dark', 'light']);
});

test('WEB is the default, KJV and Malayalam are kept and removed translations fall back to WEB', async () => {
  const translationFor = async saved => {
    const files = new Map(saved ? [['/docs/settings.json', JSON.stringify({ translation: saved, fontSize: 20 })]] : []);
    return (await boot(files).load('settingsService').loadSettings()).translation;
  };
  assert.equal(await translationFor(null), 'web');
  assert.equal(await translationFor('kjv'), 'kjv');
  assert.equal(await translationFor('mal'), 'mal');
  for (const removed of ['asv', 'bbe', 'darby', 'ylt']) assert.equal(await translationFor(removed), 'web');
  const { TRANSLATIONS } = boot().load('translations');
  assert.deepEqual(TRANSLATIONS.map(({ id }) => id), ['web', 'kjv', 'mal']);
});
