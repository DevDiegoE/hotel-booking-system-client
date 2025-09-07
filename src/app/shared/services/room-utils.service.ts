import { Injectable } from '@angular/core';

export interface RoomTypeInfo {
  value: string;
  label: string;
  capacity: number;
}

@Injectable({
  providedIn: 'root',
})
export class RoomUtilsService {
  private readonly amenityLabels: { [key: string]: string } = {
    wifi: 'WiFi',
    tv: 'TV',
    ac: 'Air Conditioning',
    heating: 'Heating',
    kitchen: 'Kitchen',
    bathroom: 'Private Bathroom',
    balcony: 'Balcony',
    parking: 'Parking',
    gym: 'Gym Access',
    pool: 'Pool Access',
    spa: 'Spa Access',
    restaurant: 'Restaurant',
    bar: 'Bar',
    'room-service': 'Room Service',
    laundry: 'Laundry Service',
    concierge: 'Concierge',
    security: '24/7 Security',
    elevator: 'Elevator',
    accessible: 'Wheelchair Accessible',
    'pet-friendly': 'Pet Friendly',
  };

  private readonly roomTypeLabels: { [key: string]: string } = {
    'single-1': 'Single Room (1 Bed)',
    'single-2': 'Single Room (2 Beds)',
    'single-3': 'Single Room (3 Beds)',
    'suite-2': 'Suite (2 Beds)',
    'suite-family': 'Family Suite',
  };

  private readonly roomTypeCapacities: { [key: string]: number } = {
    'single-1': 1,
    'single-2': 2,
    'single-3': 3,
    'suite-2': 2,
    'suite-family': 4,
  };

  /**
   * Get user-friendly label for amenity
   */
  getAmenityLabel(amenity: string): string {
    return (
      this.amenityLabels[amenity] ||
      amenity.charAt(0).toUpperCase() + amenity.slice(1)
    );
  }

  /**
   * Get user-friendly label for room type
   */
  getRoomTypeLabel(type: string): string {
    return this.roomTypeLabels[type] || type;
  }

  /**
   * Get capacity for room type
   */
  getRoomTypeCapacity(type: string): number {
    return this.roomTypeCapacities[type] || 1;
  }

  /**
   * Get all room types with their information
   */
  getRoomTypes(): RoomTypeInfo[] {
    return [
      { value: 'single-1', label: 'Single Room (1 Bed)', capacity: 1 },
      { value: 'single-2', label: 'Single Room (2 Beds)', capacity: 2 },
      { value: 'single-3', label: 'Single Room (3 Beds)', capacity: 3 },
      { value: 'suite-2', label: 'Suite (2 Beds)', capacity: 2 },
      { value: 'suite-family', label: 'Family Suite', capacity: 4 },
    ];
  }

  /**
   * Get all available amenities
   */
  getAvailableAmenities(): string[] {
    return [
      'wifi',
      'tv',
      'ac',
      'heating',
      'kitchen',
      'bathroom',
      'balcony',
      'parking',
      'gym',
      'pool',
      'spa',
      'restaurant',
      'bar',
      'room-service',
      'laundry',
      'concierge',
      'security',
      'elevator',
      'accessible',
      'pet-friendly',
    ];
  }

  /**
   * Get amenity labels mapping
   */
  getAmenityLabelsMap(): { [key: string]: string } {
    return { ...this.amenityLabels };
  }
}
