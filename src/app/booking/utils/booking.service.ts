import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';

import { BookingData, BookingResponse } from './booking.model';

@Injectable({
  providedIn: 'root',
})
export class BookingService {
  createBooking(bookingData: BookingData): Observable<BookingResponse> {
    return of({
      success: true,
      message: 'Booking created successfully',
      bookingId: 'BK-' + Date.now(),
    }).pipe(delay(1000));
  }
}
