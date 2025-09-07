import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Room } from '../../models/room.model';
import { SearchResultsService } from '../../services/search-results.service';
import { RoomUtilsService } from '../../services/room-utils.service';

@Component({
  selector: 'app-room-search-results',
  standalone: true,
  imports: [],
  templateUrl: './room-search-results.html',
  styleUrl: './room-search-results.scss',
})
export class RoomSearchResultsComponent implements OnInit, OnDestroy {
  rooms: Room[] = [];
  hasSearched = false;
  private subscription: Subscription = new Subscription();

  constructor(
    private searchResultsService: SearchResultsService,
    private router: Router,
    private roomUtils: RoomUtilsService
  ) {}

  ngOnInit() {
    this.subscription.add(
      this.searchResultsService.searchResults$.subscribe((rooms) => {
        this.rooms = rooms.filter((room) => {
          const isValid = room.hotelId && room.hotelName;
          return isValid;
        });
      })
    );

    this.subscription.add(
      this.searchResultsService.hasSearched$.subscribe((hasSearched) => {
        this.hasSearched = hasSearched;
      })
    );
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  clearResults() {
    this.searchResultsService.clearSearchResults();
  }

  goToHotel(hotelId: string) {
    if (hotelId) {
      this.router.navigate(['/booking', hotelId]);
    }
  }

  getRoomTypeLabel(type: string): string {
    return this.roomUtils.getRoomTypeLabel(type);
  }

  getAmenityLabel(amenity: string): string {
    return this.roomUtils.getAmenityLabel(amenity);
  }
}
