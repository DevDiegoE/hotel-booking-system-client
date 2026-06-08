import {
  Component,
  EventEmitter,
  Input,
  Output,
  ChangeDetectionStrategy,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BookingConfirmationData,
  GuestCheckoutInfo,
} from '../booking/utils/booking.model';
import { ROOM_TYPES } from '../shared/config/constants';
import { CurrencyFormatPipe } from '../shared/pipes/currency-format.pipe';
import { LoginService } from '../login/utils/login.service';

@Component({
  selector: 'app-booking-confirmation-modal',
  standalone: true,
  imports: [FormsModule, CurrencyFormatPipe],
  templateUrl: './booking-confirmation-modal.html',
  styleUrl: './booking-confirmation-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingConfirmationModal implements OnInit {
  @Input() isVisible = false;
  @Input() isProcessing = false;
  @Input() bookingData: BookingConfirmationData | null = null;
  @Output() onConfirm = new EventEmitter<GuestCheckoutInfo>();
  @Output() onCancel = new EventEmitter<void>();

  private loginService = inject(LoginService);

  fullName = '';
  email = '';
  phone = '';
  phoneCountryCode = '+591';
  documentId = '';
  country = 'Bolivia';
  preferences = '';
  paymentMethod: 'card' | 'cash' = 'card';
  cardError = '';
  acceptedPolicy = false;
  submitted = false;
  reviewStep = false;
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
    this.email = this.loginService.getUserEmail() || '';
    this.fullName = this.loginService.getUserEmail()?.split('@')[0] || '';
  }

  getRoomTypeName(roomType: string): string {
    return (
      this.roomTypeNames[roomType as keyof typeof this.roomTypeNames] ||
      roomType
    );
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  calculateNights(): number {
    if (!this.bookingData) return 0;
    const checkIn = new Date(this.bookingData.checkInDate);
    const checkOut = new Date(this.bookingData.checkOutDate);
    const diffTime = checkOut.getTime() - checkIn.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getTotalRooms(): number {
    if (!this.bookingData) return 0;
    return this.bookingData.roomSelections.reduce(
      (total, selection) => total + selection.quantity,
      0
    );
  }

  isFormValid(): boolean {
    const hasGuestDetails =
      this.fullName.trim().length >= 3 &&
      this.isValidEmail(this.email) &&
      this.phone.replace(/\D/g, '').length >= 7;
    const hasPayment =
      this.paymentMethod === 'cash' || this.paymentMethod === 'card';

    return !this.isProcessing && this.acceptedPolicy && hasGuestDetails && hasPayment;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  onConfirmBooking(): void {
    this.submitted = true;
    this.cardError = this.getCardValidationMessage();

    if (!this.isFormValid()) return;

    if (!this.reviewStep) {
      this.reviewStep = true;
      return;
    }

    this.onConfirm.emit({
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: `${this.phoneCountryCode} ${this.phone.trim()}`,
      documentId: this.documentId.trim(),
      country: this.country.trim(),
      preferences: this.preferences.trim(),
      paymentMethod: this.paymentMethod,
    });
  }

  editCheckout(): void {
    this.reviewStep = false;
  }

  onCheckoutFieldChange(): void {
    this.reviewStep = false;
    this.cardError = '';
  }

  onPaymentMethodChange(method: 'card' | 'cash'): void {
    this.paymentMethod = method;
    this.reviewStep = false;
    this.cardError = '';
  }

  onCardNumberChange(): void {
    this.reviewStep = false;
    this.cardError = '';
  }

  onCardMetaChange(): void {
    this.reviewStep = false;
    this.cardError = '';
  }

  getGuestValidationMessage(): string {
    if (this.fullName.trim().length < 3) return 'Full name is required.';
    if (!this.isValidEmail(this.email)) return 'Use a valid email address.';
    if (this.phone.replace(/\D/g, '').length < 7) {
      return 'Phone number must include at least 7 digits.';
    }
    return '';
  }

  getCardValidationMessage(): string {
    if (this.paymentMethod !== 'card') return '';
    return '';
  }

  getCardEnding(): string {
    return 'Stripe Checkout';
  }

  async confirmStripePayment(clientSecret: string): Promise<void> {
    return Promise.resolve();
  }

  onCancelBooking(): void {
    this.onCancel.emit();
  }

  onModalClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onCancelBooking();
    }
  }

  private resolveCountryCode(country: string): string {
    const normalized = country.trim().toLowerCase();
    const map: Record<string, string> = {
      bolivia: 'BO',
      'united states': 'US',
      mexico: 'MX',
      colombia: 'CO',
      argentina: 'AR',
      chile: 'CL',
      peru: 'PE',
      brazil: 'BR',
      spain: 'ES',
      'united kingdom': 'GB',
    };
    return map[normalized] || 'BO';
  }
}
