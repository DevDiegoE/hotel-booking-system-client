import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, CanActivate } from '@angular/router';
import { LoginService } from '../../login/utils/login.service';

@Injectable()
export class AuthGuard implements CanActivate {
    private router = inject(Router);
    private loginService = inject(LoginService);

    canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
        if (this.loginService.isAuthenticated()) {
        return true;
        } else {
        this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
        return false;
        }
    }
}
