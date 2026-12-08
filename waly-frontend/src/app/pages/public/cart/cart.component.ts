import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartItem, CartService } from '../../../services/cart.service';
import { SaleService } from '../../../services/sale.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class Cart {
  private readonly cartService = inject(CartService);
  private readonly saleService = inject(SaleService);
  private readonly authService = inject(AuthService);

  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  deliveryMode: 'Recojo en local' | 'Delivery' = 'Delivery';
  customerNote = '';

  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  get currentUserName(): string {
    return this.authService.getUser()?.name || '';
  }

  get items(): CartItem[] {
    return this.cartService.getItems();
  }

  get totalItems(): number {
    return this.cartService.getTotalItems();
  }

  get totalPrice(): number {
    return this.cartService.getTotalPrice();
  }

  increaseQuantity(id: number): void {
    this.cartService.increaseQuantity(id);
  }

  decreaseQuantity(id: number): void {
    this.cartService.decreaseQuantity(id);
  }

  removeItem(id: number): void {
    this.cartService.removeItem(id);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }

  orderViaWhatsApp(): void {
    if (this.items.length === 0) return;

    const lines: string[] = [
      'Hola *Bio Waly*, quiero realizar el siguiente pedido:',
      ''
    ];

    for (const item of this.items) {
      const sub = (item.precio * item.cantidad).toFixed(2);
      lines.push(`• ${item.cantidad}x ${item.nombre} — S/ ${sub}`);
    }

    lines.push('');
    lines.push(`*Total:* S/ ${this.totalPrice.toFixed(2)}`);
    lines.push(`*Modalidad:* ${this.deliveryMode}`);

    if (this.currentUserName) {
      lines.push(`*Cliente:* ${this.currentUserName}`);
    }
    if (this.customerNote.trim()) {
      lines.push(`*Nota / Dirección:* ${this.customerNote.trim()}`);
    }

    const url = `https://wa.me/51993415947?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  checkout(): void {
    if (this.items.length === 0 || this.isSubmitting || !this.isAuthenticated) return;

    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const details = this.items.map((item) => ({
      product_id: item.id,
      quantity: item.cantidad
    }));

    this.saleService.createSale({ details }).subscribe({
      next: (sale) => {
        this.isSubmitting = false;
        this.cartService.clearCart();
        this.successMessage = `¡Pedido #${sale.id} registrado con éxito! Gracias por tu compra en Bio Waly.`;
      },
      error: (err: Error) => {
        this.isSubmitting = false;
        this.errorMessage = err.message || 'No se pudo procesar tu pedido.';
      }
    });
  }

  trackByItemId(index: number, item: CartItem): number {
    return item.id;
  }
}
