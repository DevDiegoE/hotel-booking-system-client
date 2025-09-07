import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Room } from '../../shared/models/room.model';
import { RoomSearchFilters, RoomType } from './search-filters.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SearchFiltersService {
  private apiUrl = `${environment.apiUrl}/rooms`;

  constructor(private http: HttpClient) {}

  searchRooms(filters: RoomSearchFilters): Observable<Room[]> {
    const params: any = {};

    if (filters.hotelId) params.hotelId = filters.hotelId;
    if (filters.location) params.location = filters.location;
    if (filters.minCapacity !== undefined)
      params.minCapacity = filters.minCapacity.toString();
    if (filters.minPrice !== undefined)
      params.minPrice = filters.minPrice.toString();
    if (filters.maxPrice !== undefined)
      params.maxPrice = filters.maxPrice.toString();
    if (filters.type) params.type = filters.type;
    if (filters.amenities && filters.amenities.length > 0) {
      params.amenities = filters.amenities.join(',');
    }
    if (filters.checkInDate) {
      const checkInDate =
        typeof filters.checkInDate === 'string'
          ? new Date(filters.checkInDate)
          : filters.checkInDate;
      params.checkInDate = checkInDate.toISOString();
    }
    if (filters.checkOutDate) {
      const checkOutDate =
        typeof filters.checkOutDate === 'string'
          ? new Date(filters.checkOutDate)
          : filters.checkOutDate;
      params.checkOutDate = checkOutDate.toISOString();
    }

    return this.http.get<Room[]>(`${this.apiUrl}/search`, { params });
  }

  getAllRooms(): Observable<Room[]> {
    return this.http.get<Room[]>(this.apiUrl);
  }
}
