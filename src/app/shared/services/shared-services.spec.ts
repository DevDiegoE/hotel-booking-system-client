import { fakeAsync, TestBed, tick } from '@angular/core/testing';

import { CurrencyFormatPipe } from '../pipes/currency-format.pipe';
import { JwtService } from './jwt.service';
import { NotificationService } from './notification.service';
import { RoomUtilsService } from './room-utils.service';

const token = (payload: object): string => {
  const encodedPayload = btoa(JSON.stringify(payload)).replace(/=+$/, '');
  return `header.${encodedPayload}.signature`;
};

describe('Shared utilities coverage', () => {
  let jwt: JwtService;
  let rooms: RoomUtilsService;
  let notifications: NotificationService;
  let currency: CurrencyFormatPipe;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    jwt = TestBed.inject(JwtService);
    rooms = TestBed.inject(RoomUtilsService);
    notifications = TestBed.inject(NotificationService);
    currency = new CurrencyFormatPipe();
  });

  it('formats currency and ignores invalid values', () => {
    expect(currency.transform(120.5)).toBe('$120.5');
    expect(currency.transform(null as unknown as number)).toBe('');
    expect(currency.transform(Number.NaN)).toBe('');
  });

  it('decodes jwt identity fields', () => {
    const value = token({ id: 'user-1', email: 'guest@hotel.test', role: 'admin', exp: Math.floor(Date.now() / 1000) + 60 });

    expect(jwt.decodeToken(value)).toEqual(jasmine.objectContaining({ id: 'user-1' }));
    expect(jwt.getUserIdFromToken(value)).toBe('user-1');
    expect(jwt.getEmailFromToken(value)).toBe('guest@hotel.test');
    expect(jwt.getRoleFromToken(value)).toBe('admin');
    expect(jwt.isTokenExpired(value)).toBeFalse();
  });

  it('handles invalid and expired jwt tokens safely', () => {
    spyOn(console, 'error');

    expect(jwt.decodeToken('bad-token')).toBeNull();
    expect(jwt.getUserIdFromToken('bad-token')).toBeNull();
    expect(jwt.getEmailFromToken('bad-token')).toBeNull();
    expect(jwt.getRoleFromToken(token({ role: 123 }))).toBeNull();
    expect(jwt.isTokenExpired(token({ exp: 1 }))).toBeTrue();
    expect(jwt.isTokenExpired(token({}))).toBeTrue();
  });

  it('maps room type and amenity labels', () => {
    expect(rooms.getAmenityLabel('wifi')).toBe('WiFi');
    expect(rooms.getAmenityLabel('custom')).toBe('Custom');
    expect(rooms.getRoomTypeLabel('suite-family')).toBe('Family Suite');
    expect(rooms.getRoomTypeLabel('unknown')).toBe('unknown');
    expect(rooms.getRoomTypeCapacity('single-3')).toBe(3);
    expect(rooms.getRoomTypeCapacity('unknown')).toBe(1);
    expect(rooms.getAvailableAmenities()).toContain('room-service');
    expect(rooms.getRoomTypes().length).toBeGreaterThan(4);
    expect(rooms.getAmenityLabelsMap()['pet-friendly']).toBe('Pet Friendly');
  });

  it('pushes, limits and dismisses notifications', fakeAsync(() => {
    const seen: any[][] = [];
    const sub = notifications.notifications$.subscribe((items) => seen.push(items));

    notifications.success('Saved');
    notifications.error('Failed');
    notifications.warning('Careful');
    notifications.info('FYI');

    expect(seen.at(-1)?.length).toBe(3);
    expect(seen.at(-1)?.[0].message).toBe('FYI');

    const id = seen.at(-1)?.[0].id as string;
    notifications.dismiss(id);
    expect(seen.at(-1)?.some((item) => item.id === id)).toBeFalse();

    tick(6000);
    expect(seen.at(-1)?.length).toBe(0);
    sub.unsubscribe();
  }));
});
