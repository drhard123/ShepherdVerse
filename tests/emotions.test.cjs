const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file) {
  const module = { exports: {} };
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  new Function('require', 'module', 'exports', outputText)(name => name, module, module.exports);
  return module.exports;
}

const { EMOTION_GROUPS, UNSURE, findEmotion, isHeavy } = load('constants/emotions.ts');
const { BOOK_CHAPTERS } = load('constants/BibleBooks.ts');
const { CARD_TEMPLATES } = load('constants/cardTemplates.ts');
const emotions = [UNSURE, ...EMOTION_GROUPS.flatMap(group => group.emotions)];

test('every emotion has a unique id, existing artwork and valid, unrepeated verses', () => {
  assert.equal(new Set(emotions.map(({ id }) => id)).size, emotions.length);
  const books = new Map(Object.entries(BOOK_CHAPTERS).map(([name, chapters]) => [name.toLowerCase(), chapters]));
  for (const emotion of emotions) {
    assert.ok(CARD_TEMPLATES.some(({ id }) => id === emotion.template), `${emotion.id}: artwork`);
    assert.equal(new Set(emotion.verses).size, emotion.verses.length, `${emotion.id}: repeated verse`);
    for (const reference of emotion.verses) {
      const [, book, chapter] = reference.match(/^(.+) (\d+):\d+$/);
      const chapters = books.get(book === 'psalm' ? 'psalms' : book);
      assert.ok(chapters >= Number(chapter), `${emotion.id}: ${reference}`);
    }
  }
});

test('unknown emotions fall back to general comfort, and only hard feelings show the support message', () => {
  assert.equal(findEmotion('anxious').topic, 'Anxiety');
  assert.equal(findEmotion('missing'), UNSURE);
  assert.equal(findEmotion(undefined), UNSURE);
  assert.equal(isHeavy('sad'), true);
  assert.equal(isHeavy('grateful'), false);
});
