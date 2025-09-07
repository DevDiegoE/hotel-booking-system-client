import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SearchFiltersService } from './utils/search-filters.service';
import {
  RoomSearchFilters,
  RoomType,
  SearchFiltersState,
} from './utils/search-filters.model';
import { Room } from '../shared/models/room.model';
import { RoomUtilsService } from '../shared/services/room-utils.service';

@Component({
  selector: 'app-search-filters',
  imports: [FormsModule],
  templateUrl: './search-filters.html',
  styleUrl: './search-filters.scss',
})
export class SearchFiltersComponent implements OnInit {
  @Output() searchResults = new EventEmitter<Room[]>();
  @Output() filtersChanged = new EventEmitter<RoomSearchFilters>();
  @Output() closeModalEvent = new EventEmitter<void>();

  searchState: SearchFiltersState = {
    location: '',
    checkInDate: null,
    checkOutDate: null,
    guests: 1,
    roomType: '',
    priceRange: {
      min: 0,
      max: 1000,
    },
    selectedAmenities: [],
  };

  availableAmenities: string[] = [];
  roomTypes: RoomType[] = [];
  isLoading = false;
  showAdvancedFilters = false;

  constructor(
    private searchService: SearchFiltersService,
    private roomUtils: RoomUtilsService
  ) {}

  ngOnInit() {
    this.loadFilterOptions();
  }

  loadFilterOptions() {
    this.availableAmenities = this.roomUtils.getAvailableAmenities();
    this.roomTypes = this.roomUtils.getRoomTypes();
  }

  onAmenityChange(amenity: string, checked: boolean) {
    if (checked) {
      this.searchState.selectedAmenities.push(amenity);
    } else {
      const index = this.searchState.selectedAmenities.indexOf(amenity);
      if (index > -1) {
        this.searchState.selectedAmenities.splice(index, 1);
      }
    }
    this.onFiltersChange();
  }

  handleAmenityChange(amenity: string, event: Event) {
    const target = event.target as HTMLInputElement;
    const checked = target?.checked || false;
    this.onAmenityChange(amenity, checked);
  }

  isAmenitySelected(amenity: string): boolean {
    return this.searchState.selectedAmenities.includes(amenity);
  }

  onFiltersChange() {
    const filters: RoomSearchFilters = {
      location: this.searchState.location || undefined,
      checkInDate: this.searchState.checkInDate || undefined,
      checkOutDate: this.searchState.checkOutDate || undefined,
      minCapacity: this.searchState.guests,
      minPrice: this.searchState.priceRange.min,
      maxPrice: this.searchState.priceRange.max,
      type: this.searchState.roomType || undefined,
      amenities:
        this.searchState.selectedAmenities.length > 0
          ? this.searchState.selectedAmenities
          : undefined,
    };

    this.filtersChanged.emit(filters);
  }

  searchRooms() {
    this.isLoading = true;
    const filters: RoomSearchFilters = {
      location: this.searchState.location || undefined,
      checkInDate: this.searchState.checkInDate || undefined,
      checkOutDate: this.searchState.checkOutDate || undefined,
      minCapacity: this.searchState.guests,
      minPrice: this.searchState.priceRange.min,
      maxPrice: this.searchState.priceRange.max,
      type: this.searchState.roomType || undefined,
      amenities:
        this.searchState.selectedAmenities.length > 0
          ? this.searchState.selectedAmenities
          : undefined,
    };

    this.searchService.searchRooms(filters).subscribe({
      next: (rooms) => {
        this.searchResults.emit(rooms);
        this.isLoading = false;
        this.closeModal();
      },
      error: (error) => {
        console.error('Error searching rooms:', error);
        this.isLoading = false;
      },
    });
  }

  closeModal() {
    this.closeModalEvent.emit();
  }

  clearFilters() {
    this.searchState = {
      location: '',
      checkInDate: null,
      checkOutDate: null,
      guests: 1,
      roomType: '',
      priceRange: {
        min: 0,
        max: 1000,
      },
      selectedAmenities: [],
    };
    this.onFiltersChange();
  }

  toggleAdvancedFilters() {
    this.showAdvancedFilters = !this.showAdvancedFilters;
  }

  getAmenityLabel(amenity: string): string {
    return this.roomUtils.getAmenityLabel(amenity);
  }
}
