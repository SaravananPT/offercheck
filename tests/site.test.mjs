import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

test('browser JS files parse', () => {
  for (const f of ['web/app.js', 'src/tax.js']) execSync(`node --check ${f}`);
});

test('build produces all pages with no unfilled placeholders', () => {
  execSync('node scripts/build.mjs', { stdio: 'pipe' });
  for (const f of ['index.html', 'app.js', 'tax.js', 'config.js', 'sitemap.xml', 'ctc/index.html', 'ctc/10-lpa/index.html', 'ctc/1-crore/index.html', 'privacy.html']) {
    assert.ok(existsSync(`site/${f}`), f);
  }
  const html = readFileSync('site/index.html', 'utf8');
  assert.ok(!html.includes('{{'), 'placeholder left in index.html');
  execSync('node --check site/config.js');
  const sm = readFileSync('site/sitemap.xml', 'utf8');
  assert.equal((sm.match(/<loc>/g) || []).length, 51);
});
