export interface RoomSearchFilters {
  hotelId?: string;
  location?: string;
  minCapacity?: number;
  minPrice?: number;
  maxPrice?: number;
  type?: string;
  amenities?: string[];
  checkInDate?: Date;
  checkOutDate?: Date;
}

export interface RoomType {
  value: string;
  label: string;
  capacity: number;
}

export interface SearchFiltersState {
  location: string;
  checkInDate: Date | null;
  checkOutDate: Date | null;
  guests: number;
  roomType: string;
  priceRange: {
    min: number;
    max: number;
  };
  selectedAmenities: string[];
}

