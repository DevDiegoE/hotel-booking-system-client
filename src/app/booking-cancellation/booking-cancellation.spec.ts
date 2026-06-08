import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { BookingCancellation } from './booking-cancellation';
import { BookingService } from '../booking/utils/booking.service';
import { NotificationService } from '../shared/services/notification.service';

describe('BookingCancellation', () => {
  let component: BookingCancellation;
  let fixture: ComponentFixture<BookingCancellation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingCancellation],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'bookings/:bookingId/cancel',
            component: BookingCancellation,
          },
        ]),
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(BookingCancellation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does nothing when no booking id is available', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    spyOn(service, 'cancelBooking');
    component.bookingId$ = of('');

    component.confirmCancellation();

    expect(service.cancelBooking).not.toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });

  it('cancels a booking and schedules navigation to my bookings', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'cancelBooking').and.returnValue(
      of({ success: true, message: 'Booking cancelled' })
    );
    spyOn(notifications, 'success');
    component.bookingId$ = of('booking-1');

    component.confirmCancellation();

    expect(service.cancelBooking).toHaveBeenCalledWith('booking-1');
    expect(component.successMessage).toBe('Booking cancelled');
    expect(component.loading).toBeFalse();
    expect(notifications.success).toHaveBeenCalledWith('Booking cancelled');
  });

  it('shows cancellation API errors from error field', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'cancelBooking').and.returnValue(
      throwError(() => ({ error: { error: 'Cancellation window expired' } }))
    );
    spyOn(notifications, 'error');
    component.bookingId$ = of('booking-1');

    component.confirmCancellation();

    expect(component.errorMessage).toBe('Cancellation window expired');
    expect(component.loading).toBeFalse();
    expect(notifications.error).toHaveBeenCalledWith('Cancellation window expired');
  });

  it('shows cancellation API errors from message field or fallback', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(notifications, 'error');
    component.bookingId$ = of('booking-1');

    spyOn(service, 'cancelBooking').and.returnValue(
      throwError(() => ({ error: { message: 'Booking already checked in' } }))
    );
    component.confirmCancellation();
    expect(component.errorMessage).toBe('Booking already checked in');

    (service.cancelBooking as jasmine.Spy).and.returnValue(throwError(() => ({})));
    component.confirmCancellation();
    expect(component.errorMessage).toBe('Unable to cancel this booking.');
  });
});
