import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Login } from './login/login';
import { Booking } from './booking/booking';
import { NotFound } from './shared/components/not-found/not-found';
import { FormGuard } from './shared/guards/form.guard';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'home', redirectTo: '', pathMatch: 'full' },
    { path: 'login', component: Login, canDeactivate: [FormGuard] },
    { path: 'booking/:hotelId', component: Booking, canDeactivate: [FormGuard] },
    { path: '**', component: NotFound },
];
