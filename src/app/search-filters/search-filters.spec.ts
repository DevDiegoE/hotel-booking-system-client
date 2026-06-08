import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { SearchFiltersComponent } from './search-filters';
import { SearchFiltersService } from './utils/search-filters.service';
import { of, throwError } from 'rxjs';

describe('SearchFiltersComponent', () => {
  let component: SearchFiltersComponent;
  let fixture: ComponentFixture<SearchFiltersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchFiltersComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchFiltersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads filter options from room utils', () => {
    expect(component.availableAmenities).toContain('wifi');
    expect(component.roomTypes.some((roomType) => roomType.value === 'suite-family')).toBeTrue();
  });

  it('adds and removes selected amenities', () => {
    spyOn(component.filtersChanged, 'emit');

    component.onAmenityChange('wifi', true);
    expect(component.searchState.selectedAmenities).toContain('wifi');
    expect(component.filtersChanged.emit).toHaveBeenCalled();

    component.onAmenityChange('wifi', false);
    expect(component.searchState.selectedAmenities).not.toContain('wifi');
  });

  it('handles checkbox amenity events', () => {
    component.handleAmenityChange('pool', { target: { checked: true } } as unknown as Event);
    expect(component.isAmenitySelected('pool')).toBeTrue();
  });

  it('emits filters with undefined empty optional values', () => {
    spyOn(component.filtersChanged, 'emit');
    component.searchState.guests = 3;
    component.searchState.priceRange = { min: 50, max: 300 };
    component.searchState.roomType = 'suite-family';
    component.searchState.selectedAmenities = ['wifi', 'pool'];

    component.onFiltersChange();

    expect(component.filtersChanged.emit).toHaveBeenCalledWith(jasmine.objectContaining({
      minCapacity: 3,
      minPrice: 50,
      maxPrice: 300,
      type: 'suite-family',
      amenities: ['wifi', 'pool'],
    }));
  });

  it('searches rooms and closes modal on success', () => {
    const service = TestBed.inject(SearchFiltersService);
    spyOn(service, 'searchRooms').and.returnValue(of([{ hotelId: 'h1', type: 'single-1', basePrice: 80, amenities: ['wifi'], capacity: 1, totalRooms: 2 }]));
    spyOn(component.searchResults, 'emit');
    spyOn(component.closeModalEvent, 'emit');

    component.searchRooms();

    expect(component.isLoading).toBeFalse();
    expect(component.searchResults.emit).toHaveBeenCalled();
    expect(component.closeModalEvent.emit).toHaveBeenCalled();
  });

  it('stops loading when room search fails', () => {
    const service = TestBed.inject(SearchFiltersService);
    spyOn(console, 'error');
    spyOn(service, 'searchRooms').and.returnValue(throwError(() => new Error('offline')));

    component.searchRooms();

    expect(component.isLoading).toBeFalse();
    expect(console.error).toHaveBeenCalled();
  });

  it('clears filters back to defaults', () => {
    spyOn(component.filtersChanged, 'emit');
    component.searchState.location = 'Cochabamba';
    component.searchState.selectedAmenities = ['wifi'];
    component.searchState.guests = 4;

    component.clearFilters();

    expect(component.searchState.location).toBe('');
    expect(component.searchState.selectedAmenities).toEqual([]);
    expect(component.searchState.guests).toBe(1);
    expect(component.filtersChanged.emit).toHaveBeenCalled();
  });

  it('toggles advanced filters', () => {
    component.toggleAdvancedFilters();
    expect(component.showAdvancedFilters).toBeTrue();
    component.toggleAdvancedFilters();
    expect(component.showAdvancedFilters).toBeFalse();
  });

  it('returns friendly amenity labels', () => {
    expect(component.getAmenityLabel('room-service')).toBe('Room Service');
  });
});
