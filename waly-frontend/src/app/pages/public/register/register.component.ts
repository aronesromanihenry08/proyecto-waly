import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, NgZone, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { ThemeService } from '../../../services/theme.service';
import { ThemeToggleComponent } from '../../../shared/components/theme-toggle/theme-toggle.component';
import { environment } from '../../../../environments/environment';

declare global {
  interface Window {
    google?: any;
  }
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  templateUrl: './register.component.html'
})
export class Register implements AfterViewInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private ngZone = inject(NgZone);
  private viewReady = false;

  isSubmitting = false;
  isGoogleSubmitting = false;
  errorMessage = '';
  showPassword = false;

  isRegistered = false;

  registerForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern('^[0-9]+$'), Validators.minLength(7), Validators.maxLength(15)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', [Validators.required]],
  }, { validators: this.passwordMatchValidator });

  constructor() {
    effect(() => {
      const isDark = this.themeService.isDarkMode();
      if (this.viewReady && !this.isRegistered) {
        this.initializeGoogleButton(isDark);
      }
    });
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirm = control.get('password_confirmation')?.value;
    if (password !== confirm) {
      control.get('password_confirmation')?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.viewReady = true;
      this.initializeGoogleButton(this.themeService.isDarkMode());
    }, 300);
  }

  private initializeGoogleButton(isDark: boolean = false): void {
    const google = window.google;
    const googleButtonElement = document.getElementById('googleRegisterButton');

    if (!googleButtonElement || !google || !environment.googleClientId) {
      return;
    }

    googleButtonElement.innerHTML = '';

    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (response: { credential?: string }) => {
        this.handleGoogleCredential(response?.credential);
      }
    });

    google.accounts.id.renderButton(googleButtonElement, {
      theme: isDark ? 'filled_black' : 'outline',
      size: 'large',
      shape: 'pill',
      text: 'signup_with',
      width: 360
    });
  }

  private handleGoogleCredential(credential?: string): void {
    if (!credential || this.isGoogleSubmitting) {
      return;
    }

    this.errorMessage = '';
    this.isGoogleSubmitting = true;

    this.authService.loginWithGoogle({ credential })
      .pipe(finalize(() => {
        this.isGoogleSubmitting = false;
      }))
      .subscribe({
        next: () => {
          this.ngZone.run(() => {
            this.router.navigateByUrl('/');
          });
        },
        error: (error) => {
          this.errorMessage =
            error?.error?.message ||
            'No se pudo continuar con Google.';
        }
      });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  // 🔥 ÚNICO onSubmit CORRECTO
  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.isSubmitting = true;

    const formValue = this.registerForm.getRawValue();

    this.authService.register({
      name: formValue.fullName,
      email: formValue.email,
      phone: formValue.phone,
      password: formValue.password,
      password_confirmation: formValue.password_confirmation
    })
    .pipe(finalize(() => {
      this.isSubmitting = false;
    }))
    .subscribe({
      next: () => {
        this.isRegistered = true;
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message ||
          'No se pudo registrar. Intenta nuevamente.';
      }
    });
  }

  // 🔥 getters FUERA del onSubmit
  get fullName() {
    return this.registerForm.controls.fullName;
  }

  get email() {
    return this.registerForm.controls.email;
  }

  get phone() {
    return this.registerForm.controls.phone;
  }

  get password() {
    return this.registerForm.controls.password;
  }

  get password_confirmation() {
    return this.registerForm.controls.password_confirmation;
  }
}