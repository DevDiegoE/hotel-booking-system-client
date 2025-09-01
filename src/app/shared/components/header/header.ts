import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

import { LoginService } from '../../../login/utils/login.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule],
  providers: [LoginService],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  private loginService = inject(LoginService);
  private router = inject(Router);

  isAuthenticated(): boolean {
    return this.loginService.isAuthenticated();
  }

  logout(): void {
    this.loginService.logout();
    this.router.navigate(['/login']);
  }
}
