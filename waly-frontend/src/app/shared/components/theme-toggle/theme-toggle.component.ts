import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService, ThemeMode } from '../../../services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button 
      (click)="toggleTheme()"
      class="relative flex items-center w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-waly-green focus:ring-offset-2"
      [ngClass]="isDark() ? 'bg-gray-700' : 'bg-gray-200'"
      aria-label="Toggle Theme"
    >
      <!-- Sliding Circle -->
      <div 
        class="absolute left-1 w-5 h-5 bg-white rounded-full flex items-center justify-center transition-transform duration-300 ease-in-out shadow-sm"
        [ngClass]="isDark() ? 'translate-x-7' : 'translate-x-0'"
      >
        <!-- Sun Icon -->
        <svg 
          *ngIf="!isDark()" 
          xmlns="http://www.w3.org/2000/svg" 
          class="h-3 w-3 text-yellow-500" 
          viewBox="0 0 20 20" 
          fill="currentColor"
        >
          <path fill-rule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4.22 4.22a1 1 0 011.415 0l.707.707a1 1 0 01-1.414 1.414l-.707-.707a1 1 0 010-1.414zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zm-4.22 4.22a1 1 0 010 1.415l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.415 0zM10 16a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zm-4.22-4.22a1 1 0 01-1.415 0l-.707-.707a1 1 0 011.414-1.414l.707.707a1 1 0 010 1.415zM4 10a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm4.22-4.22a1 1 0 010-1.415l.707-.707a1 1 0 011.414 1.414l-.707.707a1 1 0 01-1.415 0zM10 5a5 5 0 100 10 5 5 0 000-10z" clip-rule="evenodd" />
        </svg>

        <!-- Moon Icon -->
        <svg 
          *ngIf="isDark()" 
          xmlns="http://www.w3.org/2000/svg" 
          class="h-3 w-3 text-gray-800" 
          viewBox="0 0 20 20" 
          fill="currentColor"
        >
          <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
        </svg>
      </div>
    </button>
  `
})
export class ThemeToggleComponent {
  themeService = inject(ThemeService);

  isDark(): boolean {
    return this.themeService.isDarkMode();
  }

  toggleTheme(): void {
    const newMode: ThemeMode = this.isDark() ? 'light' : 'dark';
    this.themeService.setTheme(newMode);
  }
}
