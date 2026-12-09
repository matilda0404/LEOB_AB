// Versionsstämplar CSS- och JS-filerna i index.html (?v=<innehållshash>) och skriver en import map,
// så att webbläsaren aldrig blandar cachade gamla moduler med nya (GitHub Pages cachar i 10 min).
// Kör: npm run stamp (efter varje ändring i css/ eller js/). `--check` avslutar med fel om stämplarna är inaktuella.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const hash = (file) =>
  createHash('sha256')
    .update(readFileSync(root + file))
    .digest('hex')
    .slice(0, 10);
const files = (dir, ext) =>
  readdirSync(root + dir)
    .filter((f) => f.endsWith(ext))
    .sort()
    .map((f) => `${dir}/${f}`);

const versions = Object.fromEntries(
  [...files('js', '.js'), ...files('css', '.css')].map((file) => [file, hash(file)]),
);

const before = readFileSync(root + 'index.html', 'utf8');
let html = before;

// href/src till egna css/js-filer, med eller utan tidigare stämpel
html = html.replace(
  /((?:href|src)=")((?:css|js)\/[\w.-]+\.(?:css|js))(?:\?v=[\w]+)?(")/g,
  (m, a, file, b) => (versions[file] ? `${a}${file}?v=${versions[file]}${b}` : m),
);

// import map: relativa importer i modulerna (./layout.js) pekar på samma stämplade adress
const map = {
  imports: Object.fromEntries(
    files('js', '.js').map((file) => [`./${file}`, `./${file}?v=${versions[file]}`]),
  ),
};
const indent = '    ';
const block =
  `${indent}<script type="importmap">\n` +
  JSON.stringify(map, null, 2)
    .split('\n')
    .map((line) => indent + '  ' + line)
    .join('\n') +
  `\n${indent}</script>\n`;
const mapRe = / *<script type="importmap">[\s\S]*?<\/script>\n/;
if (mapRe.test(html)) html = html.replace(mapRe, block);
else html = html.replace(/( *<link rel="modulepreload")/, block + '$1');

if (process.argv.includes('--check')) {
  if (html !== before) {
    console.error('index.html har inaktuella versionsstämplar – kör: npm run stamp');
    process.exit(1);
  }
} else if (html !== before) {
  writeFileSync(root + 'index.html', html);
  console.log('index.html: versionsstämplar uppdaterade');
}
