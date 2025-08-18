import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class NavigationService {
  constructor(private router: Router) {}

  navigateToHome(): void {
    this.router.navigate(['/']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }

  navigateToBooking(): void {
    this.router.navigate(['/booking']);
  }

  navigateToHotels(): void {
    this.router.navigate(['/']);
  }

  goBack(): void {
    window.history.back();
  }

  navigateToNotFound(): void {
    this.router.navigate(['/404']);
  }

  isCurrentRoute(route: string): boolean {
    return this.router.url === route;
  }

  getCurrentRoute(): string {
    return this.router.url;
  }
}
