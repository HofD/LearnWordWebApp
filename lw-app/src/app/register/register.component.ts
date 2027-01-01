import { CaptchaLoadError, loadCaptcha } from './smart-captcha';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';
import { Component, ElementRef, NgZone, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, FormGroup, FormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MustMatch } from '../_helpers/must-match.validator';
import { AuthService } from '../shared/services/auth.service';
import { AlertService } from '../shared/services/alert.service';
import { NgClass, NgIf } from '@angular/common';
import { I18nService } from '../i18n/i18n.service';
import { AnalyticsService } from '../shared/services/analytics.service';
import { AnalyticsEvents } from '../shared/services/analytics-events';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, NgIf, NgClass, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent implements OnInit, OnDestroy {
  @ViewChild('captcha', { static: true }) captcha!: ElementRef<HTMLElement>;
  captchaState: 'loading' | 'failed' | 'disabled' | 'required' = 'loading';
  private captchaToken?: string;
  private widget?: number;
  private captchaAttempt = 0;
  private widgetGeneration = 0;
  private destroyed = false;
  registerForm: FormGroup;
  submitting = false;
  submitError = '';
  captchaExpired = false;
  private captchaReported = false;

  constructor(
    private zone: NgZone,
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private alertService: AlertService,
    private analytics: AnalyticsService,
    public i18n: I18nService
  ) {
    this.registerForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.pattern(/^(?=.*[0-9])(?=.*[^a-zA-Z0-9]).+$/)]],
      confirmPassword: ['', Validators.required]
    }, { validators: MustMatch('password', 'confirmPassword') });
  }

  ngOnInit() {
    this.analytics.reachGoal(AnalyticsEvents.RegisterOpened);
    this.prepareCaptcha();
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.removeWidget();
  }

  private removeWidget() {
    ++this.widgetGeneration;
    this.captchaToken = undefined;
    if (this.widget !== undefined) {
      window.smartCaptcha?.destroy(this.widget);
      this.widget = undefined;
    }
  }

  async prepareCaptcha() {
    this.captchaState = 'loading';
    this.captchaExpired = false;
    const attempt = ++this.captchaAttempt;
    const started = performance.now();
    let stage: 'config' | 'sdk' | 'render' | 'widget' = 'config';
    let stageStart = started;
    let configMs = 0;
    let sdkMs = 0;
    const enter = (next: 'sdk' | 'render' | 'widget') => {
      const now = performance.now();
      if (stage === 'config') configMs = Math.round(now - stageStart);
      if (stage === 'sdk') sdkMs = Math.round(now - stageStart);
      stage = next;
      stageStart = now;
    };
    const record = (reason: string) => {
      const now = performance.now();
      const stageMs = Math.round(now - stageStart);
      const diagnostic = {
        stage, reason, attempt, elapsedMs: Math.round(now - started), stageMs,
        configMs: stage === 'config' ? stageMs : configMs,
        sdkMs: stage === 'sdk' ? stageMs : sdkMs
      };
      if (reason !== 'rendered') console.warn('CAPTCHA', diagnostic);
      try {
        this.analytics.reachGoal(AnalyticsEvents.RegisterCaptchaLoad, diagnostic);
      } catch {
        // A blocked analytics SDK must not block registration.
      }
    };
    this.removeWidget();
    const generation = this.widgetGeneration;
    const fail = (reason: string) => {
      if (generation !== this.widgetGeneration || this.destroyed || this.captchaState === 'failed') return;
      this.captchaState = 'failed';
      this.captchaToken = undefined;
      record(reason);
    };
    try {
      const config = await firstValueFrom(this.authService.captchaConfig().pipe(timeout(10000)));
      if (this.destroyed || generation !== this.widgetGeneration) return;
      if (config?.enabled === false) {
        this.captchaState = 'disabled';
        return;
      }
      if (config?.enabled !== true || typeof config.siteKey !== 'string' || !config.siteKey.trim()) {
        return fail('invalid_config');
      }
      enter('sdk');
      const sdk = await loadCaptcha();
      if (this.destroyed || generation !== this.widgetGeneration) return;
      enter('render');
      this.captchaState = 'required';
      const id = sdk.render(this.captcha.nativeElement, {
        sitekey: config.siteKey,
        hl: this.i18n.language(),
        callback: token => this.zone.run(() => {
          if (generation !== this.widgetGeneration || this.captchaState !== 'required' || !token) return;
          this.captchaToken = token;
          this.captchaExpired = false;
          if (!this.captchaReported) {
            this.captchaReported = true;
            this.analytics.reachGoal(AnalyticsEvents.RegisterCaptchaSolved);
          }
        })
      });
      this.widget = id;
      sdk.subscribe(id, 'token-expired', () => this.zone.run(() => {
        if (generation !== this.widgetGeneration) return;
        this.captchaToken = undefined;
        this.captchaExpired = !this.submitting;
      }));
      for (const event of ['javascript-error', 'network-error'] as const) {
        sdk.subscribe(id, event, () => this.zone.run(() => {
          fail(event);
        }));
      }
      if (generation === this.widgetGeneration && this.captchaState === 'required') {
        record('rendered');
        enter('widget');
      }
    } catch (error) {
      if (error instanceof CaptchaLoadError) return fail(error.reason);
      if (error instanceof TimeoutError) return fail('config_timeout');
      fail(stage === 'config' ? 'config_request' : 'exception');
    }
  }

  get canSubmit() {
    return !this.submitting && this.registerForm.valid &&
      (this.captchaState === 'disabled' || (this.captchaState === 'required' && !!this.captchaToken));
  }

  register() {
    if (!this.canSubmit) return;

    this.submitError = '';
    this.submitting = true;

    const { email, password } = this.registerForm.value;
    this.authService.register({ email, password, captchaToken: this.captchaToken })
      .subscribe({
        next: () => {
          this.analytics.reachGoal(AnalyticsEvents.RegisterAccepted);
          if (this.destroyed) return;
          this.alertService.success(this.i18n.text().register.success, { keepAfterRouteChange: true, autoClose: false });
          this.router.navigate(['../login'], { relativeTo: this.route });
        },
        error: error => {
          this.submitError = error.message;
          this.submitting = false;
          if (!this.destroyed) this.prepareCaptcha();
        }
      });
  }

  validateControl = (controlName: string) => {
    return this.registerForm.get(controlName)!.invalid && this.registerForm.get(controlName)!.touched
  }

  hasError = (controlName: string, errorName: string) => {
    return this.registerForm.get(controlName)!.hasError(errorName)
  }
}
