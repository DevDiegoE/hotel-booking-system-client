import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';

import { Hotel } from '../../models/hotel.model';
import { RatingStarsPipe } from '../../pipes/rating-stars.pipe';
import { TextTruncatePipe } from '../../pipes/text-truncate.pipe';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [RatingStarsPipe, TextTruncatePipe],
  templateUrl: './card.html',
  styleUrl: './card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Card {
  @Input() hotel!: Hotel;
  @Output() book = new EventEmitter<Hotel>();

  onBook() {
    this.book.emit(this.hotel);
  }
}
