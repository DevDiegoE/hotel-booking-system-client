import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { SearchFiltersService } from './search-filters.service';

describe('SearchFiltersService', () => {
  let service: SearchFiltersService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SearchFiltersService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('serializes all search filters into query params', () => {
    service.searchRooms({
      hotelId: 'hotel-1',
      location: 'Cochabamba',
      minCapacity: 2,
      minPrice: 50,
      maxPrice: 300,
      type: 'suite-family',
      amenities: ['wifi', 'pool'],
      checkInDate: new Date('2026-06-10T12:00:00Z'),
      checkOutDate: new Date('2026-06-12T12:00:00Z'),
    }).subscribe();

    const req = http.expectOne((request) => request.url === `${environment.apiUrl}/rooms/search`);
    expect(req.request.params.get('hotelId')).toBe('hotel-1');
    expect(req.request.params.get('location')).toBe('Cochabamba');
    expect(req.request.params.get('minCapacity')).toBe('2');
    expect(req.request.params.get('minPrice')).toBe('50');
    expect(req.request.params.get('maxPrice')).toBe('300');
    expect(req.request.params.get('type')).toBe('suite-family');
    expect(req.request.params.get('amenities')).toBe('wifi,pool');
    expect(req.request.params.get('checkInDate')).toBe('2026-06-10T12:00:00.000Z');
    expect(req.request.params.get('checkOutDate')).toBe('2026-06-12T12:00:00.000Z');
    req.flush([]);
  });

  it('loads all rooms', () => {
    service.getAllRooms().subscribe();

    const req = http.expectOne(`${environment.apiUrl}/rooms`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});
