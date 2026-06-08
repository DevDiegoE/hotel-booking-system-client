import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Header } from './shared/components/header/header';
import { Footer } from './shared/components/footer/footer';
import { NotificationSnackbar } from './shared/components/notification-snackbar/notification-snackbar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, NotificationSnackbar],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('hotel-booking-system-client');
}
