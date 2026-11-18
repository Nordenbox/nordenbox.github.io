const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { read } = require('../scripts/site-utils');
const source = read('article-guard.js');
test('non-article pages do nothing', () => {
  vm.runInNewContext(source, { document: { querySelector: () => null } });
});
test('copy protection works without a source link and leaves outside copying alone', () => {
  const handlers = {};
  const root = { contains: (node) => node === root, addEventListener: (type, fn) => handlers[type] = fn };
  let selected = false, protectedPage = false;
  vm.runInNewContext(source, {
    document: { querySelector: (selector) => selector === 'main .project' ? root : null,
      body: { classList: { add: () => protectedPage = true } },
      addEventListener: (type, fn) => handlers[type] = fn },
    window: { getSelection: () => ({ rangeCount: selected ? 1 : 0, getRangeAt: () => ({ intersectsNode: () => true }) }) }
  });
  assert(protectedPage);
  for (const type of ['copy', 'cut']) {
    let blocked = false;
    handlers[type]({ target: root, preventDefault: () => blocked = true });
    assert(blocked);
    blocked = false;
    handlers[type]({ target: {}, preventDefault: () => blocked = true });
    assert(!blocked);
    selected = true;
    handlers[type]({ target: {}, preventDefault: () => blocked = true });
    assert(blocked);
    selected = false;
  }
});
