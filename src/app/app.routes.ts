import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Login } from './login/login';
import { Booking } from './booking/booking';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'booking', component: Booking },
];
