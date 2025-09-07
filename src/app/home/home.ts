import { Component } from '@angular/core';
import { HotelList } from '../hotel-list/hotel-list';
import { RoomSearchResultsComponent } from '../shared/components/room-search-results/room-search-results';

@Component({
  selector: 'app-home',
  imports: [HotelList, RoomSearchResultsComponent],
  standalone: true,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {}
