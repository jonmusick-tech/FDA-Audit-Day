const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set(['.git', 'node_modules', 'test-results', 'playwright-report', 'blob-report']);
const NEEDLE = ['R', 'o', 'c', 'h', 'e'].join('');

function walk(dir, acc) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

test('repository never names the employer', () => {
  const root = path.resolve(__dirname, '..');
  const hits = [];
  for (const file of walk(root, [])) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); }
    catch (e) { continue; }
    if (text.includes(NEEDLE) || text.toLowerCase().includes(NEEDLE.toLowerCase())) {
      hits.push(path.relative(root, file));
    }
  }
  expect(hits, 'employer name must not appear in any repo file, including comments').toEqual([]);
});
