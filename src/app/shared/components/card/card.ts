import { Component, Input, Output, EventEmitter } from '@angular/core';

interface Hotel {
  name: string;
  image: string;
  rating: number;
  address: string;
  city: string;
}

@Component({
  selector: 'app-card',
  imports: [],
  standalone: true,
  templateUrl: './card.html',
  styleUrl: './card.scss',
})
export class Card {
  @Input() hotel!: Hotel;
  @Output() book = new EventEmitter<Hotel>();

  onBook() {
    this.book.emit(this.hotel);
  }
}
