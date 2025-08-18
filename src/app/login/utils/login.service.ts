import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError, tap } from 'rxjs';

import { LoginCredentials, AuthResponse, AuthError } from './login.model';

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private baseUrl = 'http://localhost:3333/api/v1/auth';
  private readonly TOKEN_KEY = 'auth_token';

  constructor(private http: HttpClient) {}

  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, credentials)
      .pipe(
        tap((response) => {
          this.setToken(response.token);
        }),
        catchError((error: HttpErrorResponse) => {
          let errorMessage = 'Login failed';

          if (error.error instanceof ErrorEvent) {
            errorMessage = `Error: ${error.error.message}`;
          } else {
            if (error.status === 401) {
              errorMessage =
                'Invalid credentials. Please check your email and password.';
            } else {
              errorMessage =
                error.error?.message || `Server error: ${error.status}`;
            }
          }

          console.error('Login error:', errorMessage);
          return throwError(() => new Error(errorMessage));
        })
      );
  }

  register(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/register`, credentials)
      .pipe(
        tap((response) => {
          this.setToken(response.token);
        }),
        catchError((error: HttpErrorResponse) => {
          let errorMessage = 'Registration failed';

          if (error.error instanceof ErrorEvent) {
            errorMessage = `Error: ${error.error.message}`;
          } else {
            errorMessage =
              error.error?.message || `Server error: ${error.status}`;
          }

          console.error('Registration error:', errorMessage);
          return throwError(() => new Error(errorMessage));
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }
}
