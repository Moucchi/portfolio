const { readFileSync, writeFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const sharp = require('sharp');

async function main() {
  const sprite = new JSDOM(readFileSync('public/icons.svg', 'utf8'), { contentType: 'image/svg+xml' });
  const kitten = sprite.window.document.getElementById('kitten');
  if (!kitten) throw new Error('Missing #kitten in public/icons.svg');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="6 5 52 52" fill="none" color="#ceff44">
  ${kitten.outerHTML}
</svg>\n`;
  writeFileSync('public/moucchi.svg', svg);
  const sizes = [16, 32, 48, 64, 96];
  const images = await Promise.all(sizes.map(size =>
    sharp(Buffer.from(svg), { density: 288 }).resize(size, size).png().toBuffer()));
  writeFileSync('public/favicon-96.png', images.at(-1));

  const header = Buffer.alloc(6 + sizes.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((png, i) => {
    const entry = 6 + i * 16;
    header[entry] = header[entry + 1] = sizes[i];
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  writeFileSync('public/favicon.ico', Buffer.concat([header, ...images]));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
