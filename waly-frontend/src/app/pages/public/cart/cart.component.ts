import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CartItem, CartService } from '../../../services/cart.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class Cart {
  private readonly cartService = inject(CartService);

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

  trackByItemId(index: number, item: CartItem): number {
    return item.id;
  }
}