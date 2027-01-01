import { Injectable, computed, signal } from '@angular/core';
import { defaultLanguage, uiLanguages, uiText, UiLanguage } from './ui-text';
import pages from '../pages.json';

const storageKey = 'learnword-ui-language';
const publishedPages = Object.entries(pages).filter(([, page]) => page.published);

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly languages = uiLanguages;
  private preference = this.loadLanguage();
  private readonly selectedLanguage = signal<UiLanguage>(this.preference);
  readonly language = this.selectedLanguage.asReadonly();
  readonly text = computed(() => uiText[this.language()]);
  readonly page = signal<(typeof publishedPages)[number][1] | undefined>(undefined);
  readonly languageLinks = computed(() => this.languages.map(language => {
    const topic = this.page()?.topic;
    const pair = publishedPages.find(([, p]) => p.topic === topic && p.lang === language.code);
    const home = publishedPages.find(([, p]) => p.topic === 'home' && p.lang === language.code);
    return {
      ...language,
      path: topic ? (pair ?? home)?.[0] : undefined,
      label: topic && !pair ? uiText[language.code].header.home + ' · ' + language.shortLabel : language.shortLabel
    };
  }));

  constructor() {
    this.onNavigation(location.pathname);
  }

  onNavigation(path: string) {
    const page = publishedPages.find(([url]) => url === path)?.[1];
    this.page.set(page);
    const language = page?.lang ?? (path === '/register' ? history.state?.registerLanguage : undefined);
    this.apply(this.isSupportedLanguage(language) ? language : this.preference);
  }

  setLanguage(language: UiLanguage) {
    this.preference = language;
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // Keep the explicit preference in memory when storage is disabled.
    }
    if (!this.page()) {
      if (history.state?.registerLanguage) {
        history.replaceState({ ...history.state, registerLanguage: language }, '');
      }
      this.apply(language);
    }
  }

  private apply(language: UiLanguage) {
    this.selectedLanguage.set(language);
    document.documentElement.lang = language;
  }

  isSupportedLanguage(language: unknown): language is UiLanguage {
    return this.languages.some(item => item.code === language);
  }

  private loadLanguage(): UiLanguage {
    try {
      const stored = localStorage.getItem(storageKey);
      if (this.isSupportedLanguage(stored)) return stored;
    } catch {
      // Storage access can be denied even on reads.
    }
    return defaultLanguage;
  }
}
