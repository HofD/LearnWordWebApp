import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const pages = JSON.parse(readFileSync('src/app/pages.json', 'utf8'));
const dist = 'dist/lw-app/browser/';
const template = readFileSync(dist + 'index.html', 'utf8');
const origin = 'https://learnword.online';

function render(path, file) {
  const page = pages[path];
  const url = origin + path;
  let html = template.replace(/<title>.*?<\/title>/, '<title>' + (page?.title ?? 'Learn Word') + '</title>');
  const tags = {
    'robots': page ? 'index, follow' : 'noindex, nofollow',
    'description': page?.description,
    'og:title': page?.title,
    'twitter:title': page?.title,
    'og:description': page?.description,
    'twitter:description': page?.description,
    'og:url': page && url
  };
  for (const [key, value] of Object.entries(tags)) {
    const pattern = new RegExp('<meta (name|property)="' + key + '"[^>]*>');
    assert.match(html, pattern);
    html = html.replace(pattern, value ? '<meta $1="' + key + '" content="' + value + '">' : '');
  }
  html = html.replace(/<link rel="canonical"[^>]*>/, page ? '<link rel="canonical" href="' + url + '">' : '');
  assert.equal(html.includes('rel="canonical"'), !!page);
  if (!page) html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
  writeFileSync(dist + file, html);
}

render('/', 'index.html');
render('/about', 'about.html');
render('', 'private.html');
