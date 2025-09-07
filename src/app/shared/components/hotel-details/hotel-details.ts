import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Card } from '../card/card';
import { Hotel } from '../../models/hotel.model';

@Component({
  selector: 'app-hotel-details',
  imports: [Card],
  standalone: true,
  templateUrl: './hotel-details.html',
  styleUrl: './hotel-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HotelDetails {
  @Input() hotel!: Hotel;
  @Output() bookHotel = new EventEmitter<Hotel>();

  onBookHotel(hotel: Hotel) {
    this.bookHotel.emit(hotel);
  }
}
