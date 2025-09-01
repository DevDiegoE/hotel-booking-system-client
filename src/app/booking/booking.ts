// file: booking.ts
import {
  Component,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { map, shareReplay, switchMap } from 'rxjs';

import { BookingService } from './utils/booking.service';
import {
  CreateBookingRequest,
  CreateBookingResponse,
} from './utils/booking.model';
import { Room } from '../shared/models/room.model';
import { Promotion } from '../shared/models/promotion.model';
import { CanDeactivateComponent } from '../shared/guards/form.guard';

import { DateFormatPipe } from '../shared/pipes/date-format.pipe';
import { CurrencyFormatPipe } from '../shared/pipes/currency-format.pipe';
import { RatingStarsPipe } from '../shared/pipes/rating-stars.pipe';
import { TextTruncatePipe } from '../shared/pipes/text-truncate.pipe';

import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { FormsModule } from '@angular/forms';
import { AsyncPipe } from '@angular/common';
import { A } from '@angular/cdk/keycodes';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [
    AsyncPipe,
    CurrencyFormatPipe,
    RatingStarsPipe,
    TextTruncatePipe,
    FormsModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatNativeDateModule,
  ],
  providers: [BookingService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class Booking implements CanDeactivateComponent {
  private readonly bookingService = inject(BookingService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  hotelId$ = this.route.paramMap.pipe(
    map((params) => params.get('hotelId') || ''),
    shareReplay(1)
  );

  hotel$ = this.hotelId$.pipe(
    switchMap((id) => this.bookingService.getHotelById(id)),
    shareReplay(1)
  );

  rooms$ = this.hotelId$.pipe(
    switchMap((id) => this.bookingService.getRoomsByHotelId(id)),
    map((rooms) => rooms.map((room) => ({ ...room, quantity: 0 }))),
    shareReplay(1)
  );

  promotions$ = this.bookingService.getAllPromotions().pipe(shareReplay(1));

  today: Date = new Date();
  arrivalDate: Date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  departureDate: Date = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

  loading = false;
  errorMessage = '';
  successMessage = '';

  readonly roomTypeNames: Record<Room['type'], string> = {
    'single-1': 'Single Room (1 bed)',
    'single-2': 'Single room for two persons (2 bed)',
    'single-3': 'Single room for three persons (3 bed)',
    'suite-2': 'Suite room for two persons only (1 wide bed)',
    'suite-family':
      'Suite room with an additional bed for a kid (1 wide bed and a small bed)',
  };

  readonly promotionTypeNames: Record<Promotion['type'], string> = {
    'age-discount': 'Minimum age',
    'family-discount': 'Large families',
  };

  incrementQuantity(room: Room & { quantity: number }): void {
    room.quantity++;
  }

  decrementQuantity(room: Room & { quantity: number }): void {
    if (room.quantity > 0) room.quantity--;
  }

  private calculateDays(): number {
    const timeDiff = this.departureDate.getTime() - this.arrivalDate.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24));
  }

  onBook(rooms: (Room & { quantity: number })[]): void {
    const selectedRoom = rooms.find((r) => r.quantity > 0);
    if (!selectedRoom?._id) {
      this.errorMessage = 'Invalid room selection';
      return;
    }

    const validationError = this.bookingService.validateDateRange(
      this.arrivalDate,
      this.departureDate
    );
    if (validationError) {
      this.errorMessage = validationError;
      return;
    }

    const guestsCount =
      (selectedRoom.capacity ||
        this.bookingService.getRoomCapacity(selectedRoom.type)) *
      selectedRoom.quantity;

    const bookingRequest: CreateBookingRequest = {
      userId: this.getCurrentUserId(),
      hotelId: selectedRoom.hotelId,
      roomId: selectedRoom._id,
      checkInDate: this.arrivalDate,
      checkOutDate: this.departureDate,
      totalPrice: this.bookingService.calculateTotalPrice(
        selectedRoom,
        this.calculateDays()
      ),
      guests: { type: 'adult', count: guestsCount },
    };

    this.loading = true;
    this.bookingService.createBooking(bookingRequest).subscribe({
      next: (res: CreateBookingResponse) => {
        this.loading = false;
        this.successMessage = `Booking successful! ID: ${res._id}`;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Error creating booking';
      },
    });
  }

  private getCurrentUserId(): string {
    return localStorage.getItem('user_id') || 'user123';
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }

  canDeactivate(): boolean {
    return this.successMessage === '' || confirm('You have unsaved changes. Leave anyway?');
  }
}
