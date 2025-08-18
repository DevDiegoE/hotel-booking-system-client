import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { Hotel } from '../../shared/models/hotel.model';

@Injectable()
export class HotelListService {
  private baseUrl = 'http://localhost:3333/api/v1/hotels';
  constructor(private http: HttpClient) {}

  getHotels(): Observable<Hotel[]> {
    return this.http.get<Hotel[]>(this.baseUrl);
  }
}
