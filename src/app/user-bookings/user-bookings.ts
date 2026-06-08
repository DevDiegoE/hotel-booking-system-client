import { AsyncPipe, TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { BookingService } from '../booking/utils/booking.service';
import { UserBooking } from '../booking/utils/booking.model';
import { LoginService } from '../login/utils/login.service';
import { ROOM_TYPES } from '../shared/config/constants';
import { CurrencyFormatPipe } from '../shared/pipes/currency-format.pipe';
import { NotificationService } from '../shared/services/notification.service';

@Component({
  selector: 'app-user-bookings',
  standalone: true,
  imports: [AsyncPipe, CurrencyFormatPipe, FormsModule, RouterLink, TitleCasePipe],
  providers: [BookingService, LoginService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-bookings.html',
  styleUrl: './user-bookings.scss',
})
export class UserBookings {
  private readonly bookingService = inject(BookingService);
  private readonly loginService = inject(LoginService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly notifications = inject(NotificationService);

  readonly roomTypeNames = ROOM_TYPES;
  errorMessage = '';
  successMessage = '';
  loading = false;
  editingBookingId = '';
  editForm = {
    checkInDate: '',
    checkOutDate: '',
    guests: 1,
  };

  bookings$ = this.loadBookings();

  loadBookings() {
    const userId = this.loginService.getUserId();
    if (!userId) {
      this.errorMessage = 'Please log in to view your bookings.';
      this.notifications.error(this.errorMessage);
      return of([]);
    }

    this.loading = true;
    return this.bookingService.getUserBookingsWithDetails(userId).pipe(
      catchError((error) => {
        this.errorMessage =
          error.error?.message || 'Unable to load your bookings right now.';
        this.notifications.error(this.errorMessage);
        return of([]);
      })
    );
  }

  refresh(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.bookings$ = this.loadBookings();
    this.cdr.markForCheck();
  }

  cancelBooking(booking: UserBooking): void {
    if (!booking.canCancel || booking.status === 'cancelled') {
      return;
    }

    this.loading = true;
    this.bookingService.cancelBooking(booking.id).subscribe({
      next: (response) => {
        this.successMessage = response.message;
        this.notifications.success(response.message);
        this.loading = false;
        this.bookings$ = this.loadBookings();
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.error ||
          error.error?.message ||
          'Unable to cancel this booking.';
        this.notifications.error(this.errorMessage);
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  startEdit(booking: UserBooking): void {
    if (!this.canEditBooking(booking)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.editingBookingId = booking.id;
    this.editForm = {
      checkInDate: this.toDateInput(booking.checkInDate),
      checkOutDate: this.toDateInput(booking.checkOutDate),
      guests: booking.guests.count,
    };
    this.cdr.markForCheck();
  }

  cancelEdit(): void {
    this.editingBookingId = '';
    this.cdr.markForCheck();
  }

  saveEdit(booking: UserBooking): void {
    const guestCount = Number(this.editForm.guests);
    const checkInDate = new Date(this.editForm.checkInDate);
    const checkOutDate = new Date(this.editForm.checkOutDate);

    if (!this.editForm.checkInDate || !this.editForm.checkOutDate || checkInDate >= checkOutDate) {
      this.errorMessage = 'Choose a valid check-in and check-out date.';
      this.notifications.warning(this.errorMessage);
      return;
    }

    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 10) {
      this.errorMessage = 'Guest count must be between 1 and 10.';
      this.notifications.warning(this.errorMessage);
      return;
    }

    this.loading = true;
    this.bookingService
      .updateBooking(booking.id, {
        checkInDate,
        checkOutDate,
        guests: {
          type: booking.guests.type,
          count: guestCount,
        },
      })
      .subscribe({
        next: () => {
          this.successMessage = 'Booking updated successfully.';
          this.notifications.success(this.successMessage);
          this.errorMessage = '';
          this.loading = false;
          this.editingBookingId = '';
          this.bookings$ = this.loadBookings();
          this.cdr.markForCheck();
        },
        error: (error) => {
          this.errorMessage =
            error.error?.error ||
            error.error?.message ||
            'Unable to update this booking.';
          this.notifications.error(this.errorMessage);
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  formatDate(date: Date | string): string {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  calculateNights(checkIn: Date | string, checkOut: Date | string): number {
    const diffTime =
      new Date(checkOut).getTime() - new Date(checkIn).getTime();
    return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }

  getRoomTypeName(roomType: string): string {
    return (
      this.roomTypeNames[roomType as keyof typeof this.roomTypeNames] ||
      roomType
    );
  }

  getFormattedRoomSelections(booking: UserBooking): string {
    if (booking.roomSelections?.length) {
      return booking.roomSelections
        .map((selection) => {
          return `${selection.quantity}x ${this.getRoomTypeName(
            selection.roomType
          )}`;
        })
        .join(', ');
    }

    if (booking.roomType && booking.quantity) {
      return `${booking.quantity}x ${this.getRoomTypeName(booking.roomType)}`;
    }

    return 'Room';
  }

  canEditBooking(booking: UserBooking): boolean {
    return ['pending', 'confirmed'].includes(booking.status);
  }

  private toDateInput(date: Date | string): string {
    return new Date(date).toISOString().slice(0, 10);
  }
}
