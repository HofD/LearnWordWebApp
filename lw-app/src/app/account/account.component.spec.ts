import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { httpInterceptorProviders } from '../http-interceptors';
import { TokenStorageService } from '../shared/services/token-storage.service';
import { ProfileComponent } from './profile.component';
import { RestoreComponent } from './restore.component';
import { captureRestoreLink, takeRestoreToken } from './restore-link';

describe('Account lifecycle', () => {
  let http: HttpTestingController;
  let storage: jasmine.SpyObj<TokenStorageService>;
  const base = environment.apiUrl + '/api/account';
  const originalUrl = location.href;
  const originalState = history.state;
  const expiresAtUtc = '2031-03-16T13:10:00Z';

  beforeEach(() => {
    storage = jasmine.createSpyObj<TokenStorageService>('TokenStorageService', ['getToken', 'deleteToken']);
    storage.getToken.and.returnValue('fixture');
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, ProfileComponent, RestoreComponent],
      providers: [provideRouter([]), httpInterceptorProviders, { provide: TokenStorageService, useValue: storage }]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    history.replaceState(originalState, '', originalUrl);
    http.verify();
  });

  function profile() {
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
    const request = http.expectOne({ method: 'GET', url: base + '/deletion' });
    expect(request.request.headers.get('Authorization')).toBe('Bearer fixture');
    request.flush({ graceDays: 30, expiresAtUtc });
    fixture.detectChanges();
    return fixture;
  }

  it('requires an open dialog and a password, and cancels without a request', () => {
    const page = profile().componentInstance;
    page.open();
    page.confirm();
    page.password.setValue('fixture');
    page.cancel();
    expect(page.password.value).toBe('');
    page.confirm();
    expect(storage.deleteToken).not.toHaveBeenCalled();
  });

  it('keeps the session after rejected reauthentication and suppresses concurrent submits', () => {
    const fixture = profile();
    const page = fixture.componentInstance;
    page.open();
    for (const status of [400, 409, 429]) {
      page.password.setValue('fixture');
      page.confirm();
      page.confirm();
      const request = http.expectOne({ method: 'POST', url: base + '/deletion' });
      expect(request.request.body).toEqual({ password: 'fixture' });
      request.flush({ detail: 'private-fixture' }, { status, statusText: 'Rejected' });
      fixture.detectChanges();
      expect(page.password.value).toBe('');
      expect(fixture.nativeElement.querySelector('[role=alert]').textContent).not.toContain('private-fixture');
      expect(storage.deleteToken).not.toHaveBeenCalled();
    }
    page.password.setValue('fixture');
    page.confirm();
    const deadline = '2031-03-16T13:15:00Z';
    http.expectOne(base + '/deletion').flush({ expiresAtUtc: deadline });
    fixture.detectChanges();
    expect(storage.deleteToken).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.querySelector('#deletionScheduled time').dateTime).toBe(deadline);
    expect(page.dialog.nativeElement.open).toBeFalse();
  });

  it('uses the same neutral message without echoing a supplied email', () => {
    const fixture = TestBed.createComponent(RestoreComponent);
    const page = fixture.componentInstance;
    page.email.setValue('fixture@example.invalid');
    page.submit();
    page.submit();
    const request = http.expectOne({ method: 'POST', url: base + '/restore/request' });
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#restoreSent').textContent).not.toContain('fixture@example.invalid');
    expect(storage.deleteToken).not.toHaveBeenCalled();
  });

  it('removes the fragment, requires credentials and keeps an unrelated session untouched', () => {
    history.replaceState(null, '', '/restore#token=private-fixture');
    captureRestoreLink();
    expect(location.hash).toBe('');
    const fixture = TestBed.createComponent(RestoreComponent);
    const page = fixture.componentInstance;
    expect(takeRestoreToken()).toBe('');
    page.email.setValue('fixture@example.invalid');
    page.submit();
    page.password.setValue('fixture');
    page.submit();
    const request = http.expectOne({ method: 'POST', url: base + '/restore' });
    expect(request.request.headers.has('Authorization')).toBeFalse();
    expect(request.request.body).toEqual({ email: page.email.value, password: 'fixture', token: 'private-fixture' });
    request.flush(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#restored')).toBeTruthy();
    expect(fixture.nativeElement.innerHTML).not.toContain('private-fixture');
    expect(storage.deleteToken).not.toHaveBeenCalled();
    expect(page.password.value).toBe('');
  });
});
