import {
  Component,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import { NotificationService } from '../shared/services/notification.service';
import { VALIDATION_RULES } from '../shared/config/constants';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  providers: [ErrorHandlerService, ValidationService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements CanDeactivateComponent {
  submitted = false;
  loading = false;
  errorMessage = '';
  loginSuccessful = false;
  isRegisterMode = false;

  private loginService = inject(LoginService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private validationService = inject(ValidationService);
  private errorHandler = inject(ErrorHandlerService);
  private notifications = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    this.errorHandler.getCurrentError().subscribe((error) => {
      this.errorMessage = error;
      this.cdr.markForCheck();
    });
  }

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
    return this.loginForm.dirty && !this.loading && !this.loginSuccessful;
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
    this.cdr.markForCheck();

    const credentials: LoginCredentials = this.loginForm.value;

    const authRequest = this.isRegisterMode
      ? this.loginService.register(credentials)
      : this.loginService.login(credentials);

    authRequest.subscribe({
      next: (response) => {
        console.log('Authentication successful:', response);
        this.loading = false;
        this.loginSuccessful = true;
        this.notifications.success(
          this.isRegisterMode ? 'Account created successfully.' : 'Welcome back.'
        );
        this.cdr.markForCheck();
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (error) => {
        console.error('Login error:', error);
        this.loading = false;
        this.cdr.markForCheck();
        const errorMessage = this.errorHandler.handleApiError(error);
        this.errorHandler.setError(errorMessage);
      },
    });
  }

  toggleMode(): void {
    this.isRegisterMode = !this.isRegisterMode;
    this.submitted = false;
    this.errorHandler.clearError();
    this.cdr.markForCheck();
  }

  clearError() {
    this.errorHandler.clearError();
    this.cdr.markForCheck();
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
