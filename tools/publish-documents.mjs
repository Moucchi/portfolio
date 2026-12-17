import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
assert.ok(source, 'Missing publication directory');
const output = 'dist/portfolio/browser';
const template = readFileSync('tools/document.html', 'utf8');
const cv = 'CV-Emmanuel-Rafidinjanahary.pdf';
const attachments = [
  ['releve-baccalaureat', 'Baccalauréat', 'Relevé de notes'],
  ['releve-master-1', 'Master 1', 'Relevé de notes'],
];

copyFileSync(join(source, cv), join(output, cv));
for (const [name, title, description] of attachments) {
  const file = name + '.pdf';
  const folder = join(output, 'documents', file);
  const html = template
    .replaceAll('{{title}}', title)
    .replaceAll('{{description}}', description)
    .replaceAll('{{label}}', description + ' · ' + title)
    .replaceAll('{{file}}', file)
    .replace('{{pdf}}', readFileSync(join(source, file), 'base64'))
    .replace('{{image}}', readFileSync(join(source, name + '.webp'), 'base64'));
  assert.match(html, /name="robots" content="noindex,/);
  assert.match(html, /data:application\/pdf;base64,JVBER/);
  assert.match(html, /data:image\/webp;base64,UklGR/);
  assert.doesNotMatch(html, /\{\{|https?:\/\//);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'index.html'), html);
}
