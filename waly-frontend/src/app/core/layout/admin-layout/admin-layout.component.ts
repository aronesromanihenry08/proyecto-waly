import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
// Importa tu AuthService si lo tienes, si te marca error aquí, coméntalo por ahora
import { AuthService } from '../../../services/auth.service'; 
import { ThemeService, ThemeMode } from '../../../services/theme.service';
import { ThemeToggleComponent } from '../../../shared/components/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ThemeToggleComponent],
  templateUrl: './admin-layout.component.html'
})
export class AdminLayoutComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  // Datos simulados del usuario logueado
  userName = 'Henry Arones';
  userRole = 'ADMIN';

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}