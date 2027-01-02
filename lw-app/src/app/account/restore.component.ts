import { Component, HostListener, OnDestroy, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { I18nService } from '../i18n/i18n.service';
import { AccountApi } from './account-api.service';
import { takeRestoreToken } from './restore-link';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './restore.component.html',
  styleUrl: './account.css'
})
export class RestoreComponent implements OnDestroy {
  private readonly api = inject(AccountApi);
  private token = takeRestoreToken();
  readonly i18n = inject(I18nService);
  readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
  readonly password = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly confirming = !!this.token;
  busy = false;
  complete = false;
  error: 'limited' | 'restoreError' | 'requestError' | null = null;

  // Following the email link from /restore in the same tab can change
  // only the fragment. Angular then reuses this component.
  @HostListener('window:hashchange')
  onRestoreLink() {
    if (location.hash.startsWith('#token=')) location.reload();
  }

  submit() {
    if (this.busy || this.complete || this.email.invalid || (this.confirming && this.password.invalid)) return;
    this.error = null;
    this.busy = true;
    const request = this.confirming
      ? this.api.restore(this.email.value, this.password.value, this.token)
      : this.api.requestRestore(this.email.value);
    request.pipe(finalize(() => {
      this.busy = false;
      this.password.reset();
    })).subscribe({
      next: () => {
        this.complete = true;
        this.token = '';
        this.email.reset();
      },
      error: e => {
        this.error = e.status === 429 ? 'limited' : this.confirming ? 'restoreError' : 'requestError';
      }
    });
  }

  ngOnDestroy() {
    this.token = '';
    this.password.reset();
  }
}
