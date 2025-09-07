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
import { BookingConfirmationData } from '../booking/utils/booking.model';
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
  @Input() bookingData: BookingConfirmationData | null = null;
  @Output() onConfirm = new EventEmitter<{ email: string; phone: string }>();
  @Output() onCancel = new EventEmitter<void>();

  private loginService = inject(LoginService);

  email = '';
  acceptedPolicy = false;
  readonly roomTypeNames = ROOM_TYPES;

  ngOnInit(): void {
    this.email = this.loginService.getUserEmail() || '';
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
    return this.acceptedPolicy;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  onConfirmBooking(): void {
    if (this.isFormValid()) {
      this.onConfirm.emit({
        email: this.email.trim(),
        phone: '',
      });
    }
  }

  onCancelBooking(): void {
    this.onCancel.emit();
  }

  onModalClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onCancelBooking();
    }
  }
}
