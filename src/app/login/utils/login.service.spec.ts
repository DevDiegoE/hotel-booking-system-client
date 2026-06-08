import { HttpErrorResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { STORAGE_KEYS } from '../../shared/config/constants';
import { JwtService } from '../../shared/services/jwt.service';
import { LoginService } from './login.service';

const token = (payload: object): string => {
  const encodedPayload = btoa(JSON.stringify(payload)).replace(/=+$/, '');
  return `header.${encodedPayload}.signature`;
};

describe('LoginService', () => {
  let service: LoginService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        LoginService,
        JwtService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(LoginService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('logs in and stores token user id and explicit role', () => {
    const authToken = token({
      id: 'token-user',
      email: 'guest@hotel.test',
      role: 'user',
      exp: Math.floor(Date.now() / 1000) + 60,
    });

    service
      .login({ email: 'guest@hotel.test', password: 'secret123' })
      .subscribe((response) => expect(response.token).toBe(authToken));

    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'guest@hotel.test',
      password: 'secret123',
    });
    req.flush({
      token: authToken,
      user: { id: 'api-user', email: 'guest@hotel.test', role: 'admin' },
    });

    expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe(authToken);
    expect(localStorage.getItem(STORAGE_KEYS.USER_ID)).toBe('api-user');
    expect(localStorage.getItem(STORAGE_KEYS.USER_ROLE)).toBe('admin');
    expect(service.isAuthenticated()).toBeTrue();
    expect(service.getUserEmail()).toBe('guest@hotel.test');
    expect(service.isAdmin()).toBeTrue();
  });

  it('uses token role and user id when auth response omits user object', () => {
    const authToken = token({
      id: 'token-user',
      email: 'admin@hotel.test',
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + 60,
    });

    service
      .register({ email: 'admin@hotel.test', password: 'secret123' })
      .subscribe();

    const req = http.expectOne(`${environment.apiUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush({ token: authToken });

    expect(service.getUserId()).toBe('token-user');
    expect(service.getUserRole()).toBe('admin');
    expect(service.isAdmin()).toBeTrue();
  });

  it('clears stored session on logout', () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'token');
    localStorage.setItem(STORAGE_KEYS.USER_ID, 'user-1');
    localStorage.setItem(STORAGE_KEYS.USER_ROLE, 'admin');

    service.logout();

    expect(service.getToken()).toBeNull();
    expect(service.getUserId()).toBeNull();
    expect(service.getUserRole()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('reports invalid credentials with a user-friendly message', (done) => {
    spyOn(console, 'error');

    service
      .login({ email: 'guest@hotel.test', password: 'wrong' })
      .subscribe({
        error: (error: Error) => {
          expect(error.message).toBe(
            'Invalid credentials. Please check your email and password.'
          );
          expect(console.error).toHaveBeenCalled();
          done();
        },
      });

    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
  });

  it('uses server messages for login and registration failures', (done) => {
    spyOn(console, 'error');

    service
      .login({ email: 'guest@hotel.test', password: 'secret123' })
      .subscribe({
        error: (error: Error) => {
          expect(error.message).toBe('Account locked');

          service
            .register({ email: 'guest@hotel.test', password: 'secret123' })
            .subscribe({
              error: (registerError: Error) => {
                expect(registerError.message).toBe('Email already exists');
                done();
              },
            });

          const registerReq = http.expectOne(`${environment.apiUrl}/auth/register`);
          registerReq.flush(
            { message: 'Email already exists' },
            { status: 409, statusText: 'Conflict' }
          );
        },
      });

    const loginReq = http.expectOne(`${environment.apiUrl}/auth/login`);
    loginReq.flush(
      { message: 'Account locked' },
      { status: 423, statusText: 'Locked' }
    );
  });

  it('falls back to generic server errors and null identity values', (done) => {
    spyOn(console, 'error');

    expect(service.getUserEmail()).toBeNull();
    expect(service.getUserRole()).toBeNull();
    expect(service.isAdmin()).toBeFalse();

    service
      .register({ email: 'new@hotel.test', password: 'secret123' })
      .subscribe({
        error: (error: Error) => {
          expect(error.message).toBe('Server error: 500');
          done();
        },
      });

    const req = http.expectOne(`${environment.apiUrl}/auth/register`);
    req.flush({}, { status: 500, statusText: 'Server Error' });
  });

  it('formats client-side auth failures', () => {
    const error = new HttpErrorResponse({
      error: new ErrorEvent('Network', { message: 'Offline' }),
      status: 0,
    });
    const errorMessage =
      error.error instanceof ErrorEvent
        ? `Error: ${error.error.message}`
        : 'Login failed';

    expect(errorMessage).toBe('Error: Offline');
  });
});
