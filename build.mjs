import { readFile, writeFile } from 'node:fs/promises';

const path = name => new URL(name, import.meta.url);
const read = name => readFile(path(name), 'utf8');
const [html, css, course, practice, study, app, photo, scope, mit, cc] = await Promise.all([
  read('index.html'), read('styles.css'), read('course.mjs'), read('practice.mjs'), read('study.mjs'), read('app.mjs'),
  readFile(path('assets/bologna.png')),
  read('LICENSE'), read('LICENSES/MIT.txt'), read('LICENSES/CC-BY-NC-SA-4.0.txt'),
]);

const embeddedCss = css.replace('./assets/bologna.png', `data:image/png;base64,${photo.toString('base64')}`);
const script = [course, practice, study, 'const correct = isUnaided;', app].join('\n')
  .replace(/^import [^;]+;\r?\n/gm, '')
  .replace(/^export /gm, '')
  .replace(/<\/script/gi, '<\\/script');

const notices = [scope, mit, cc].join('\n').replace(/<\/script/gi, '<\\/script');
const standalone = html
  .replace('<link rel="license" href="./LICENSE">', () =>
    `<link rel="license" href="#licenses">\n    <script type="text/plain" id="licenses">\n${notices}</script>`)
  .replace('<link rel="stylesheet" href="./styles.css">', () => `<style>\n${embeddedCss}</style>`)
  .replace('<script type="module" src="./app.mjs"></script>', () => `<script type="module">\n${script}</script>`);

await writeFile(path('Monte-Bre.html'), standalone, 'utf8');
console.log('Built Monte-Bre.html');
