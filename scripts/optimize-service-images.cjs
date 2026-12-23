// Convert the original generated image sheets to web-friendly files without changing their layout.
const sharp = require('sharp');
const path = require('node:path');

async function main() {
  for (const name of ['services-cleaning', 'services-home', 'services-facilities', 'services-technology']) {
    await sharp(path.join('public', 'images', `${name}.png`))
      .webp({ quality: 82 })
      .toFile(path.join('public', 'images', `${name}.webp`));
  }
  console.log('Service image sheets optimized.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
