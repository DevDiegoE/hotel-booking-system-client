import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, shareReplay, switchMap } from 'rxjs';

import { BookingService } from '../booking/utils/booking.service';
import { NotificationService } from '../shared/services/notification.service';

@Component({
  selector: 'app-booking-cancellation',
  standalone: true,
  imports: [AsyncPipe, RouterLink],
  providers: [BookingService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking-cancellation.html',
  styleUrl: './booking-cancellation.scss',
})
export class BookingCancellation {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bookingService = inject(BookingService);
  private readonly notifications = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  errorMessage = '';
  successMessage = '';
  loading = false;

  bookingId$ = this.route.paramMap.pipe(
    map((params) => params.get('bookingId') || ''),
    shareReplay(1)
  );

  cancellationPolicy$ = this.bookingId$.pipe(
    switchMap((bookingId) => this.bookingService.canCancelBooking(bookingId)),
    catchError((error) => {
      this.errorMessage =
        error.error?.message || 'Unable to verify cancellation policy.';
      this.notifications.error(this.errorMessage);
      return of({ canCancel: false, reason: this.errorMessage });
    })
  );

  confirmCancellation(): void {
    this.bookingId$.subscribe((bookingId) => {
      if (!bookingId) return;

      this.loading = true;
      this.bookingService.cancelBooking(bookingId).subscribe({
        next: (response) => {
          this.successMessage = response.message;
          this.notifications.success(response.message);
          this.loading = false;
          this.cdr.markForCheck();
          setTimeout(() => this.router.navigate(['/my-bookings']), 1000);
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
    }).unsubscribe();
  }
}
