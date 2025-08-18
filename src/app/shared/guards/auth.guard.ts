import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { LoginService } from '../../login/utils/login.service';

export function AuthGuard(): boolean {
  const loginService = inject(LoginService);
  const router = inject(Router);

  if (loginService.isAuthenticated()) {
    return true;
  } else {
    router.navigate(['/login']);
    return false;
  }
}
