import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import pages from './pages.json';

@Injectable({ providedIn: 'root' })
export class SeoService {
  constructor(@Inject(DOCUMENT) private document: Document, private meta: Meta, private title: Title) {}

  update(path: string): void {
    const page = path === '/' || path === '/about' ? pages[path] : undefined;
    this.title.setTitle(page?.title ?? 'Learn Word');
    this.meta.updateTag({ name: 'robots', content: page ? 'index, follow' : 'noindex, nofollow' });
    const url = 'https://learnword.online' + path;
    const tags = {
      'description': page?.description,
      'twitter:title': page?.title,
      'twitter:description': page?.description,
      'og:title': page?.title,
      'og:description': page?.description,
      'og:url': page && url
    };
    for (const [key, content] of Object.entries(tags)) {
      const attribute = key.startsWith('og:') ? 'property' : 'name';
      const selector = attribute + '="' + key + '"';
      if (content) this.meta.updateTag({ [attribute]: key, content }, selector);
      else this.meta.removeTag(selector);
    }
    const canonical = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!page) {
      canonical?.remove();
      return;
    }
    const link = canonical ?? this.document.createElement('link');
    link.rel = 'canonical';
    link.href = url;
    if (!canonical) this.document.head.append(link);
  }
}
