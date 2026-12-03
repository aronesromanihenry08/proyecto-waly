import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartItem, CartService } from '../../../services/cart.service';
import { SaleService } from '../../../services/sale.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class Cart {
  private readonly cartService = inject(CartService);
  private readonly saleService = inject(SaleService);

  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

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

  checkout(): void {
    if (this.items.length === 0 || this.isSubmitting) return;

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
