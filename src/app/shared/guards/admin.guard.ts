import { Injectable, inject } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

import { LoginService } from '../../login/utils/login.service';

@Injectable()
export class AdminGuard implements CanActivate {
  private readonly router = inject(Router);
  private readonly loginService = inject(LoginService);

  canActivate(): boolean {
    if (this.loginService.isAdmin()) {
      return true;
    }

    this.router.navigate(['/']);
    return false;
  }
}
