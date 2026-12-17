import { strict as assert } from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist/portfolio/browser';
const files = readdirSync(root, { recursive: true, withFileTypes: true });
for (const file of files) {
  assert.ok(!file.isSymbolicLink(), 'Unexpected link in public output');
  assert.doesNotMatch(file.name, /^(?:documents|releve[-_].*|CV[-_].*|\.env.*)$|\.(pdf|map|pem|key|bundle)$/i);
  if (file.isFile() && /\.(?:html|js|json|xml|txt|svg|css)$/i.test(file.name)) {
    const content = readFileSync(join(file.parentPath, file.name), 'utf8');
    assert.ok(!/HENRIK_API_KEY|drive\.google\.com|BEGIN [A-Z ]*PRIVATE KEY|api\.henrikdev\.xyz|github_pat_|ghp_[a-zA-Z0-9]{36}/i.test(content), 'Unexpected private content in ' + file.name);
  }
}
const stats = JSON.parse(readFileSync(join(root, 'valorant.json'), 'utf8'));
assert.deepEqual(Object.keys(stats).sort(), ['asOf','games','kd','rank','sample','season','wins']);
for (const prefix of ['', 'en']) {
  const page = readFileSync(join(root, prefix, 'index.html'), 'utf8');
  assert.ok(page.includes('datetime="' + stats.asOf + '"'), 'Wrong stats date');
  assert.doesNotMatch(page, /href="[^"]*\.pdf|href="[^"]*\/documents\//i);
}
console.log('Public bundle and Valorant snapshot checked.');
