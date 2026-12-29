const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

test('sharing labels known translations and leaves legacy verses unlabelled', async () => {
  const messages = [];
  const reactNative = {
    Share: { share: async ({ message }) => { messages.push(message); } },
    Alert: { alert: () => assert.fail('Sharing should succeed') },
  };
  const load = file => {
    const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const module = { exports: {} };
    new Function('require', 'module', 'exports', source)(
      name => name === 'react-native' ? reactNative : load(`${path.join(path.dirname(file), name)}.ts`), module, module.exports);
    return module.exports;
  };
  const { shareVerse } = load('services/shareVerse.ts');

  await shareVerse(' Verse text ', 'John 3:16');
  await shareVerse('Verse text', 'John 3:16', ' kjv ');
  await shareVerse('Verse text', 'John 3:16', '');
  await shareVerse('വചനം', 'John 3:16', 'mal');
  assert.equal(messages[3], 'വചനം\n\nയോഹന്നാൻ 3:16 (MAL)\n— ShepherdVerse');
  assert.equal(messages[0], 'Verse text\n\nJohn 3:16 (WEB)\n— ShepherdVerse');
  assert.equal(messages[1], 'Verse text\n\nJohn 3:16 (KJV)\n— ShepherdVerse');
  assert.equal(messages[2], 'Verse text\n\nJohn 3:16\n— ShepherdVerse');
});
