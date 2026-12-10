// Membuat src/components/leafletAssets.js dari paket npm leaflet, supaya peta tidak bergantung pada CDN
// (koneksi lemah atau wifi yang memblokir CDN). Jalankan ulang bila versi Leaflet diganti:
//   npm pack leaflet@1.9.4 && tar xzf leaflet-1.9.4.tgz && node tools/build-leaflet-assets.js package
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || 'package';
const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
const js = fs.readFileSync(path.join(dir, 'dist/leaflet.js'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'dist/leaflet.css'), 'utf8');
const license = fs.readFileSync(path.join(dir, 'LICENSE'), 'utf8').trim().split('\n').map((l) => `// ${l}`.trimEnd()).join('\n');
const out = `// Dibuat otomatis oleh tools/build-leaflet-assets.js dari leaflet@${pkg.version}. Jangan diedit manual.
${license}
/* eslint-disable */
export const LEAFLET_VERSION = ${JSON.stringify(pkg.version)};
export const LEAFLET_CSS = ${JSON.stringify(css)};
export const LEAFLET_JS = ${JSON.stringify(js)};
`;
fs.writeFileSync(path.join(__dirname, '..', 'src/components/leafletAssets.js'), out);
console.log(`leafletAssets.js: leaflet@${pkg.version}, ${out.length} bytes`);
