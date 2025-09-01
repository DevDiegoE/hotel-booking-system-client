import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { shareReplay } from 'rxjs';
import { AsyncPipe } from '@angular/common';

import { HotelListService } from './utils/hotel-list.service';
import { Hotel } from '../shared/models/hotel.model';
import { HotelDetails } from '../shared/components/hotel-details/hotel-details';
import { ErrorHandlerService } from '../shared/services/error-handler.service';

@Component({
  selector: 'app-hotel-list',
  standalone: true,
  imports: [HotelDetails, AsyncPipe],
  providers: [HotelListService, ErrorHandlerService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hotel-list.html',
  styleUrl: './hotel-list.scss',
})
export class HotelList {
  private hotelListService = inject(HotelListService);
  private router = inject(Router);
  private errorHandler = inject(ErrorHandlerService);

  $hotels = this.hotelListService.getHotels().pipe(shareReplay(1));
  $error = this.errorHandler.getCurrentError();

  constructor() {
    this.$hotels.subscribe({
      error: (error) => {
        console.error('Error loading hotels:', error);
        const errorMessage = this.errorHandler.handleApiError(error);
        this.errorHandler.setError(errorMessage);
      },
    });
  }

  onBookHotel(hotel: Hotel) {
    this.router.navigate(['/booking', hotel._id]);
  }

  retryLoad() {
    this.errorHandler.clearError();
    this.$hotels = this.hotelListService.getHotels().pipe(shareReplay(1));
  }
}
