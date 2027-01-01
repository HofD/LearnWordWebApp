import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { AnalyticsService } from '../shared/services/analytics.service';
import { EmailConfirmComponent } from './email-confirm.component';

describe('EmailConfirmComponent', () => {
  for (const [label, body, navigated, count] of [
    ['first', {firstConfirmation: true}, true, 1],
    ['repeat', {firstConfirmation: false}, true, 0],
    ['legacy', null, true, 0],
    ['cancelled redirect', {firstConfirmation: true}, false, 0],
  ] as const) {
    it('counts only first confirmation after redirect: ' + label, async () => {
      TestBed.configureTestingModule({
        imports: [EmailConfirmComponent, HttpClientTestingModule],
        providers: [provideRouter([])]
      });
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(navigated);
      const goal = spyOn(TestBed.inject(AnalyticsService), 'reachGoal');
      const fixture = TestBed.createComponent(EmailConfirmComponent);
      fixture.detectChanges();
      const http = TestBed.inject(HttpTestingController);
      http.expectOne(req => req.url.includes('/api/account/confirm?')).flush(body);
      await fixture.whenStable();
      expect(navigate.calls.mostRecent().args[0]).toEqual(['../login']);
      expect(goal.calls.count()).toBe(count);
      if (count) expect(goal).toHaveBeenCalledWith('EMAIL_CONFIRMED');
      http.verify();
    });
  }
});
