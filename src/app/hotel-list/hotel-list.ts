import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

import { HotelDetails } from '../shared/components/hotel-details/hotel-details';
import { Hotel } from '../shared/models/hotel.model';
import { HotelListService } from './utils/hotel-list.service';
import { Observable, BehaviorSubject, catchError, of } from 'rxjs';

@Component({
  selector: 'app-hotel-list',
  imports: [HotelDetails, AsyncPipe],
  providers: [HotelListService],
  standalone: true,
  templateUrl: './hotel-list.html',
  styleUrl: './hotel-list.scss',
})
export class HotelList {
  hotelListService = inject(HotelListService);
  private router = inject(Router);

  $hotels: Observable<Hotel[]> = this.hotelListService.getHotels();
  $error = new BehaviorSubject<string | null>(null);

  loadHotels(): void {
    this.$hotels = this.hotelListService.getHotels().pipe(
      catchError((err: HttpErrorResponse) => {
        this.$error.next('Could not load hotels. Please try again.' + err);
        return of<Hotel[]>([]);
      })
    );
  }

  retryLoad(): void {
    this.$error.next(null);
    this.loadHotels();
  }

  onBookHotel(hotel: Hotel) {
    this.router.navigate(['/booking']);
  }
}
