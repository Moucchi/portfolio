const sharp = require('sharp');
const { mkdir } = require('node:fs/promises');

async function encode(name, widths) {
  const image = sharp(`public/art/${name}.webp`);
  const { width: original } = await image.metadata();
  for (const width of [...widths, original]) {
    const dest = `public/art/responsive/${name}-${width}`;
    const resized = image.clone().resize({ width, withoutEnlargement: true });
    await resized.clone().avif({ quality: 63, effort: 5, chromaSubsampling: '4:4:4' })
      .toFile(dest + '.avif');
    if (width < original) {
      await resized.webp({ quality: 88, effort: 5 }).toFile(dest + '.webp');
    }
  }
}

async function main() {
  await mkdir('public/art/responsive', { recursive: true });
  await encode('lanterne', [384, 576, 768, 1024]);
  await encode('hors-du-code', [640, 896, 1280, 1600]);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
