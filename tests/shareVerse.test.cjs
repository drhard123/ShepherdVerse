const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

test('sharing labels known translations and leaves legacy verses unlabelled', async () => {
  const messages = [];
  const source = ts.transpileModule(fs.readFileSync('services/shareVerse.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', source)(() => ({
    Share: { share: async ({ message }) => { messages.push(message); } },
    Alert: { alert: () => assert.fail('Sharing should succeed') },
  }), module, module.exports);

  await module.exports.shareVerse(' Verse text ', 'John 3:16');
  await module.exports.shareVerse('Verse text', 'John 3:16', ' kjv ');
  await module.exports.shareVerse('Verse text', 'John 3:16', '');
  assert.equal(messages[0], 'Verse text\n\nJohn 3:16 (WEB)\n— ShepherdVerse');
  assert.equal(messages[1], 'Verse text\n\nJohn 3:16 (KJV)\n— ShepherdVerse');
  assert.equal(messages[2], 'Verse text\n\nJohn 3:16\n— ShepherdVerse');
});
