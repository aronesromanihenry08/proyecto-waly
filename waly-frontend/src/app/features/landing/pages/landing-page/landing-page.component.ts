import { Component } from '@angular/core';
// Subimos 4 niveles en las carpetas para encontrar tu componente Hero
import { HeroComponent } from '../../../../components/hero/hero.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  // ¡AQUÍ ESTÁ LA MAGIA! Le presentamos el HeroComponent a esta vista
  imports: [HeroComponent], 
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.css',
})
export class LandingPage {

}