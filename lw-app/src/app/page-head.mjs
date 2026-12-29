const origin = 'https://learnword.online';
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function pageHead(pages, path) {
  const page = pages[path];
  if (!page?.published) return '<title>Learn Word</title><meta name="robots" content="noindex, nofollow">';
  const { lang, topic, title, description } = page;
  const url = origin + path;
  const image = origin + page.image;
  const alt = lang === 'ru' ? 'Learn Word — карточки слов' : 'Learn Word — vocabulary flashcards';
  const tags = {
    robots: 'index, follow', description,
    'og:type': 'website', 'og:site_name': 'Learn Word',
    'og:locale': lang === 'ru' ? 'ru_RU' : 'en_US',
    'og:title': title, 'og:description': description, 'og:url': url,
    'og:image': image, 'og:image:alt': alt, 'og:image:width': '1200', 'og:image:height': '630',
    'twitter:card': 'summary_large_image', 'twitter:title': title,
    'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': alt
  };
  const links = Object.fromEntries(Object.entries(pages)
    .filter(([, p]) => p.published && p.topic === topic)
    .map(([route, p]) => [p.lang, origin + route]));
  const schema = {
    '@context': 'https://schema.org',
    '@type': topic === 'home' ? 'EducationalApplication' : topic === 'about' ? 'AboutPage' : 'WebPage',
    name: topic === 'home' ? 'Learn Word' : title, url, inLanguage: lang, description,
    ...(topic === 'home' && { operatingSystem: 'Web', applicationCategory: 'EducationalApplication', isAccessibleForFree: true })
  };
  return [
    '<title>' + escape(title) + '</title>',
    ...Object.entries(tags).map(([key, value]) =>
      '<meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + escape(value) + '">'),
    '<link rel="canonical" href="' + escape(url) + '">',
    ...(links.en && links.ru ? Object.entries({...links, 'x-default': links.en}).map(([language, href]) =>
      '<link rel="alternate" hreflang="' + escape(language) + '" href="' + escape(href) + '">') : []),
    '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll('<', '\\u003c') + '</script>'
  ].join('\n');
}
