import { Injectable, effect, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'waly_theme_preference';
  
  // Theme state signal (modo claro predeterminado para e-commerce gastronómico)
  themeMode = signal<ThemeMode>('light');
  
  // Computed dark mode state
  isDarkMode = signal<boolean>(false);

  constructor() {
    this.initializeTheme();
    
    // Listen for OS theme changes if on system mode
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (this.themeMode() === 'system') {
        this.applyTheme(e.matches);
      }
    });
    
    // Effect to persist preference
    effect(() => {
      localStorage.setItem(this.THEME_KEY, this.themeMode());
      this.updateTheme();
    });
  }

  setTheme(mode: ThemeMode): void {
    this.themeMode.set(mode);
  }

  private initializeTheme(): void {
    const savedTheme = localStorage.getItem(this.THEME_KEY) as ThemeMode;
    if (savedTheme && ['light', 'dark'].includes(savedTheme)) {
      this.themeMode.set(savedTheme);
    } else {
      this.themeMode.set('light');
    }
  }

  private updateTheme(): void {
    const mode = this.themeMode();
    if (mode === 'dark') {
      this.applyTheme(true);
    } else if (mode === 'light') {
      this.applyTheme(false);
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.applyTheme(prefersDark);
    }
  }

  private applyTheme(isDark: boolean): void {
    this.isDarkMode.set(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
}
