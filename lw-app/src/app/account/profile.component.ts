import { Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../shared/services/auth.service';
import { I18nService } from '../i18n/i18n.service';
import { AccountApi, DeletionPreview } from './account-api.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './account.css'
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(AccountApi);
  private readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  @ViewChild('dialog', { static: true }) dialog!: ElementRef<HTMLDialogElement>;
  readonly password = new FormControl('', { nonNullable: true, validators: Validators.required });
  preview?: DeletionPreview;
  scheduled = '';
  loading = false;
  busy = false;
  error: 'reauth' | 'limited' | 'conflict' | 'uncertain' | null = null;

  ngOnInit() {
    this.loading = true;
    this.api.preview().pipe(finalize(() => this.loading = false)).subscribe({
      next: value => this.preview = value,
      error: () => this.preview = undefined
    });
  }

  deadline(utc: string): string {
    return new Intl.DateTimeFormat(this.i18n.language(), {
      dateStyle: 'long', timeStyle: 'medium', timeZone: 'UTC'
    }).format(new Date(utc)) + ' UTC';
  }

  open() {
    this.password.reset();
    this.error = null;
    this.dialog.nativeElement.showModal();
  }

  cancel() {
    if (this.busy) return;
    this.password.reset();
    this.dialog.nativeElement.close();
  }

  confirm() {
    if (!this.preview || !this.dialog.nativeElement.open || this.busy || !this.password.valid) return;
    this.error = null;
    this.busy = true;
    this.api.schedule(this.password.value).pipe(finalize(() => {
      this.busy = false;
      this.password.reset();
    })).subscribe({
      next: response => {
        this.auth.clearSession();
        this.scheduled = response.expiresAtUtc;
        this.dialog.nativeElement.close();
      },
      error: e => {
        this.error = e.status === 429 ? 'limited' : e.status === 409 ? 'conflict' :
          e.status === 400 ? 'reauth' : 'uncertain';
      }
    });
  }
}
