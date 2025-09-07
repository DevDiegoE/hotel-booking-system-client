import { Routes } from '@angular/router';
import { Home } from './home/home';
import { NotFound } from './shared/components/not-found/not-found';
import { FormGuard } from './shared/guards/form.guard';
import { AuthGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'home', redirectTo: '', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
    canDeactivate: [FormGuard],
  },
  {
    path: 'booking/:hotelId',
    loadComponent: () => import('./booking/booking').then((m) => m.Booking),
    canActivate: [AuthGuard],
    canDeactivate: [FormGuard],
  },
  { path: '**', component: NotFound },
];
