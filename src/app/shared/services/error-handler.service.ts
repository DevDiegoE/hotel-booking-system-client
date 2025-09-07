import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ErrorInfo {
  message: string;
  type: 'error' | 'warning' | 'info';
  timestamp: Date;
  id: string;
}

@Injectable()
export class ErrorHandlerService {
  private errors$ = new BehaviorSubject<ErrorInfo[]>([]);
  private currentError$ = new BehaviorSubject<string>('');

  getErrors(): Observable<ErrorInfo[]> {
    return this.errors$.asObservable();
  }

  getCurrentError(): Observable<string> {
    return this.currentError$.asObservable();
  }

  addError(
    message: string,
    type: 'error' | 'warning' | 'info' = 'error'
  ): void {
    const error: ErrorInfo = {
      message,
      type,
      timestamp: new Date(),
      id: this.generateErrorId(),
    };

    const currentErrors = this.errors$.value;
    this.errors$.next([...currentErrors, error]);

    if (type === 'error') {
      this.currentError$.next(message);
    }
  }

  setError(message: string): void {
    this.currentError$.next(message);
  }

  clearError(): void {
    this.currentError$.next('');
  }

  clearAllErrors(): void {
    this.errors$.next([]);
    this.currentError$.next('');
  }

  removeError(errorId: string): void {
    const currentErrors = this.errors$.value;
    const filteredErrors = currentErrors.filter(
      (error) => error.id !== errorId
    );
    this.errors$.next(filteredErrors);
  }

  handleApiError(error: any): string {
    if (error.status === 0) {
      return 'Network error. Please check your connection.';
    }

    if (error.status === 401) {
      return 'Unauthorized. Please log in again.';
    }

    if (error.status === 403) {
      return "Access denied. You don't have permission for this action.";
    }

    if (error.status === 404) {
      return 'Resource not found.';
    }

    if (error.status === 422) {
      return (
        error.error?.message || 'Validation error. Please check your input.'
      );
    }

    if (error.status >= 500) {
      return 'Server error. Please try again later.';
    }

    if (error.error?.error && error.error?.message) {
      return error.error.error;
    }

    return (
      error.error?.message || error.message || 'An unexpected error occurred.'
    );
  }
  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
