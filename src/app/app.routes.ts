import { Routes } from '@angular/router';
import { Home } from './home/home';
import { NotFound } from './shared/components/not-found/not-found';
import { FormGuard } from './shared/guards/form.guard';
import { AuthGuard } from './shared/guards/auth.guard';
import { AdminGuard } from './shared/guards/admin.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'home', redirectTo: '', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
    canDeactivate: [FormGuard],
  },
  {
    path: 'booking/:hotelId/checkout',
    loadComponent: () =>
      import('./booking-checkout/booking-checkout').then(
        (m) => m.BookingCheckout
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'booking/:hotelId',
    loadComponent: () => import('./booking/booking').then((m) => m.Booking),
    canActivate: [AuthGuard],
    canDeactivate: [FormGuard],
  },
  {
    path: 'my-bookings',
    loadComponent: () =>
      import('./user-bookings/user-bookings').then((m) => m.UserBookings),
    canActivate: [AuthGuard],
  },
  {
    path: 'bookings/:bookingId/cancel',
    loadComponent: () =>
      import('./booking-cancellation/booking-cancellation').then(
        (m) => m.BookingCancellation
      ),
    canActivate: [AuthGuard],
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./admin-dashboard/admin-dashboard').then(
        (m) => m.AdminDashboard
      ),
    canActivate: [AuthGuard, AdminGuard],
  },
  { path: '**', component: NotFound },
];
