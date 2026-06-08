import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { BookingConfirmationModal } from './booking-confirmation-modal';
import { LoginService } from '../login/utils/login.service';
import { BookingConfirmationData } from '../booking/utils/booking.model';

describe('BookingConfirmationModal', () => {
  let component: BookingConfirmationModal;
  let fixture: ComponentFixture<BookingConfirmationModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingConfirmationModal],
      providers: [LoginService, provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingConfirmationModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const bookingData = (): BookingConfirmationData => ({
    hotelName: 'Jala Grand Hotel',
    roomSelections: [
      { roomType: 'single-2', quantity: 1 },
      { roomType: 'suite-family', quantity: 2 },
    ],
    checkInDate: new Date('2026-06-10T12:00:00'),
    checkOutDate: new Date('2026-06-13T12:00:00'),
    guests: { type: 'adult', count: 4 },
    subtotal: 500,
    taxAmount: 65,
    totalPrice: 565,
    userName: 'guest',
  });

  function fillValidGuestForm() {
    component.fullName = 'Guest Checkout';
    component.email = 'guest@hotel.test';
    component.phone = '70000000';
    component.acceptedPolicy = true;
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('calculates nights and selected rooms', () => {
    component.bookingData = bookingData();

    expect(component.calculateNights()).toBe(3);
    expect(component.getTotalRooms()).toBe(3);
  });

  it('returns zero totals when booking data has not loaded', () => {
    component.bookingData = null;

    expect(component.calculateNights()).toBe(0);
    expect(component.getTotalRooms()).toBe(0);
  });

  it('falls back to raw room type when label is unknown', () => {
    expect(component.getRoomTypeName('suite-family')).toContain('Suite');
    expect(component.getRoomTypeName('unknown-room')).toBe('unknown-room');
  });

  it('validates guest details progressively', () => {
    component.fullName = 'Al';
    expect(component.getGuestValidationMessage()).toBe('Full name is required.');

    component.fullName = 'Alice Guest';
    component.email = 'bad-email';
    expect(component.getGuestValidationMessage()).toBe('Use a valid email address.');

    component.email = 'alice@test.com';
    component.phone = '123';
    expect(component.getGuestValidationMessage()).toBe(
      'Phone number must include at least 7 digits.'
    );

    component.phone = '70000000';
    expect(component.getGuestValidationMessage()).toBe('');
  });

  it('requires accepted policy before continuing', () => {
    fillValidGuestForm();
    component.acceptedPolicy = false;
    component.paymentMethod = 'card';

    expect(component.isFormValid()).toBeFalse();

    component.acceptedPolicy = true;
    expect(component.isFormValid()).toBeTrue();
  });

  it('blocks submits while checkout is processing', () => {
    fillValidGuestForm();
    component.isProcessing = true;

    expect(component.isFormValid()).toBeFalse();
  });

  it('keeps invalid checkout on the form without entering review', () => {
    spyOn(component.onConfirm, 'emit');
    component.fullName = 'A';
    component.email = 'bad';
    component.phone = '123';
    component.acceptedPolicy = false;

    component.onConfirmBooking();

    expect(component.submitted).toBeTrue();
    expect(component.reviewStep).toBeFalse();
    expect(component.onConfirm.emit).not.toHaveBeenCalled();
  });

  it('uses card payment as a Stripe Checkout redirect step', () => {
    fillValidGuestForm();
    component.paymentMethod = 'card';

    expect(component.isFormValid()).toBeTrue();
    expect(component.getCardValidationMessage()).toBe('');
    expect(component.getCardEnding()).toBe('Stripe Checkout');
  });

  it('uses cash payment without card details', () => {
    fillValidGuestForm();
    component.onPaymentMethodChange('cash');

    expect(component.isFormValid()).toBeTrue();
    expect(component.getCardValidationMessage()).toBe('');
  });

  it('requires review before emitting checkout information', () => {
    fillValidGuestForm();
    spyOn(component.onConfirm, 'emit');

    component.onConfirmBooking();
    expect(component.reviewStep).toBeTrue();
    expect(component.onConfirm.emit).not.toHaveBeenCalled();

    component.onConfirmBooking();
    expect(component.onConfirm.emit).toHaveBeenCalledWith(
      jasmine.objectContaining({
        fullName: 'Guest Checkout',
        paymentMethod: 'card',
      })
    );
  });

  it('can return from review step to edit checkout', () => {
    component.reviewStep = true;
    component.editCheckout();
    expect(component.reviewStep).toBeFalse();
  });

  it('clears stale payment errors when the guest edits checkout details', () => {
    fillValidGuestForm();
    component.reviewStep = true;
    component.cardError = 'Your card was declined.';

    component.onCheckoutFieldChange();

    expect(component.reviewStep).toBeFalse();
    expect(component.cardError).toBe('');
    expect(component.isFormValid()).toBeTrue();
  });

  it('emits cancel when backdrop itself is clicked', () => {
    spyOn(component.onCancel, 'emit');
    const target = document.createElement('div');
    component.onModalClick({ target, currentTarget: target } as unknown as Event);
    expect(component.onCancel.emit).toHaveBeenCalled();
  });

  it('does not emit cancel for inner modal clicks', () => {
    spyOn(component.onCancel, 'emit');
    component.onModalClick({
      target: document.createElement('button'),
      currentTarget: document.createElement('div'),
    } as unknown as Event);
    expect(component.onCancel.emit).not.toHaveBeenCalled();
  });
});
