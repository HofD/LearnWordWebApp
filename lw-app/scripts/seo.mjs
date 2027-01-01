import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pageHead } from '../src/app/page-head.mjs';
import { renderPublic, renderHeader } from '../src/app/public-content.mjs';

const read = file => readFileSync(file, 'utf8');
const source = read('src/app/pages.json');
const pages = JSON.parse(source);
const routes = Object.keys(pages);
assert.equal([...source.matchAll(/"\/[^"]*"\s*:/g)].length, routes.length, 'Duplicate URL');
const dist = 'dist/lw-app/browser/';
const template = read(dist + 'index.html');
assert.match(template, /<app-root><\/app-root>/);
assert.match(template, /<title>Learn Word<\/title>/);
const files = Object.fromEntries([...read('nginx.conf').matchAll(/location = (\S+) \{ [^{}]*try_files \/([\w-]+\.html) =404; \}/g)]
  .map(([, path, file]) => [path, file]));
const angular = [...read('src/app/app.routes.ts').matchAll(/path:\s*'([^']*)',\s*component:\s*HomeComponent/g)]
  .map(([, path]) => path === 'ru' ? '/ru/' : '/' + path);
assert.deepEqual(angular.sort(), routes.sort(), 'Angular public routes');
assert.deepEqual(Object.keys(files).sort(), routes, 'Nginx public routes');
assert.equal(new Set(Object.values(files)).size, routes.length);
for (const key of ['title', 'description', 'contentKey']) {
  assert.equal(new Set(Object.values(pages).map(p => p[key].trim())).size, routes.length, 'Duplicate ' + key);
}

function write(file, path, body, lang) {
  const html = template.replace('<html lang="en"', '<html lang="' + lang + '"')
    .replace('<title>Learn Word</title>', () => pageHead(pages, path))
    .replace('<app-root></app-root>', () => '<app-root>' + body + '</app-root>');
  writeFileSync(dist + file, html);
}

for (const [path, key] of Object.entries({'/':'home-en','/ru/':'home-ru','/about':'about-en','/ru/about':'about-ru'})) {
  assert.equal(pages[path]?.contentKey, key, 'Missing translation at ' + path);
}
for (const path of routes) {
  const { contentKey, lang, topic, image, title, description, published } = pages[path];
  assert.equal(published, true, 'Keep drafts outside the shipped registry');
  assert.match(path, /^\/[a-z0-9/-]*$/);
  assert.equal(contentKey, topic + '-' + lang);
  assert.ok(title.trim() && description.trim());
  assert.match(image, /^\/[\w/-]+\.png$/);
  const png = readFileSync(dist + image);
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  const main = renderPublic(contentKey);
  const hrefs = [...main.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
  assert.ok(hrefs.includes('/register'), 'Missing registration link on ' + path);
  const related = routes.filter(route => pages[route].lang === lang && !['home','about'].includes(pages[route].topic));
  if (topic === 'home') {
    for (const route of related) assert.ok(hrefs.includes(route), 'Missing topic link to ' + route);
  } else if (topic !== 'about') {
    assert.ok(hrefs.some(route => pages[route]?.contentKey === 'home-' + lang), 'Missing home link on ' + path);
    assert.ok(related.some(route => route !== path && hrefs.includes(route)), 'Missing related topic on ' + path);
  }
  const body = '<div class="app-layout"><header class="bg-dark">' + renderHeader(contentKey)
    + '</header><main class="app-main">' + main + '</main></div>';
  for (const [, href] of body.matchAll(/href="([^"]+)"/g)) {
    assert.ok(pages[href] || ['/register','/login'].includes(href), 'Missing destination ' + href);
  }
  write(files[path], path, body, lang);
}
write('private.html', '', '', 'en');
writeFileSync(dist + 'seo-check.txt', routes.join('\n') + '\n');
writeFileSync(dist + 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + routes.map(path => '  <url><loc>https://learnword.online' + path + '</loc></url>').join('\n') + '\n</urlset>\n');
