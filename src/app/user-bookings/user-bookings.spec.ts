import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { UserBookings } from './user-bookings';
import { BookingService } from '../booking/utils/booking.service';
import { NotificationService } from '../shared/services/notification.service';
import { of, throwError } from 'rxjs';

describe('UserBookings', () => {
  let component: UserBookings;
  let fixture: ComponentFixture<UserBookings>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserBookings],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserBookings);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('formats multi-room selections for guest review', () => {
    const formatted = component.getFormattedRoomSelections({
      id: 'booking-1',
      userId: 'user-1',
      hotelId: 'hotel-1',
      hotelName: 'Jala Suites',
      roomSelections: [
        { roomType: 'single-2', quantity: 1 },
        { roomType: 'suite-family', quantity: 2 },
      ],
      checkInDate: new Date(),
      checkOutDate: new Date(),
      totalPrice: 600,
      guests: { type: 'adult', count: 4 },
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      canCancel: true,
    });

    expect(formatted).toContain('1x Single room for two persons');
    expect(formatted).toContain('2x Suite room with an additional bed');
  });

  it('allows edits only for active bookings', () => {
    const booking = {
      id: 'booking-1',
      userId: 'user-1',
      hotelId: 'hotel-1',
      hotelName: 'Jala Suites',
      checkInDate: new Date(),
      checkOutDate: new Date(),
      totalPrice: 400,
      guests: { type: 'adult' as const, count: 2 },
      status: 'confirmed' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      canCancel: true,
    };

    expect(component.canEditBooking(booking)).toBeTrue();
    expect(component.canEditBooking({ ...booking, status: 'checked-in' })).toBeFalse();
    expect(component.canEditBooking({ ...booking, status: 'cancelled' })).toBeFalse();
  });

  const booking = () => ({
    id: 'booking-1',
    userId: 'user-1',
    hotelId: 'hotel-1',
    hotelName: 'Jala Suites',
    roomSelections: [{ roomType: 'single-2' as const, quantity: 1 }],
    checkInDate: new Date('2026-06-10T12:00:00'),
    checkOutDate: new Date('2026-06-12T12:00:00'),
    totalPrice: 400,
    guests: { type: 'adult' as const, count: 2 },
    status: 'pending' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    canCancel: true,
  });

  it('formats dates and nights for booking cards', () => {
    expect(component.formatDate('2026-06-10T12:00:00')).toContain('Jun');
    expect(component.calculateNights('2026-06-10', '2026-06-12')).toBe(2);
    expect(component.calculateNights('2026-06-10', '2026-06-10')).toBe(1);
  });

  it('formats legacy room type and fallback room text', () => {
    expect(component.getFormattedRoomSelections({ ...booking(), roomSelections: undefined, roomType: 'suite-2', quantity: 2 })).toContain('2x Suite');
    expect(component.getFormattedRoomSelections({ ...booking(), roomSelections: undefined, roomType: undefined, quantity: undefined })).toBe('Room');
  });

  it('starts edit mode with date inputs and guest count', () => {
    component.startEdit(booking());

    expect(component.editingBookingId).toBe('booking-1');
    expect(component.editForm.checkInDate).toBe('2026-06-10');
    expect(component.editForm.checkOutDate).toBe('2026-06-12');
    expect(component.editForm.guests).toBe(2);
  });

  it('does not start edit for non editable booking', () => {
    component.startEdit({ ...booking(), status: 'completed' });
    expect(component.editingBookingId).toBe('');
  });

  it('cancels edit mode', () => {
    component.editingBookingId = 'booking-1';
    component.cancelEdit();
    expect(component.editingBookingId).toBe('');
  });

  it('validates edit date range before saving', () => {
    const notifications = TestBed.inject(NotificationService);
    spyOn(notifications, 'warning');
    component.editForm = { checkInDate: '2026-06-12', checkOutDate: '2026-06-10', guests: 2 };

    component.saveEdit(booking());

    expect(component.errorMessage).toBe('Check-out must be after check-in.');
    expect(notifications.warning).toHaveBeenCalled();
  });

  it('validates edit check-in cannot be in the past', () => {
    const notifications = TestBed.inject(NotificationService);
    spyOn(notifications, 'warning');
    component.editForm = { checkInDate: '2020-06-10', checkOutDate: '2026-06-12', guests: 2 };

    component.saveEdit(booking());

    expect(component.errorMessage).toBe('Check-in cannot be in the past.');
    expect(component.shouldShowEditFieldError('checkInDate')).toBeTrue();
    expect(notifications.warning).toHaveBeenCalled();
  });

  it('validates guest count before saving', () => {
    const notifications = TestBed.inject(NotificationService);
    spyOn(notifications, 'warning');
    component.editForm = { checkInDate: '2026-06-10', checkOutDate: '2026-06-12', guests: 11 };

    component.saveEdit(booking());

    expect(component.errorMessage).toBe('Guests must be between 1 and 10.');
    expect(notifications.warning).toHaveBeenCalled();
  });

  it('does not save edits for non editable bookings', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'updateBooking');
    spyOn(notifications, 'warning');
    component.editForm = { checkInDate: '2026-06-10', checkOutDate: '2026-06-12', guests: 2 };

    component.saveEdit({ ...booking(), status: 'completed' });

    expect(component.errorMessage).toBe('This booking can no longer be edited.');
    expect(service.updateBooking).not.toHaveBeenCalled();
    expect(notifications.warning).toHaveBeenCalled();
  });

  it('saves valid booking edits', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'updateBooking').and.returnValue(of(booking()));
    spyOn(service, 'getUserBookingsWithDetails').and.returnValue(of([]));
    spyOn(notifications, 'success');
    component.editForm = { checkInDate: '2026-06-11', checkOutDate: '2026-06-13', guests: 3 };

    component.saveEdit(booking());

    expect(service.updateBooking).toHaveBeenCalled();
    expect(component.successMessage).toBe('Booking updated successfully.');
    expect(component.editingBookingId).toBe('');
    expect(notifications.success).toHaveBeenCalled();
  });

  it('shows API errors when edit fails', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'updateBooking').and.returnValue(throwError(() => ({ error: { message: 'No availability' } })));
    spyOn(notifications, 'error');
    component.editForm = { checkInDate: '2026-06-11', checkOutDate: '2026-06-13', guests: 3 };

    component.saveEdit(booking());

    expect(component.errorMessage).toBe('No availability');
    expect(component.loading).toBeFalse();
    expect(notifications.error).toHaveBeenCalled();
  });

  it('does not cancel bookings that cannot be cancelled', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    spyOn(service, 'cancelBooking');

    component.cancelBooking({ ...booking(), canCancel: false });

    expect(service.cancelBooking).not.toHaveBeenCalled();
  });

  it('cancels eligible bookings and refreshes list', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'cancelBooking').and.returnValue(of({ success: true, message: 'Cancelled' }));
    spyOn(service, 'getUserBookingsWithDetails').and.returnValue(of([]));
    spyOn(notifications, 'success');

    component.cancelBooking(booking());

    expect(component.successMessage).toBe('Cancelled');
    expect(component.loading).toBeFalse();
    expect(notifications.success).toHaveBeenCalled();
  });

  it('shows cancellation errors', () => {
    const service = fixture.debugElement.injector.get(BookingService);
    const notifications = TestBed.inject(NotificationService);
    spyOn(service, 'cancelBooking').and.returnValue(throwError(() => ({ error: { error: 'Too late' } })));
    spyOn(notifications, 'error');

    component.cancelBooking(booking());

    expect(component.errorMessage).toBe('Too late');
    expect(component.loading).toBeFalse();
    expect(notifications.error).toHaveBeenCalled();
  });
});
