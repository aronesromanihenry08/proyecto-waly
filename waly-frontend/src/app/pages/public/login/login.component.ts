import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, NgZone, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  templateUrl: './login.component.html'
})
export class Login implements AfterViewInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private router = inject(Router);
  private ngZone = inject(NgZone);
  private viewReady = false;

  isSubmitting = false;
  isGoogleSubmitting = false;
  errorMessage = '';
  showPassword = false;

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor() {
    effect(() => {
      const isDark = this.themeService.isDarkMode();
      if (this.viewReady) {
        this.initializeGoogleButton(isDark);
      }
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.viewReady = true;
      this.initializeGoogleButton(this.themeService.isDarkMode());
    }, 300);
  }

  private initializeGoogleButton(isDark: boolean = false): void {
    const google = window.google;
    const googleButtonElement = document.getElementById('googleButton');

    if (!googleButtonElement) {
      this.errorMessage = 'No se encontró el contenedor del botón de Google.';
      return;
    }

    if (!google) {
      this.errorMessage = 'Google Identity Services no cargó. Revisa src/index.html.';
      return;
    }

    if (!environment.googleClientId) {
      this.errorMessage = 'Falta configurar googleClientId en environment.ts.';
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
      text: 'continue_with',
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
      .pipe(
        finalize(() => {
          this.isGoogleSubmitting = false;
        })
      )
      .subscribe({
        next: () => {
          this.ngZone.run(() => {
            this.router.navigateByUrl('/');
          });
        },
        error: (error) => {
          this.errorMessage =
            error?.error?.message ||
            'No se pudo iniciar sesión con Google.';
        }
      });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.isSubmitting = true;

    this.authService.login(this.loginForm.getRawValue())
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
        })
      )
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/');
        },
        error: (error) => {
          this.errorMessage =
            error?.error?.message ||
            'No se pudo iniciar sesión. Verifica tus credenciales.';
        }
      });
  }

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }
}