import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

import {
  CreateBookingRequest,
  CreateBookingResponse,
  UserBooking,
  CancellationResponse,
  GuestCheckoutInfo,
  GuestProfile,
  HotelPolicy,
  Payment,
  PaymentConfirmationResponse,
  CheckoutSessionResponse,
  PaymentIntentResponse,
  RatePlan,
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
  ): Observable<UserBooking> {
    return this.http.put<UserBooking>(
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

  getHotelPolicy(hotelId: string): Observable<HotelPolicy> {
    return this.http.get<HotelPolicy>(
      `${this.apiUrl}/operations/public/policies/${hotelId}`
    );
  }

  getRatePlans(hotelId: string): Observable<RatePlan[]> {
    return this.http.get<RatePlan[]>(
      `${this.apiUrl}/operations/public/rate-plans`,
      { params: { hotelId } }
    );
  }

  upsertGuestProfile(
    guest: Omit<GuestCheckoutInfo, 'paymentMethod' | 'cardName' | 'cardLast4'>
  ): Observable<GuestProfile> {
    return this.http.post<GuestProfile>(
      `${this.apiUrl}/operations/guest-profiles`,
      guest
    );
  }

  createGuestPayment(
    bookingId: string,
    payment: {
      amount: number;
      method: GuestCheckoutInfo['paymentMethod'];
      guestProfileId?: string;
      transactionRef?: string;
    }
  ): Observable<Payment> {
    return this.http.post<Payment>(
      `${this.apiUrl}/operations/bookings/${bookingId}/guest-payment`,
      payment
    );
  }

  createPaymentIntent(
    bookingId: string,
    payment: {
      amount: number;
      method: GuestCheckoutInfo['paymentMethod'];
      guestProfileId?: string;
    }
  ): Observable<PaymentIntentResponse> {
    return this.http.post<PaymentIntentResponse>(
      `${this.apiUrl}/operations/bookings/${bookingId}/payment-intents`,
      payment
    );
  }

  createCheckoutSession(
    bookingId: string,
    payment: {
      amount: number;
      guestProfileId?: string;
      hotelName?: string;
      returnUrl: string;
    }
  ): Observable<CheckoutSessionResponse> {
    return this.http.post<CheckoutSessionResponse>(
      `${this.apiUrl}/operations/bookings/${bookingId}/checkout-session`,
      payment
    );
  }

  confirmPayment(
    paymentId: string,
    confirmation: { cardLast4?: string }
  ): Observable<PaymentConfirmationResponse> {
    return this.http.post<PaymentConfirmationResponse>(
      `${this.apiUrl}/operations/payments/${paymentId}/confirm`,
      confirmation
    );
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
