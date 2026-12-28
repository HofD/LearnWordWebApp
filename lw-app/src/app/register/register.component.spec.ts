import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AnalyticsService } from '../shared/services/analytics.service';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let http: HttpTestingController;
  let goal: jasmine.Spy;
  let solve: (token: string) => void;
  let expire: () => void;

  async function configure(body: object) {
    http.expectOne(req => req.url.endsWith('/api/account/captcha')).flush(body);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent, HttpClientTestingModule],
      providers: [provideRouter([])]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    goal = spyOn(TestBed.inject(AnalyticsService), 'reachGoal');
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    window.smartCaptcha = {
      render: (_, options) => { solve = options.callback; return 0; },
      subscribe: (_, event, callback) => { if (event === 'token-expired') expire = callback; },
      destroy: jasmine.createSpy(),
      reset: jasmine.createSpy()
    };
    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.registerForm.setValue({ email: 'test@example.org', password: 'pass1!', confirmPassword: 'pass1!' });
  });

  afterEach(() => {
    fixture.destroy();
    delete window.smartCaptcha;
    http.verify();
  });

  it('fails closed until the server explicitly disables captcha', async () => {
    component.register();
    await configure({ enabled: true, siteKey: '' });
    expect(component.canSubmit).toBeFalse();
    component.register();
    component.prepareCaptcha();
    await configure({ enabled: false });
    expect(component.canSubmit).toBeTrue();
    component.registerForm.get('password')!.setValue('different!');
    expect(component.canSubmit).toBeFalse();
  });

  it('keeps the form editable on disposable email rejection and requires another check', async () => {
    const config = { enabled: true, siteKey: 'test-key' };
    await configure(config);
    solve('first');
    component.register();
    expect(component.submitting).toBeTrue();
    http.expectOne(req => req.url.endsWith('/api/account/register')).flush({ code: 'disposable_email' }, { status: 400, statusText: 'Bad Request' });
    await configure(config);
    expect(component.submitError).toBe(component.i18n.text().register.disposable);
    expect(component.registerForm.value.email).toBe('test@example.org');
    expect(component.submitting).toBeFalse();
    expect(component.canSubmit).toBeFalse();
    expect(goal).not.toHaveBeenCalledWith('REGISTER_ACCEPTED');
  });

  it('requires a fresh token and records acceptance once per successful response', async () => {
    const config = { enabled: true, siteKey: 'test-key' };
    await configure(config);
    expect(component.canSubmit).toBeFalse();
    solve('first');
    expect(component.canSubmit).toBeTrue();
    expire();
    expect(component.captchaExpired).toBeTrue();
    expect(component.canSubmit).toBeFalse();
    solve('second');
    expect(component.captchaExpired).toBeFalse();
    component.register();
    component.register();
    const request = http.expectOne(req => req.url.endsWith('/api/account/register'));
    expect(request.request.body).toEqual({ email: 'test@example.org', password: 'pass1!', captchaToken: 'second' });
    const staleCallback = solve;
    request.flush({ code: 'captcha_invalid' }, { status: 400, statusText: 'Bad Request' });
    expect(goal).not.toHaveBeenCalledWith('REGISTER_ACCEPTED');
    await configure(config);
    staleCallback('stale');
    expect(window.smartCaptcha!.destroy).toHaveBeenCalledWith(0);
    expect(component.canSubmit).toBeFalse();
    solve('third');
    component.register();
    http.expectOne(req => req.url.endsWith('/api/account/register')).flush(null);
    expect(goal.calls.allArgs()).toEqual([['REGISTER_OPENED'], ['REGISTER_CAPTCHA_SOLVED'], ['REGISTER_ACCEPTED']]);
  });
});
