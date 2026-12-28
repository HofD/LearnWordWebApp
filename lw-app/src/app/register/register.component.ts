import { loadCaptcha } from './smart-captcha';
import { firstValueFrom, timeout } from 'rxjs';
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
  private destroyed = false;
  registerForm: FormGroup;
  submitting = false;
  submitted = false;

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
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: MustMatch('password', 'confirmPassword') });
  }

  ngOnInit() {
    this.prepareCaptcha();
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.removeWidget();
  }

  private removeWidget() {
    this.captchaToken = undefined;
    if (this.widget !== undefined) {
      window.smartCaptcha?.destroy(this.widget);
      this.widget = undefined;
    }
  }

  async prepareCaptcha() {
    this.captchaState = 'loading';
    this.removeWidget();
    try {
      const config = await firstValueFrom(this.authService.captchaConfig().pipe(timeout(10000)));
      if (this.destroyed) return;
      if (config.enabled === false) {
        this.captchaState = 'disabled';
        return;
      }
      if (config.enabled !== true || !config.siteKey?.trim()) throw new Error('Invalid captcha configuration');
      const sdk = await loadCaptcha();
      if (this.destroyed) return;
      this.captchaState = 'required';
      const id = sdk.render(this.captcha.nativeElement, {
        sitekey: config.siteKey,
        hl: this.i18n.language(),
        callback: token => this.zone.run(() => {
          if (this.widget === id) this.captchaToken = token;
        })
      });
      this.widget = id;
      sdk.subscribe(id, 'token-expired', () => this.zone.run(() => {
        if (this.widget === id) this.captchaToken = undefined;
      }));
      for (const event of ['javascript-error', 'network-error'] as const) {
        sdk.subscribe(id, event, () => this.zone.run(() => {
          if (this.widget === id) this.captchaState = 'failed';
        }));
      }
    } catch {
      this.captchaState = 'failed';
    }
  }

  get canSubmit() {
    return !this.submitting && this.registerForm.valid &&
      (this.captchaState === 'disabled' || (this.captchaState === 'required' && !!this.captchaToken));
  }

  register() {
    this.submitted = true;

    if (!this.canSubmit) return;

    this.submitting = true;

    const { email, password } = this.registerForm.value;
    this.authService.register({ email, password, captchaToken: this.captchaToken })
      .subscribe({
        next: () => {
          this.analytics.reachGoal(AnalyticsEvents.RegisterAccepted);
          this.alertService.success(this.i18n.text().register.success, { keepAfterRouteChange: true });
          this.router.navigate(['../login'], { relativeTo: this.route });
        },
        error: error => {
          this.alertService.error(error.message, { autoClose: false });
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
