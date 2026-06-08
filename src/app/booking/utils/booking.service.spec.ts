import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { BookingService } from './booking.service';
import { environment } from '../../../environments/environment';

describe('BookingService', () => {
  let service: BookingService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [BookingService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BookingService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts booking creation payload', () => {
    const payload = {
      hotelId: 'hotel-1',
      roomSelections: [{ roomType: 'single-1' as const, quantity: 1 }],
      checkInDate: new Date('2026-06-10'),
      checkOutDate: new Date('2026-06-12'),
      totalPrice: 160,
      guests: { type: 'adult' as const, count: 1 },
    };

    service.createBooking(payload).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/bookings`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBe(payload);
    req.flush({ bookings: [], totalRooms: 1, totalPrice: 160 });
  });

  it('calls booking read and mutation endpoints', () => {
    service.getBookingsByUserId('user-1').subscribe();
    http.expectOne(`${environment.apiUrl}/bookings/user/user-1`).flush([]);

    service.getBookingById('booking-1').subscribe();
    http.expectOne(`${environment.apiUrl}/bookings/booking-1`).flush({});

    service.updateBooking('booking-1', { totalPrice: 200 } as any).subscribe();
    const update = http.expectOne(`${environment.apiUrl}/bookings/booking-1`);
    expect(update.request.method).toBe('PUT');
    update.flush({});

    service.cancelBooking('booking-1').subscribe();
    const cancel = http.expectOne(`${environment.apiUrl}/bookings/booking-1/cancel`);
    expect(cancel.request.method).toBe('PATCH');
    expect(cancel.request.body).toEqual({ status: 'cancelled' });
    cancel.flush({ success: true, message: 'Cancelled' });
  });

  it('calls hotel room promotion policy and rate plan endpoints', () => {
    service.getUserBookingsWithDetails('user-1').subscribe();
    http.expectOne(`${environment.apiUrl}/bookings/user/user-1/details`).flush([]);

    service.canCancelBooking('booking-1').subscribe();
    http.expectOne(`${environment.apiUrl}/bookings/booking-1/can-cancel`).flush({ canCancel: true });

    service.getHotelById('hotel-1').subscribe();
    http.expectOne(`${environment.apiUrl}/hotels/hotel-1`).flush({});

    service.getRoomsByHotelId('hotel-1').subscribe();
    http.expectOne(`${environment.apiUrl}/rooms/hotel/hotel-1`).flush([]);

    service.getAllPromotions().subscribe();
    http.expectOne(`${environment.apiUrl}/promotions`).flush([]);

    service.getHotelPolicy('hotel-1').subscribe();
    http.expectOne(`${environment.apiUrl}/operations/public/policies/hotel-1`).flush({});

    service.getRatePlans('hotel-1').subscribe();
    const ratePlans = http.expectOne((req) => req.url === `${environment.apiUrl}/operations/public/rate-plans`);
    expect(ratePlans.request.params.get('hotelId')).toBe('hotel-1');
    ratePlans.flush([]);
  });

  it('calls checkout payment endpoints', () => {
    const guestProfile = { fullName: 'Guest', email: 'guest@test.com', phone: '+591 70000000' };
    service.upsertGuestProfile(guestProfile).subscribe();
    const guestProfileReq = http.expectOne(`${environment.apiUrl}/operations/guest-profiles`);
    expect(guestProfileReq.request.method).toBe('POST');
    expect(guestProfileReq.request.body).toEqual(guestProfile);
    guestProfileReq.flush({});

    const guestPayment = { amount: 100, method: 'cash' as const };
    service.createGuestPayment('booking-1', guestPayment).subscribe();
    const guestPaymentReq = http.expectOne(`${environment.apiUrl}/operations/bookings/booking-1/guest-payment`);
    expect(guestPaymentReq.request.method).toBe('POST');
    expect(guestPaymentReq.request.body).toEqual(guestPayment);
    guestPaymentReq.flush({});

    const paymentIntent = { amount: 100, method: 'card' as const };
    service.createPaymentIntent('booking-1', paymentIntent).subscribe();
    const paymentIntentReq = http.expectOne(`${environment.apiUrl}/operations/bookings/booking-1/payment-intents`);
    expect(paymentIntentReq.request.method).toBe('POST');
    expect(paymentIntentReq.request.body).toEqual(paymentIntent);
    paymentIntentReq.flush({});

    const confirmation = { cardLast4: '4242' };
    service.confirmPayment('payment-1', confirmation).subscribe();
    const confirmationReq = http.expectOne(`${environment.apiUrl}/operations/payments/payment-1/confirm`);
    expect(confirmationReq.request.method).toBe('POST');
    expect(confirmationReq.request.body).toEqual(confirmation);
    confirmationReq.flush({});
  });

  it('serializes availability dates as ISO query params', () => {
    service.checkRoomAvailability('hotel-1', new Date('2026-06-10T12:00:00Z'), new Date('2026-06-12T12:00:00Z')).subscribe();

    const req = http.expectOne((request) => request.url === `${environment.apiUrl}/bookings/availability/hotel-1`);
    expect(req.request.params.get('checkInDate')).toBe('2026-06-10T12:00:00.000Z');
    expect(req.request.params.get('checkOutDate')).toBe('2026-06-12T12:00:00.000Z');
    req.flush({ 'single-1': 2 });
  });
});
