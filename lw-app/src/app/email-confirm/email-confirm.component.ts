import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { AlertService } from '../shared/services/alert.service';
import { first } from 'rxjs';
import { CommonModule } from '@angular/common';
import { I18nService } from '../i18n/i18n.service';

import { AnalyticsService } from '../shared/services/analytics.service';
import { AnalyticsEvents } from '../shared/services/analytics-events';

enum EmailStatus {
  Verifying,
  Failed,
  Verified
}

@Component({
  selector: 'app-email-confirm',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './email-confirm.component.html',
  styleUrl: './email-confirm.component.css'
})
export class EmailConfirmComponent implements OnInit {
  EmailStatus = EmailStatus;
  emailStatus = EmailStatus.Verifying;

  constructor(
    private analytics: AnalyticsService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private alertService: AlertService,
    public i18n: I18nService
  ) { }

  ngOnInit(): void {
    const userId = this.route.snapshot.queryParams['userId'];
    const code = this.route.snapshot.queryParams['code'];

    this.router.navigate([], { relativeTo: this.route, replaceUrl: true });

    this.authService.confirmEmail(userId, encodeURIComponent(code))
      .pipe(first())
      .subscribe({
        next: result => {
          this.alertService.success(this.i18n.text().emailConfirm.success, { keepAfterRouteChange: true });
          this.emailStatus = EmailStatus.Verified;
          this.router.navigate(['../login'], { relativeTo: this.route }).then(navigated => {
            if (navigated && result?.firstConfirmation === true) {
              this.analytics.reachGoal(AnalyticsEvents.EmailConfirmed);
            }
          });
        },
        error: () => {
          this.emailStatus = EmailStatus.Failed;
        }
      })
  }
}
