import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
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
import { ValidationService } from '../shared/services/validation.service';
import { ErrorHandlerService } from '../shared/services/error-handler.service';
import { VALIDATION_RULES } from '../shared/config/constants';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  providers: [LoginService, ErrorHandlerService, ValidationService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements CanDeactivateComponent {
  submitted = false;
  loading = false;
  errorMessage = '';

  private loginService = inject(LoginService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private validationService = inject(ValidationService);
  private errorHandler = inject(ErrorHandlerService);

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(VALIDATION_RULES.MIN_PASSWORD_LENGTH),
      ],
    ],
  });

  get form() {
    return this.loginForm.controls;
  }

  get hasUnsavedChanges(): boolean {
    return this.loginForm.dirty && !this.loading;
  }

  onSubmit() {
    this.submitted = true;
    this.errorHandler.clearError();

    if (this.loginForm.invalid) {
      return;
    }

    const email = this.loginForm.get('email')?.value;
    const password = this.loginForm.get('password')?.value;

    if (!this.validationService.validateEmail(email)) {
      this.errorHandler.setError('Please enter a valid email address');
      return;
    }

    const passwordValidation =
      this.validationService.validatePassword(password);
    if (passwordValidation) {
      this.errorHandler.setError(passwordValidation);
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
        const errorMessage = this.errorHandler.handleApiError(error);
        this.errorHandler.setError(errorMessage);
      },
    });
  }

  clearError() {
    this.errorHandler.clearError();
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
