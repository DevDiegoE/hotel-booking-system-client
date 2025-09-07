import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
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

import { ValidationService } from '../shared/services/validation.service';
import { UtilityService } from '../shared/services/utility.service';
import { ErrorHandlerService } from '../shared/services/error-handler.service';
import {
  ROOM_TYPES,
  ROOM_CAPACITY,
  STORAGE_KEYS,
} from '../shared/config/constants';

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
  providers: [BookingService, ErrorHandlerService, ValidationService, UtilityService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class Booking implements CanDeactivateComponent {
  private readonly bookingService = inject(BookingService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly validationService = inject(ValidationService);
  private readonly utilityService = inject(UtilityService);
  private readonly errorHandler = inject(ErrorHandlerService);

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

  readonly roomTypeNames = ROOM_TYPES;
  readonly roomCapacity = ROOM_CAPACITY;

  incrementQuantity(room: Room & { quantity: number }): void {
    const validation = this.validationService.validateRoomQuantity(
      room.quantity + 1
    );
    if (!validation) {
      room.quantity++;
    } else {
      this.errorHandler.addError(validation, 'warning');
    }
  }

  decrementQuantity(room: Room & { quantity: number }): void {
    if (room.quantity > 0) {
      room.quantity--;
    }
  }

  onBook(rooms: (Room & { quantity: number })[]): void {
    const selectedRoom = rooms.find((r) => r.quantity > 0);
    if (!selectedRoom?._id) {
      this.errorHandler.setError('Invalid room selection');
      return;
    }

    const validationError = this.validationService.validateDateRange(
      this.arrivalDate,
      this.departureDate
    );
    if (validationError) {
      this.errorHandler.setError(validationError);
      return;
    }

    const days = this.utilityService.calculateDays(
      this.arrivalDate,
      this.departureDate
    );
    const guestsCount =
      (selectedRoom.capacity || this.roomCapacity[selectedRoom.type]) *
      selectedRoom.quantity;

    const bookingRequest: CreateBookingRequest = {
      userId: this.getCurrentUserId(),
      hotelId: selectedRoom.hotelId,
      roomId: selectedRoom._id,
      checkInDate: this.arrivalDate,
      checkOutDate: this.departureDate,
      totalPrice: this.utilityService.calculateTotalPrice(selectedRoom, days),
      guests: { type: 'adult', count: guestsCount },
    };

    this.loading = true;
    this.bookingService.createBooking(bookingRequest).subscribe({
      next: (res: CreateBookingResponse) => {
        this.loading = false;
        this.successMessage = `Booking successful! ID: ${res._id}`;
        this.errorHandler.clearError();
      },
      error: (error) => {
        this.loading = false;
        const errorMessage = this.errorHandler.handleApiError(error);
        this.errorHandler.setError(errorMessage);
      },
    });
  }

  private getCurrentUserId(): string {
    return localStorage.getItem(STORAGE_KEYS.USER_ID) || 'user123';
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorHandler.clearError();
  }

  canDeactivate(): boolean {
    return (
      this.successMessage === '' ||
      confirm('You have unsaved changes. Leave anyway?')
    );
  }
}
