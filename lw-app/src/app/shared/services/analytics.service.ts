import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AnalyticsEventName, AnalyticsEvents } from './analytics-events';

type MetricaWindow = Window & {
    ym?: {
        (...args: unknown[]): void;
        a?: unknown[];
        l?: number;
    };
};

type AnalyticsParams = Record<string, string | number | boolean | null | undefined>;

@Injectable({
    providedIn: 'root'
})
export class AnalyticsService {
    constructor(
        @Inject(PLATFORM_ID) private platformId: object
    ) { }

    private previousUrl = '';

    private start(): void {
        if (!this.canTrack()) return;
        const browser = window as MetricaWindow;
        if (browser.ym) return;
        const queue: unknown[] = [];
        browser.ym = Object.assign((...args: unknown[]) => { queue.push(args); }, { a: queue, l: Date.now() });
        const id = environment.yandexMetricaCounterId;
        browser.ym(id, 'init', {
            defer: true,
            webvisor: true,
            clickmap: true,
            ecommerce: "dataLayer",
            trackLinks: true,
            accurateTrackBounce: true,
            url: this.pageUrl(location.href),
            referrer: this.referrer()
        });
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + id;
        document.head.append(script);
    }

    private referrer(): string {
        if (!document.referrer) return '';
        const source = new URL(document.referrer);
        return source.origin === location.origin ? source.origin + source.pathname : source.origin + '/';
    }

    private pageUrl(url: string): string {
        const source = new URL(url, location.origin);
        const result = new URL(location.origin);
        result.pathname = source.pathname;
        for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid', 'gclid']) {
            const value = source.searchParams.get(key);
            if (value) result.searchParams.set(key, value);
        }
        return result.href;
    }

    hit(url: string): void {
        if (!this.canTrack()) {
            return;
        }

        this.start();
        const page = this.pageUrl(url);
        (window as MetricaWindow).ym?.(environment.yandexMetricaCounterId, 'hit', page, {
            title: document.title,
            referer: this.previousUrl || this.referrer()
        });
        this.previousUrl = page;
    }

    reachGoal(eventName: AnalyticsEventName, params: AnalyticsParams = {}): void {
        if (!this.canTrack()) {
            return;
        }

        this.start();
        (window as MetricaWindow).ym?.(environment.yandexMetricaCounterId, 'reachGoal', eventName, this.cleanParams(params));
    }

    // Only a browser-level signal. Never persist an account identifier.
    firstInBrowser(event: typeof AnalyticsEvents.FirstLoginBrowser | typeof AnalyticsEvents.FirstReviewBrowser): void {
        if (!this.canTrack()) return;
        const key = 'lw.goal.' + event;
        try {
            if (window.localStorage.getItem(key)) return;
            window.localStorage.setItem(key, '1');
        } catch {
            return;
        }
        this.reachGoal(event);
    }

    private canTrack(): boolean {
        return isPlatformBrowser(this.platformId)
            && environment.production
            && window.location.hostname === 'learnword.online'
            && !/^\/(confirm|reset-password|profile|restore)([\/;]|$)/.test(location.pathname)
            && Number.isFinite(environment.yandexMetricaCounterId)
            && environment.yandexMetricaCounterId > 0;
    }

    private cleanParams(params: AnalyticsParams): AnalyticsParams {
        return Object.fromEntries(
            Object.entries(params).filter(([, value]) => value !== null && value !== undefined)
        );
    }
}
