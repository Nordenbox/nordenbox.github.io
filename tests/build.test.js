const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { htmlFiles, read, root } = require('../scripts/site-utils');
test('builds are deterministic and retain every article body', () => {
  const files = [...htmlFiles(), 'content-index.js'];
  const before = new Map(files.map((file) => [file, read(file)]));
  execFileSync(process.execPath, ['scripts/build-site.js'], { cwd: root });
  for (const [file, text] of before) assert.equal(read(file), text, file + ' changed on repeat build');
});
test('feed dates and fiction types come from explicit metadata', () => {
  const script = read('scripts/generate-content-index.js');
  assert(!script.includes('mtime'));
  assert(!script.includes("|| 'literature'"));
});
