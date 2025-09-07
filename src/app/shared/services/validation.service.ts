import { Injectable } from '@angular/core';

@Injectable()
export class ValidationService {
  validateDateRange(arrival: Date, departure: Date): string | null {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (arrival < today) {
      return 'Arrival date cannot be in the past';
    }

    if (departure <= arrival) {
      return 'Departure date must be after arrival date';
    }

    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 1);

    if (arrival > maxDate) {
      return 'Arrival date cannot be more than 1 year in advance';
    }

    return null;
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  validatePassword(password: string): string | null {
    if (password.length < 6) {
      return 'Password must be at least 6 characters long';
    }

    if (!/[A-Z]/.test(password)) {
      return 'Password must contain at least one uppercase letter';
    }

    if (!/[a-z]/.test(password)) {
      return 'Password must contain at least one lowercase letter';
    }

    if (!/\d/.test(password)) {
      return 'Password must contain at least one number';
    }

    return null;
  }

  validateRoomQuantity(quantity: number): string | null {
    if (quantity < 0) {
      return 'Room quantity cannot be negative';
    }

    if (quantity > 10) {
      return 'Cannot book more than 10 rooms at once';
    }

    return null;
  }
}
