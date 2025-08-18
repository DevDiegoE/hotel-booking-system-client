import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';

import { LoginService } from './utils/login.service';
import { LoginCredentials } from './utils/login.model';
import { CanDeactivateComponent } from '../shared/guards/form.guard';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements CanDeactivateComponent {
  loginForm: FormGroup;
  submitted = false;
  loading = false;
  errorMessage = '';

  private loginService = inject(LoginService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  get form() {
    return this.loginForm.controls;
  }

  get hasUnsavedChanges(): boolean {
    return this.loginForm.dirty && !this.loading;
  }

  onSubmit() {
    this.submitted = true;
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    const credentials: LoginCredentials = this.loginForm.value;

    this.loginService.login(credentials).subscribe({
      next: (response) => {
        console.log('Login successful:', response);
        this.loading = false;
        this.router.navigate(['/']);
      },
      error: (error) => {
        console.error('Login error:', error);
        this.loading = false;
        this.errorMessage = error.message || 'Login failed. Please try again.';
      },
    });
  }

  clearError() {
    this.errorMessage = '';
  }

  canDeactivate(): boolean {
    if (this.hasUnsavedChanges) {
      return confirm(
        'You have unsaved changes. Are you sure you want to leave?'
      );
    }
    return true;
  }
}
