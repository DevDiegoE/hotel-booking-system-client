import {
  Component,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnInit,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { LoginService } from '../../../login/utils/login.service';
import { BookingService } from '../../../booking/utils/booking.service';
import { UserBooking } from '../../../booking/utils/booking.model';
import { ROOM_TYPES } from '../../config/constants';
import { CurrencyFormatPipe } from '../../pipes/currency-format.pipe';
import { SearchFiltersComponent } from '../../../search-filters/search-filters';
import { Room } from '../../models/room.model';
import { SearchResultsService } from '../../services/search-results.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterModule,
    AsyncPipe,
    TitleCasePipe,
    CurrencyFormatPipe,
    SearchFiltersComponent,
  ],
  providers: [LoginService, BookingService],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header implements OnInit {
  private loginService = inject(LoginService);
  private bookingService = inject(BookingService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private searchResultsService = inject(SearchResultsService);
  private notifications = inject(NotificationService);

  userBookings$: Observable<UserBooking[]> = of([]);
  showUserDropdown = false;
  showSearchModal = false;
  searchResults: Room[] = [];
  readonly roomTypeNames = ROOM_TYPES;

  ngOnInit(): void {
    if (this.isAuthenticated()) {
      this.loadUserBookings();
    }
  }

  isAuthenticated(): boolean {
    return this.loginService.isAuthenticated();
  }

  isAdmin(): boolean {
    return this.loginService.isAdmin();
  }

  loadUserBookings(): void {
    const userId = this.loginService.getUserId();
    if (userId) {
      this.userBookings$ = this.bookingService
        .getUserBookingsWithDetails(userId)
        .pipe(
          catchError((error) => {
            console.error('Error loading user bookings:', error);
            return of([]);
          })
        );
    }
  }

  toggleUserDropdown(): void {
    this.showUserDropdown = !this.showUserDropdown;
    if (this.showUserDropdown && this.isAuthenticated()) {
      this.loadUserBookings();
    }
    this.cdr.markForCheck();
  }

  closeDropdown(): void {
    this.showUserDropdown = false;
    this.cdr.markForCheck();
  }

  cancelBooking(booking: UserBooking): void {
    if (!booking.canCancel) {
      return;
    }

    if (
      confirm(
        `Are you sure you want to cancel your booking for ${this.getFormattedRoomSelections(
          booking
        )}?`
      )
    ) {
      this.bookingService.cancelBooking(booking.id).subscribe({
        next: (response) => {
          this.notifications.success(response.message);
          this.loadUserBookings();
          this.cdr.markForCheck();
        },
        error: (error) => {
          const errorMessage =
            error.error?.message ||
            'Unable to cancel booking. Please try again or contact support.';
          this.notifications.error(errorMessage);
        },
      });
    }
  }

  formatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  calculateNights(checkIn: Date | string, checkOut: Date | string): number {
    const checkInDate =
      typeof checkIn === 'string' ? new Date(checkIn) : checkIn;
    const checkOutDate =
      typeof checkOut === 'string' ? new Date(checkOut) : checkOut;
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'confirmed':
        return '#4a7c2c';
      case 'pending':
        return '#4a7c2c';
      case 'cancelled':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  }

  getRoomTypeName(roomType: string): string {
    return (
      this.roomTypeNames[roomType as keyof typeof this.roomTypeNames] ||
      roomType
    );
  }

  getFormattedRoomSelections(booking: UserBooking): string {
    if (booking.roomSelections && booking.roomSelections.length > 0) {
      return booking.roomSelections
        .map((rs) => `${rs.quantity}x ${this.getRoomTypeName(rs.roomType)}`)
        .join(', ');
    } else if (booking.roomType && booking.quantity) {
      return `${booking.quantity}x ${this.getRoomTypeName(booking.roomType)}`;
    }
    return '1x Room';
  }

  getTotalQuantity(booking: UserBooking): number {
    if (booking.roomSelections && booking.roomSelections.length > 0) {
      return booking.roomSelections.reduce(
        (total, rs) => total + rs.quantity,
        0
      );
    }
    return booking.quantity || 1;
  }

  logout(): void {
    this.loginService.logout();
    this.router.navigate(['/login']);
  }

  openSearchModal(): void {
    this.showSearchModal = true;
    this.cdr.markForCheck();
  }

  closeSearchModal(): void {
    this.showSearchModal = false;
    this.cdr.markForCheck();
  }

  onSearchResults(rooms: Room[]): void {
    this.searchResults = rooms;
    this.searchResultsService.setSearchResults(rooms);

    if (this.router.url !== '/') {
      this.router.navigate(['/']);
    }
  }
}
