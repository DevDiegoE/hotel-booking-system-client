import { Injectable, inject } from '@angular/core';
import { Router, CanActivate } from '@angular/router';
import { LoginService } from '../../login/utils/login.service';

@Injectable()
export class AuthGuard implements CanActivate {
    private router = inject(Router);
    private loginService = inject(LoginService);

    canActivate(): boolean {
        if (this.loginService.isAuthenticated()) {
        return true;
        } else {
        this.router.navigate(['/login']);
        return false;
        }
    }
}
