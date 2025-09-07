import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

import {
  CreateBookingRequest,
  CreateBookingResponse,
  UserBooking,
  CancellationResponse,
} from './booking.model';
import { Hotel } from '../../shared/models/hotel.model';
import { Room } from '../../shared/models/room.model';
import { Promotion } from '../../shared/models/promotion.model';

@Injectable()
export class BookingService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createBooking(
    bookingRequest: CreateBookingRequest
  ): Observable<CreateBookingResponse> {
    return this.http.post<CreateBookingResponse>(
      `${this.apiUrl}/bookings`,
      bookingRequest
    );
  }

  getBookingsByUserId(userId: string): Observable<CreateBookingResponse[]> {
    return this.http.get<CreateBookingResponse[]>(
      `${this.apiUrl}/bookings/user/${userId}`
    );
  }

  getBookingById(bookingId: string): Observable<CreateBookingResponse> {
    return this.http.get<CreateBookingResponse>(
      `${this.apiUrl}/bookings/${bookingId}`
    );
  }

  updateBooking(
    bookingId: string,
    bookingData: Partial<CreateBookingRequest>
  ): Observable<CreateBookingResponse> {
    return this.http.put<CreateBookingResponse>(
      `${this.apiUrl}/bookings/${bookingId}`,
      bookingData
    );
  }

  cancelBooking(bookingId: string): Observable<CancellationResponse> {
    return this.http.patch<CancellationResponse>(
      `${this.apiUrl}/bookings/${bookingId}/cancel`,
      { status: 'cancelled' }
    );
  }

  getUserBookingsWithDetails(userId: string): Observable<UserBooking[]> {
    return this.http.get<UserBooking[]>(
      `${this.apiUrl}/bookings/user/${userId}/details`
    );
  }

  canCancelBooking(
    bookingId: string
  ): Observable<{ canCancel: boolean; reason?: string }> {
    return this.http.get<{ canCancel: boolean; reason?: string }>(
      `${this.apiUrl}/bookings/${bookingId}/can-cancel`
    );
  }

  getHotelById(hotelId: string): Observable<Hotel> {
    return this.http.get<Hotel>(`${this.apiUrl}/hotels/${hotelId}`);
  }

  getRoomsByHotelId(hotelId: string): Observable<Room[]> {
    return this.http.get<Room[]>(`${this.apiUrl}/rooms/hotel/${hotelId}`);
  }

  getAllPromotions(): Observable<Promotion[]> {
    return this.http.get<Promotion[]>(`${this.apiUrl}/promotions`);
  }

  checkRoomAvailability(
    hotelId: string,
    checkInDate: Date,
    checkOutDate: Date
  ): Observable<{ [roomType: string]: number }> {
    const params = {
      checkInDate: checkInDate.toISOString(),
      checkOutDate: checkOutDate.toISOString(),
    };
    return this.http.get<{ [roomType: string]: number }>(
      `${this.apiUrl}/bookings/availability/${hotelId}`,
      { params }
    );
  }
}
