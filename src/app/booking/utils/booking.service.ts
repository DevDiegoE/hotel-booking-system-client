import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

import {
  CreateBookingRequest,
  CreateBookingResponse,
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
    return this.http.post<CreateBookingResponse>(`${this.apiUrl}/bookings`, bookingRequest);
  }

  getBookingsByUserId(userId: string): Observable<CreateBookingResponse[]> {
    return this.http.get<CreateBookingResponse[]>(`${this.apiUrl}/bookings/user/${userId}`);
  }

  getBookingById(bookingId: string): Observable<CreateBookingResponse> {
    return this.http.get<CreateBookingResponse>(`${this.apiUrl}/bookings/${bookingId}`);
  }

  updateBooking(
    bookingId: string,
    bookingData: Partial<CreateBookingRequest>
  ): Observable<CreateBookingResponse> {
    return this.http.put<CreateBookingResponse>(`${this.apiUrl}/bookings/${bookingId}`, bookingData);
  }

  cancelBooking(bookingId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/bookings/${bookingId}`);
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

  calculateTotalPrice(room: Room & { quantity: number }, days: number): number {
    return room.basePrice * days * room.quantity;
  }

  getRoomCapacity(type: Room['type']): number {
    switch (type) {
      case 'single-1': return 1;
      case 'single-2': return 2;
      case 'single-3': return 3;
      case 'suite-2': return 2;
      case 'suite-family': return 3;
      default: return 1;
    }
  }

  validateDateRange(arrival: Date, departure: Date): string | null {
    const today = new Date();
    if (arrival < today) return 'Arrival date cannot be in the past';
    if (departure <= arrival) return 'Departure date must be after arrival date';
    return null;
  }
}
