import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

import { Hotel } from '../../shared/models/hotel.model';
import { environment } from '../../../environments/environment';

@Injectable()
export class HotelListService {
  private apiUrl = environment.apiUrl;
  constructor(private http: HttpClient) {}

  getHotels(): Observable<Hotel[]> {
    return this.http.get<Hotel[]>(`${this.apiUrl}/hotels`);
  }
}
