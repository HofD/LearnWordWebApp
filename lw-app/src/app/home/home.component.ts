import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { I18nService } from '../i18n/i18n.service';
import { renderPublic } from '../public-content.mjs';

@Component({
  selector: 'app-home',
  standalone: true,
  template: '<div [innerHTML]="content()" (click)="followLink($event)"></div>'
})
export class HomeComponent {
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  readonly content = computed(() => {
    const page = this.i18n.page();
    return page ? renderPublic(page.contentKey) : '';
  });

  // Keep native links for keyboard, modified clicks and the no-JS version.
  followLink(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest('a');
    if (!link || link.origin !== location.origin || link.target || link.hasAttribute('download')) return;
    event.preventDefault();
    const state = link.pathname === '/register' ? { registerLanguage: this.i18n.language() } : undefined;
    void this.router.navigateByUrl(link.pathname + link.search + link.hash, { state });
  }
}
