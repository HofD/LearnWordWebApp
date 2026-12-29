import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import pages from './pages.json';
import { pageHead } from './page-head.mjs';

@Injectable({ providedIn: 'root' })
export class SeoService {
  constructor(@Inject(DOCUMENT) private document: Document) {}

  update(path: string): void {
    const head = this.document.head;
    const template = this.document.createElement('template');
    template.innerHTML = pageHead(pages, path === '/ru' ? '/ru/' : path);
    head.querySelectorAll('title,meta[name="robots"],meta[name="description"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],link[rel="alternate"],script[type="application/ld+json"]')
      .forEach(node => node.remove());
    head.append(template.content);
  }
}
