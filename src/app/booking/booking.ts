import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { BookingService } from './utils/booking.service';
import { Room, Promotion, BookingData } from './utils/booking.model';
import { CanDeactivateComponent } from '../shared/guards/form.guard';
import { DateFormatPipe } from '../shared/pipes/date-format.pipe';
import { CurrencyFormatPipe } from '../shared/pipes/currency-format.pipe';
import { RatingStarsPipe } from '../shared/pipes/rating-stars.pipe';
import { TextTruncatePipe } from '../shared/pipes/text-truncate.pipe';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [
    DateFormatPipe,
    CurrencyFormatPipe,
    RatingStarsPipe,
    TextTruncatePipe,
  ],
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class Booking implements CanDeactivateComponent {
  loading = false;
  successMessage = '';
  errorMessage = '';

  hotelData = {
    name: 'Hotel Conchitas',
    location: 'Jardines de Santa Monica Coroico, La Paz - Bolivia',
    rating: 5,
    image: 'assets/hotel-conchitas.jpg',
  };

  arrivalDate = new Date('2025-01-01');
  departureDate = new Date('2025-01-03');

  rooms: Room[] = [
    {
      id: '1',
      name: 'Single Room',
      description: '(1 bed)',
      pricePerNight: 50,
      quantity: 0,
    },
    {
      id: '2',
      name: 'Single room for two persons',
      description: '(2 bed)',
      pricePerNight: 70,
      quantity: 0,
    },
    {
      id: '3',
      name: 'Single room for three persons',
      description: '(3 bed)',
      pricePerNight: 90,
      quantity: 0,
    },
    {
      id: '4',
      name: 'Suite room for two persons only',
      description: '(1 wide bed)',
      pricePerNight: 65,
      quantity: 0,
    },
    {
      id: '5',
      name: 'Suite room with an additional be for a kid',
      description: '(1 wide bed and a small bed)',
      pricePerNight: 0,
      quantity: 0,
    },
  ];

  promotions: Promotion[] = [
    {
      id: '1',
      title: 'Minimum age',
      description: '(Children under 5 years old will not be charged)',
    },
    {
      id: '2',
      title: 'Large families',
      description:
        '(a discount is offered if the number of adults is 8 or more)',
    },
  ];

  private bookingService = inject(BookingService);
  private router = inject(Router);

  get totalPrice(): number {
    return this.rooms.reduce((total, room) => {
      return total + room.pricePerNight * room.quantity;
    }, 0);
  }

  get hasSelectedRooms(): boolean {
    return this.rooms.some((room) => room.quantity > 0);
  }

  get hasUnsavedChanges(): boolean {
    return this.hasSelectedRooms && !this.successMessage;
  }

  getSelectedRoomsCount(): number {
    return this.rooms.filter((room) => room.quantity > 0).length;
  }

  incrementQuantity(room: Room): void {
    room.quantity++;
  }

  decrementQuantity(room: Room): void {
    if (room.quantity > 0) {
      room.quantity--;
    }
  }

  onBook(): void {
    if (!this.hasSelectedRooms) {
      this.errorMessage = 'Por favor seleccione al menos una habitación.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const bookingData: BookingData = {
      hotelId: '1',
      hotelName: this.hotelData.name,
      location: this.hotelData.location,
      rating: this.hotelData.rating,
      arrivalDate: this.arrivalDate.toISOString(),
      departureDate: this.departureDate.toISOString(),
      rooms: this.rooms.filter((room) => room.quantity > 0),
      totalPrice: this.totalPrice,
    };

    this.bookingService.createBooking(bookingData).subscribe({
      next: (response) => {
        this.loading = false;
        this.successMessage = response.message;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = 'Error creating booking. Please try again.';
        console.error('Booking error:', error);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }

  canDeactivate(): boolean {
    if (this.hasUnsavedChanges) {
      return confirm(
        'You have unsaved changes. Are you sure you want to leave?'
      );
    }
    return true;
  }
}
