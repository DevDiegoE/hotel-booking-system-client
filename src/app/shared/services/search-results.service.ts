import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Room } from '../models/room.model';

@Injectable({
  providedIn: 'root',
})
export class SearchResultsService {
  private searchResultsSubject = new BehaviorSubject<Room[]>([]);
  public searchResults$ = this.searchResultsSubject.asObservable();

  private hasSearchedSubject = new BehaviorSubject<boolean>(false);
  public hasSearched$ = this.hasSearchedSubject.asObservable();

  setSearchResults(rooms: Room[]): void {
    this.searchResultsSubject.next(rooms);
    this.hasSearchedSubject.next(true);
  }

  clearSearchResults(): void {
    this.searchResultsSubject.next([]);
    this.hasSearchedSubject.next(false);
  }

  getCurrentResults(): Room[] {
    return this.searchResultsSubject.value;
  }

  hasSearchResults(): boolean {
    return this.hasSearchedSubject.value;
  }
}
