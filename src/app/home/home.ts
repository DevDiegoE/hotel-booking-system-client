import { Component } from '@angular/core';
import { HotelList } from '../hotel-list/hotel-list';

@Component({
  selector: 'app-home',
  imports: [HotelList],
  standalone: true,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {}
