import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, map, switchMap } from 'rxjs';

import {
  BookingConfirmationData,
  CreateBookingRequest,
  CreateBookingResponse,
} from '../booking/utils/booking.model';
import { BookingService } from '../booking/utils/booking.service';
import { CurrencyFormatPipe } from '../shared/pipes/currency-format.pipe';
import { LoginService } from '../login/utils/login.service';
import { NotificationService } from '../shared/services/notification.service';
import { ErrorHandlerService } from '../shared/services/error-handler.service';
import { ROOM_TYPES } from '../shared/config/constants';

type CheckoutDraft = {
  bookingRequest: CreateBookingRequest;
  confirmationData: BookingConfirmationData;
  createdAt: number;
};

type CheckoutField =
  | 'fullName'
  | 'email'
  | 'phone'
  | 'documentId'
  | 'country'
  | 'acceptedPolicy';

type CheckoutStep = 1 | 2 | 3;

@Component({
  selector: 'app-booking-checkout',
  standalone: true,
  imports: [FormsModule, CurrencyFormatPipe],
  providers: [BookingService, LoginService, ErrorHandlerService],
  templateUrl: './booking-checkout.html',
  styleUrl: './booking-checkout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingCheckout implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly router = inject(Router);
  private readonly loginService = inject(LoginService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly cdr = inject(ChangeDetectorRef);

  draft: CheckoutDraft | null = null;
  fullName = '';
  email = '';
  phoneCountryCode = '+591';
  phone = '';
  documentId = '';
  country = 'Bolivia';
  preferences = '';
  paymentMethod: 'card' | 'cash' = 'card';
  acceptedPolicy = false;
  currentStep: CheckoutStep = 1;
  submittedSteps: Record<CheckoutStep, boolean> = {
    1: false,
    2: false,
    3: false,
  };
  loading = false;
  errorMessage = '';

  readonly roomTypeNames = ROOM_TYPES;
  readonly countryCodes = [
    { country: 'Bolivia', code: '+591' },
    { country: 'United States', code: '+1' },
    { country: 'Mexico', code: '+52' },
    { country: 'Colombia', code: '+57' },
    { country: 'Argentina', code: '+54' },
    { country: 'Chile', code: '+56' },
    { country: 'Peru', code: '+51' },
    { country: 'Brazil', code: '+55' },
    { country: 'Spain', code: '+34' },
    { country: 'United Kingdom', code: '+44' },
  ];

  ngOnInit(): void {
    const rawDraft = sessionStorage.getItem('hotelCheckoutDraft');
    if (!rawDraft) {
      this.router.navigate(['/']);
      return;
    }

    this.draft = JSON.parse(rawDraft);
    this.email = this.loginService.getUserEmail() || '';
    this.fullName = this.email.split('@')[0] || '';
  }

  get bookingData(): BookingConfirmationData | null {
    return this.draft?.confirmationData || null;
  }

  calculateNights(): number {
    if (!this.bookingData) return 0;
    const checkIn = new Date(this.bookingData.checkInDate);
    const checkOut = new Date(this.bookingData.checkOutDate);
    return Math.max(1, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  getRoomTypeName(roomType: string): string {
    return this.roomTypeNames[roomType as keyof typeof this.roomTypeNames] || roomType;
  }

  getFieldError(field: CheckoutField): string {
    switch (field) {
      case 'fullName':
        return this.fullName.trim().length >= 3 ? '' : 'Enter the guest full name.';
      case 'email':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())
          ? ''
          : 'Enter a valid email address.';
      case 'phone':
        return this.phone.replace(/\D/g, '').length >= 7
          ? ''
          : 'Enter at least 7 phone digits.';
      case 'documentId':
        return this.documentId.trim().length >= 4 ? '' : 'Enter a valid document ID.';
      case 'country':
        return this.country.trim() ? '' : 'Select the guest country.';
      case 'acceptedPolicy':
        return this.acceptedPolicy ? '' : 'Accept the hotel policy to continue.';
      default:
        return '';
    }
  }

  shouldShowFieldError(field: CheckoutField): boolean {
    const fieldStep = field === 'acceptedPolicy' ? 2 : 1;
    return this.submittedSteps[fieldStep] && !!this.getFieldError(field);
  }

  getStepTitle(): string {
    if (this.currentStep === 1) return 'Guest information';
    if (this.currentStep === 2) return 'Payment and policies';
    return 'Review your reservation';
  }

  getStepDescription(): string {
    if (this.currentStep === 1) return 'Confirm who is staying and how the hotel can reach you.';
    if (this.currentStep === 2) return 'Choose how you want to pay and accept the hotel conditions.';
    return 'Check the final details before we create the booking.';
  }

  isStepActive(step: CheckoutStep): boolean {
    return this.currentStep === step;
  }

  isStepDone(step: CheckoutStep): boolean {
    return this.currentStep > step;
  }

  getDetailsValidationMessage(): string {
    return this.getFirstFieldError([
      'fullName',
      'email',
      'phone',
      'documentId',
      'country',
    ]);
  }

  getPaymentValidationMessage(): string {
    return this.getFirstFieldError(['acceptedPolicy']);
  }

  getGuestValidationMessage(): string {
    return this.getFirstFieldError([
      'fullName',
      'email',
      'phone',
      'documentId',
      'country',
      'acceptedPolicy',
    ]);
  }

  private getFirstFieldError(fields: CheckoutField[]): string {
    const firstError = fields
      .map((field) => this.getFieldError(field))
      .find(Boolean);

    return firstError || '';
  }

  isFormValid(): boolean {
    return !this.loading && !this.getGuestValidationMessage();
  }

  onFieldChange(): void {
    this.errorMessage = '';
  }

  onPaymentMethodChange(method: 'card' | 'cash'): void {
    this.paymentMethod = method;
    this.onFieldChange();
  }

  goToPreviousStep(): void {
    if (this.currentStep === 1) return;
    this.currentStep = (this.currentStep - 1) as CheckoutStep;
    this.errorMessage = '';
  }

  goToNextStep(): void {
    this.submittedSteps[this.currentStep] = true;

    if (this.currentStep === 1) {
      if (this.getDetailsValidationMessage()) {
        this.cdr.markForCheck();
        this.focusFirstInvalidField();
        return;
      }

      this.currentStep = 2;
      this.scrollToCheckoutTop();
      return;
    }

    if (this.currentStep === 2) {
      if (this.getPaymentValidationMessage()) {
        this.cdr.markForCheck();
        this.focusFirstInvalidField();
        return;
      }

      this.currentStep = 3;
      this.scrollToCheckoutTop();
    }
  }

  onSubmit(): void {
    this.submittedSteps[1] = true;
    this.submittedSteps[2] = true;
    this.submittedSteps[3] = true;

    if (this.currentStep !== 3) {
      this.goToNextStep();
      return;
    }

    if (!this.isFormValid() || !this.draft) {
      this.cdr.markForCheck();
      this.focusFirstInvalidField();
      return;
    }

    this.loading = true;
    const guestProfile = {
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: `${this.phoneCountryCode} ${this.phone.trim()}`,
      documentId: this.documentId.trim(),
      country: this.country.trim(),
      preferences: this.preferences.trim(),
    };

    this.bookingService
      .createBooking(this.draft.bookingRequest)
      .pipe(
        switchMap((res: CreateBookingResponse) =>
          this.bookingService.upsertGuestProfile(guestProfile).pipe(
            switchMap((guest) => {
              if (this.paymentMethod === 'card') {
                return this.bookingService
                  .createCheckoutSession(res.bookings[0].id, {
                    amount: res.totalPrice,
                    guestProfileId: guest._id,
                    hotelName: this.bookingData?.hotelName,
                    returnUrl: window.location.origin,
                  })
                  .pipe(map((checkoutSession) => ({ res, checkoutSession })));
              }

              const payments = res.bookings.map((booking) =>
                this.bookingService.createPaymentIntent(booking.id, {
                  amount: booking.totalPrice,
                  method: 'cash',
                  guestProfileId: guest._id,
                })
              );

              return forkJoin(payments).pipe(map(() => ({ res, checkoutSession: null })));
            })
          )
        )
      )
      .subscribe({
        next: ({ res, checkoutSession }) => {
          sessionStorage.removeItem('hotelCheckoutDraft');
          if (checkoutSession?.url) {
            window.location.assign(checkoutSession.url);
            return;
          }

          const roomText = res.totalRooms === 1 ? 'room' : 'rooms';
          this.notifications.success(
            `Booking created! ${res.totalRooms} ${roomText} reserved and payment is pending at the hotel.`
          );
          this.router.navigate(['/my-bookings']);
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = this.errorHandler.handleApiError(error);
          this.notifications.error(this.errorMessage);
          this.cdr.markForCheck();
        },
      });
  }

  goBack(): void {
    if (this.draft?.bookingRequest.hotelId) {
      this.router.navigate(['/booking', this.draft.bookingRequest.hotelId]);
      return;
    }
    this.router.navigate(['/']);
  }

  private focusFirstInvalidField(): void {
    setTimeout(() => {
      const invalidField = document.querySelector<HTMLElement>(
        '[aria-invalid="true"]'
      );

      invalidField?.focus();
      invalidField?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  private scrollToCheckoutTop(): void {
    setTimeout(() => {
      document.querySelector('.flow-panel')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }
}
