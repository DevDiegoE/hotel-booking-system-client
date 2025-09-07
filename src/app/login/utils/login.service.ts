import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError, tap } from 'rxjs';

import { LoginCredentials, AuthResponse } from './login.model';
import { JwtService } from '../../shared/services/jwt.service';
import { STORAGE_KEYS } from '../../shared/config/constants';

@Injectable()
export class LoginService {
  private baseUrl = 'http://localhost:3333/api/v1/auth';

  constructor(private http: HttpClient, private jwtService: JwtService) {}

  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, credentials)
      .pipe(
        tap((response) => {
          this.setToken(response.token);
          this.setUserIdFromToken(response.token);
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
          this.setUserIdFromToken(response.token);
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
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_ID);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  }

  private setToken(token: string): void {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  }

  private setUserIdFromToken(token: string): void {
    const userId = this.jwtService.getUserIdFromToken(token);
    if (userId) {
      localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
    }
  }

  getUserId(): string | null {
    return localStorage.getItem(STORAGE_KEYS.USER_ID);
  }

  getUserEmail(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    return this.jwtService.getEmailFromToken(token);
  }
}
