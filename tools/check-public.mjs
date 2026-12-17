import { strict as assert } from 'node:assert';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = 'dist/portfolio/browser';
copyFileSync('dist/portfolio/3rdpartylicenses.txt', join(root, '3rdpartylicenses.txt'));
assert.equal(
  readFileSync(join(root, 'LICENSE.txt'), 'utf8').trim(),
  readFileSync('LICENSE', 'utf8').trim(),
);
const proofs = new Map();
const { PUBLIC_GOOGLE_FILE: google, PUBLIC_BING_ID: bing } = process.env;
if (google || bing) {
  if (!/^google[a-f0-9]{16}\.html$/.test(google ?? '') || !/^[A-F0-9]{32}$/.test(bing ?? '')) {
    throw new Error('Invalid site verification configuration');
  }
  proofs.set(google, 'google-site-verification: ' + google);
  proofs.set(
    'BingSiteAuth.xml',
    '<?xml version="1.0" encoding="utf-8"?>\n<users>\n  <user>' + bing + '</user>\n</users>\n',
  );
  for (const [name, content] of proofs) {
    writeFileSync(join(root, name), content, { flag: 'wx' });
  }
}
const permitted = [
  /^(?:index(?:\.csr)?\.html|en\/index\.html|404\.html|favicon-96\.png|favicon\.ico|moucchi\.svg|icons\.svg|forme\.webp|robots\.txt|sitemap\.xml|valorant\.json)$/,
  /^(?:LICENSE|THIRD-PARTY-NOTICES|3rdpartylicenses)\.txt$/,
  /^(?:main|chunk|polyfills)-[a-zA-Z0-9_-]+\.js$/,
  /^styles-[a-zA-Z0-9_-]+\.css$/,
  /^fonts\/[\w-]+(?:\.woff2|-LICENSE\.txt)$/,
  /^art\/(?:responsive\/)?[\w-]+\.(?:avif|webp|svg)$/,
];
const files = readdirSync(root, { recursive: true, withFileTypes: true });
for (const file of files) {
  assert.ok(!file.isSymbolicLink(), 'Unexpected link in public output');
  if (file.isDirectory()) continue;
  const name = relative(root, join(file.parentPath, file.name)).split(sep).join('/');
  assert.ok(
    proofs.has(name) || permitted.some((pattern) => pattern.test(name)),
    'Unexpected public file: ' + name,
  );
  assert.doesNotMatch(
    file.name,
    /^(?:documents|releve[-_].*|CV[-_].*|\.env.*)$|\.(pdf|map|pem|key|bundle)$/i,
  );
  if (file.isFile() && /\.(?:html|js|json|xml|txt|svg|css)$/i.test(file.name)) {
    const content = readFileSync(join(file.parentPath, file.name), 'utf8');
    if (proofs.has(name)) assert.ok(content === proofs.get(name), 'Invalid site verification file');
    assert.ok(
      !/HENRIK_API_KEY|drive\.google\.com|BEGIN [A-Z ]*PRIVATE KEY|api\.henrikdev\.xyz|github_pat_|ghp_[a-zA-Z0-9]{36}/i.test(
        content,
      ),
      'Unexpected private content in ' + file.name,
    );
  }
}
const stats = JSON.parse(readFileSync(join(root, 'valorant.json'), 'utf8'));
assert.equal(Object.keys(stats).sort().join(','), 'asOf,games,kd,rank,sample,season,wins');
for (const prefix of ['', 'en']) {
  const page = readFileSync(join(root, prefix, 'index.html'), 'utf8');
  assert.ok(page.includes('datetime="' + stats.asOf + '"'), 'Wrong stats date');
  const links = page.matchAll(/href="([^"]*(?:\.pdf|\/documents\/)[^"]*)"/gi);
  assert.deepEqual(
    Array.from(links, (link) => link[1]),
    Array(2).fill('https://www.moucchi.me/CV-Emmanuel-Rafidinjanahary.pdf'),
  );
}
console.log('Public bundle and Valorant snapshot checked.');
