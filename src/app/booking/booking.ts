import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
  OnInit,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { map, shareReplay, switchMap } from 'rxjs';

import { BookingService } from './utils/booking.service';
import {
  CreateBookingRequest,
  CreateBookingResponse,
  BookingConfirmationData,
} from './utils/booking.model';
import { Room } from '../shared/models/room.model';
import { CanDeactivateComponent } from '../shared/guards/form.guard';
import { LoginService } from '../login/utils/login.service';

import { CurrencyFormatPipe } from '../shared/pipes/currency-format.pipe';
import { RatingStarsPipe } from '../shared/pipes/rating-stars.pipe';
import { TextTruncatePipe } from '../shared/pipes/text-truncate.pipe';

import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { FormsModule } from '@angular/forms';
import { AsyncPipe } from '@angular/common';
import { BookingConfirmationModal } from '../booking-confirmation-modal/booking-confirmation-modal';

import { ValidationService } from '../shared/services/validation.service';
import { UtilityService } from '../shared/services/utility.service';
import { ErrorHandlerService } from '../shared/services/error-handler.service';
import { ROOM_TYPES, ROOM_CAPACITY } from '../shared/config/constants';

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
    BookingConfirmationModal,
  ],
  providers: [
    BookingService,
    ErrorHandlerService,
    ValidationService,
    UtilityService,
    LoginService,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class Booking implements CanDeactivateComponent, OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly validationService = inject(ValidationService);
  private readonly utilityService = inject(UtilityService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly loginService = inject(LoginService);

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
    map((rooms) => this.groupRoomsByType(rooms)),
    shareReplay(1)
  );

  promotions$ = this.bookingService.getAllPromotions().pipe(shareReplay(1));

  today: Date = new Date();
  arrivalDate: Date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  departureDate: Date = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

  loading = false;
  errorMessage = '';
  successMessage = '';
  roomAvailability: { [roomType: string]: number } = {};
  appliedPromotions: string[] = [];
  originalTotalPrice: number = 0;
  guests = { type: 'adult' as const, count: 2 };

  readonly roomTypeNames = ROOM_TYPES;
  readonly roomCapacity = ROOM_CAPACITY;

  showConfirmationModal = false;
  confirmationData: BookingConfirmationData | null = null;

  constructor() {
    this.errorHandler.getCurrentError().subscribe((error) => {
      this.errorMessage = error;
      this.cdr.markForCheck();
    });
  }

  ngOnInit(): void {
    this.checkAvailability();

    setTimeout(() => {
      this.evaluatePromotions();
    }, 500);
  }

  checkAvailability(): void {
    this.hotelId$.subscribe((hotelId) => {
      if (hotelId && this.arrivalDate && this.departureDate) {
        this.bookingService
          .checkRoomAvailability(hotelId, this.arrivalDate, this.departureDate)
          .subscribe({
            next: (availability) => {
              this.roomAvailability = availability;
              this.cdr.markForCheck();
            },
            error: (error) => {
              console.error('Error checking availability:', error);
            },
          });
      }
    });
  }

  onDateChange(): void {
    this.checkAvailability();
  }

  isRoomAvailable(roomType: string): boolean {
    return (this.roomAvailability[roomType] || 0) > 0;
  }

  getAvailableCount(roomType: string): number {
    return this.roomAvailability[roomType] || 0;
  }

  canIncrement(room: Room & { quantity: number }): boolean {
    const availableCount = this.roomAvailability[room.type] || 0;
    return room.quantity < availableCount;
  }

  groupRoomsByType(rooms: Room[]): (Room & { quantity: number })[] {
    const grouped: { [type: string]: Room & { quantity: number } } = {};

    rooms.forEach((room) => {
      if (!grouped[room.type]) {
        grouped[room.type] = {
          ...room,
          quantity: 0,
          _id: room._id,
        };
      }
    });

    return Object.values(grouped);
  }

  resetRoomQuantities(): void {
    this.rooms$.subscribe((rooms) => {
      rooms.forEach((room) => {
        room.quantity = 0;
      });
      this.cdr.markForCheck();
    });
  }

  incrementQuantity(room: Room & { quantity: number }): void {
    const availableCount = this.roomAvailability[room.type] || 0;

    if (room.quantity >= availableCount) {
      this.errorHandler.addError(
        `Only ${availableCount} rooms of type ${room.type} available`,
        'warning'
      );
      this.cdr.markForCheck();
      return;
    }

    const validation = this.validationService.validateRoomQuantity(
      room.quantity + 1
    );
    if (!validation) {
      room.quantity++;
      this.evaluatePromotions();
      this.cdr.markForCheck();
      this.evaluatePromotions();
      this.cdr.markForCheck();
    } else {
      this.errorHandler.addError(validation, 'warning');
      this.cdr.markForCheck();
      this.cdr.markForCheck();
    }
  }

  decrementQuantity(room: Room & { quantity: number }): void {
    if (room.quantity > 0) {
      room.quantity--;
      this.evaluatePromotions();
      this.cdr.markForCheck();
    }
  }

  onBook(rooms: (Room & { quantity: number })[]): void {
    const selectedRooms = rooms.filter((r) => r.quantity > 0);
    if (selectedRooms.length === 0) {
      this.errorHandler.setError('Please select at least one room');
      this.cdr.markForCheck();
      return;
    }

    const validationError = this.validationService.validateDateRange(
      this.arrivalDate,
      this.departureDate
    );
    if (validationError) {
      this.errorHandler.setError(validationError);
      this.cdr.markForCheck();
      return;
    }

    const days = this.utilityService.calculateDays(
      this.arrivalDate,
      this.departureDate
    );

    const roomSelections = selectedRooms.map((room) => ({
      roomType: room.type,
      quantity: room.quantity,
    }));

    let basePrice = 0;
    let totalGuests = 0;
    selectedRooms.forEach((room) => {
      const roomPrice = this.utilityService.calculateTotalPrice(room, days);
      basePrice += roomPrice;
      const roomCapacity = room.capacity || this.roomCapacity[room.type];
      totalGuests += roomCapacity * room.quantity;
    });

    this.appliedPromotions = [];
    this.promotions$
      .subscribe((promotions) => {
        if (promotions) {
          promotions.forEach((promotion: any) => {
            if (
              this.shouldApplyPromotion(
                promotion,
                this.guests.count,
                this.getTotalRoomsSelected()
              )
            ) {
              this.appliedPromotions.push(promotion._id || '');
            }
          });
        }
      })
      .unsubscribe();

    let finalPrice = this.calculateFinalPriceWithPromotions(basePrice);

    const bookingRequest: CreateBookingRequest = {
      userId: this.getCurrentUserId(),
      hotelId: selectedRooms[0].hotelId,
      roomSelections: roomSelections,
      checkInDate: this.arrivalDate,
      checkOutDate: this.departureDate,
      totalPrice: finalPrice,
      guests: { type: this.guests.type, count: this.guests.count },
      appliedPromotions: this.appliedPromotions,
    };

    this.hotel$
      .subscribe((hotel) => {
        this.confirmationData = {
          hotelName: hotel?.name || 'Hotel',
          roomSelections: roomSelections,
          checkInDate: this.arrivalDate,
          checkOutDate: this.departureDate,
          guests: { type: this.guests.type, count: this.guests.count },
          totalPrice: finalPrice,
          userName: this.getCurrentUserName(),
          appliedPromotions: this.appliedPromotions,
        };

        this.showConfirmationModal = true;
        this.cdr.markForCheck();
      })
      .unsubscribe();
  }

  onConfirmBooking(contactInfo: { email: string; phone: string }): void {
    if (!this.confirmationData) return;

    const bookingRequest: CreateBookingRequest = {
      userId: this.getCurrentUserId(),
      hotelId: this.getCurrentHotelId(),
      roomSelections: this.confirmationData.roomSelections,
      checkInDate: this.confirmationData.checkInDate,
      checkOutDate: this.confirmationData.checkOutDate,
      totalPrice: this.confirmationData.totalPrice,
      guests: this.confirmationData.guests,
      appliedPromotions: this.confirmationData.appliedPromotions,
    };

    this.loading = true;
    this.showConfirmationModal = false;
    this.cdr.markForCheck();

    this.bookingService.createBooking(bookingRequest).subscribe({
      next: (res: CreateBookingResponse) => {
        this.loading = false;
        const roomText = res.totalRooms === 1 ? 'room' : 'rooms';
        const bookingIds = res.bookings.map((b) => b.id).join(', ');
        this.successMessage = `Booking successful! ${res.totalRooms} ${roomText} reserved. IDs: ${bookingIds}`;
        this.errorHandler.clearError();

        this.checkAvailability();

        this.resetRoomQuantities();

        this.cdr.markForCheck();

        this.checkAvailability();

        this.resetRoomQuantities();

        this.cdr.markForCheck();
      },
      error: (error) => {
        this.loading = false;
        const errorMessage = this.errorHandler.handleApiError(error);
        this.errorHandler.setError(errorMessage);
        this.cdr.markForCheck();
      },
    });
  }

  private getCurrentUserId(): string {
    const userId = this.loginService.getUserId();
    if (!userId) {
      this.router.navigate(['/login']);
      return 'unknown';
    }
    return userId;
  }

  private getCurrentUserName(): string {
    const userEmail = this.loginService.getUserEmail();
    return userEmail || 'User';
  }

  private getCurrentHotelId(): string {
    let hotelId = '';
    this.hotelId$.subscribe((id) => (hotelId = id)).unsubscribe();
    return hotelId;
  }

  onCancelModal(): void {
    this.showConfirmationModal = false;
    this.confirmationData = null;
    this.cdr.markForCheck();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorHandler.clearError();
    this.cdr.markForCheck();
  }

  canDeactivate(): boolean {
    return (
      this.successMessage === '' ||
      confirm('You have unsaved changes. Leave anyway?')
    );
  }

  evaluatePromotions(): void {
    this.promotions$.subscribe((promotions: any[]) => {
      if (!promotions) return;

      const totalGuests = this.guests.count;
      const totalRooms = this.getTotalRoomsSelected();

      this.appliedPromotions = [];

      promotions.forEach((promotion: any) => {
        if (this.shouldApplyPromotion(promotion, totalGuests, totalRooms)) {
          this.appliedPromotions.push(promotion._id || '');
        }
      });

      this.cdr.markForCheck();
    });
  }

  shouldApplyPromotion(
    promotion: any,
    totalGuests: number,
    totalRooms: number
  ): boolean {
    const adults = this.guests.type === 'adult' ? this.guests.count : 0;
    const hasSelectedRooms = totalRooms > 0;

    if (!hasSelectedRooms) {
      console.log(`No rooms selected, skipping ${promotion.name}`);
      return false;
    }

    switch (promotion.name) {
      case 'Kids Stay Free':
        const kidsResult = adults >= 2;
        console.log(`Kids Stay Free result: ${kidsResult}`);
        return kidsResult;

      case 'Family Package':
        const familyResult = totalGuests >= 4 && adults >= 2;
        console.log(`Family Package result: ${familyResult}`);
        return familyResult;

      case 'Senior Discount':
        const seniorResult = adults >= 1 && totalGuests <= 2;
        console.log(
          `Senior Discount result: ${seniorResult} (adults: ${adults}, totalGuests: ${totalGuests})`
        );
        return seniorResult;

      case 'Early Bird Special':
        const daysInAdvance = Math.ceil(
          (this.arrivalDate.getTime() - new Date().getTime()) /
            (1000 * 60 * 60 * 24)
        );
        const earlyBirdResult = daysInAdvance >= 7 && adults >= 1;
        console.log(
          `Early Bird Special result: ${earlyBirdResult} (days in advance: ${daysInAdvance})`
        );
        return earlyBirdResult;

      default:
        console.log(`Unknown promotion: ${promotion.name}`);
        return false;
    }
  }

  getTotalGuests(): number {
    return this.guests.count;
  }

  getTotalRoomsSelected(): number {
    let total = 0;
    this.rooms$
      .subscribe((rooms) => {
        total = rooms.reduce(
          (sum: number, room: any) => sum + (room.quantity || 0),
          0
        );
      })
      .unsubscribe();
    return total;
  }

  isPromotionApplied(promotionId: string): boolean {
    return this.appliedPromotions.includes(promotionId);
  }

  updateGuestCount(count: number): void {
    this.guests.count = Math.max(1, count);
    this.evaluatePromotions();
    this.cdr.markForCheck();
  }

  calculateFinalPriceWithPromotions(basePrice: number): number {
    if (this.appliedPromotions.length === 0) {
      return basePrice;
    }

    let finalPrice = basePrice;
    let totalDiscount = 0;

    this.promotions$
      .subscribe((promotions) => {
        if (promotions) {
          const appliedPromotions = promotions.filter((p: any) =>
            this.appliedPromotions.includes(p._id || '')
          );

          appliedPromotions.forEach((promotion: any) => {
            totalDiscount += (basePrice * promotion.discountPercentage) / 100;
          });

          finalPrice = Math.max(0, basePrice - totalDiscount);
        }
      })
      .unsubscribe();

    return finalPrice;
  }

  getPromotionStatusMessage(promotion: any): string {
    const adults = this.guests.count;
    const totalGuests = this.guests.count;
    const totalRooms = this.getTotalRoomsSelected();

    switch (promotion.name) {
      case 'Kids Stay Free':
        if (adults < 2) return 'Requires 2+ adults';
        return 'Not applicable';

      case 'Family Package':
        if (totalGuests < 4) return `Need ${4 - totalGuests} more guests`;
        if (adults < 2) return 'Requires 2+ adults';
        return 'Not applicable';

      case 'Senior Discount':
        if (totalGuests > 2) return 'For couples/singles only';
        if (adults < 1) return 'Requires at least 1 adult';
        return 'Not applicable';

      case 'Early Bird Special':
        const daysInAdvance = Math.ceil(
          (this.arrivalDate.getTime() - new Date().getTime()) /
            (1000 * 60 * 60 * 24)
        );
        if (daysInAdvance < 7) return `Book ${7 - daysInAdvance} days earlier`;
        return 'Not applicable';

      default:
        return 'Requirements not met';
    }
  }
}
