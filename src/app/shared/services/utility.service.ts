import { Injectable } from '@angular/core';
import { Room } from '../models/room.model';

@Injectable()
export class UtilityService {
  calculateTotalPrice(room: Room & { quantity: number }, days: number): number {
    if (days <= 0 || room.quantity <= 0) {
      return 0;
    }

    const basePrice = room.basePrice * room.quantity;
    const totalPrice = basePrice * days;

    if (room.quantity >= 3) {
      return totalPrice * 0.9;
    }

    return totalPrice;
  }

  calculateDays(arrival: Date, departure: Date): number {
    const timeDiff = departure.getTime() - arrival.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24));
  }

  formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  }

  generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: number;

    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }
}
