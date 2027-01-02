import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { timeout } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DeletionPreview {
  graceDays: number;
  expiresAtUtc: string;
}

@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl + '/api/account';

  preview() {
    return this.http.get<DeletionPreview>(this.base + '/deletion').pipe(timeout(15000));
  }

  schedule(password: string) {
    return this.http.post<{ expiresAtUtc: string }>(this.base + '/deletion', { password }).pipe(timeout(30000));
  }

  requestRestore(email: string) {
    return this.http.post<void>(this.base + '/restore/request', { email }).pipe(timeout(60000));
  }

  restore(email: string, password: string, token: string) {
    return this.http.post<void>(this.base + '/restore', { email, password, token }).pipe(timeout(30000));
  }
}
