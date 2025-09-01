import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, shareReplay } from 'rxjs';
import { AsyncPipe } from '@angular/common';

import { HotelListService } from './utils/hotel-list.service';
import { Hotel } from '../shared/models/hotel.model';
import { HotelDetails } from '../shared/components/hotel-details/hotel-details';

@Component({
  selector: 'app-hotel-list',
  standalone: true,
  imports: [HotelDetails, AsyncPipe],
  providers: [HotelListService],
  templateUrl: './hotel-list.html',
  styleUrl: './hotel-list.scss',
})
export class HotelList {
  private hotelListService = inject(HotelListService);
  private router = inject(Router);

  $hotels = this.hotelListService.getHotels().pipe(shareReplay(1));

  $error = new BehaviorSubject<string>('');

  constructor() {
    this.$hotels.subscribe({
      error: (error) => {
        console.error('Error loading hotels:', error);
        this.$error.next('Failed to load hotels. Please try again later.');
      },
    });
  }

  onBookHotel(hotel: Hotel) {
    this.router.navigate(['/booking', hotel._id]);
  }

  retryLoad() {
    this.$error.next('');
    this.$hotels = this.hotelListService.getHotels().pipe(shareReplay(1));
  }
}
