import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// 👇 AQUÍ ESTÁ LA CLAVE: Importamos el Header y Footer desde el mismo nivel
import { HeaderComponent } from '../../components/header/header.component'; 
import { FooterComponent } from '../../components/footer/footer.component';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './public-layout.component.html'
})
export class PublicLayoutComponent {}