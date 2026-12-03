import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface CartItem {
  id: number;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly storageKey = 'waly_cart';

  private readonly itemsSubject = new BehaviorSubject<CartItem[]>(this.getCartFromStorage());
  readonly items$ = this.itemsSubject.asObservable();

  private getCartFromStorage(): CartItem[] {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (!data) {
        return [];
      }

      const parsedData = JSON.parse(data) as CartItem[];

      return Array.isArray(parsedData)
        ? parsedData.filter(item => item.id && item.cantidad > 0)
        : [];
    } catch {
      return [];
    }
  }

  private saveCart(items: CartItem[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(items));
    this.itemsSubject.next(items);
  }

  getItems(): CartItem[] {
    return this.itemsSubject.value;
  }

  addToCart(producto: Omit<CartItem, 'cantidad'>): void {
    const items = this.getItems();
    const existingItem = items.find(item => item.id === producto.id);

    let updatedItems: CartItem[];

    if (existingItem) {
      updatedItems = items.map(item =>
        item.id === producto.id
          ? { ...item, cantidad: item.cantidad + 1 }
          : item
      );
    } else {
      updatedItems = [...items, { ...producto, cantidad: 1 }];
    }

    this.saveCart(updatedItems);
  }

  increaseQuantity(id: number): void {
    const updatedItems = this.getItems().map(item =>
      item.id === id
        ? { ...item, cantidad: item.cantidad + 1 }
        : item
    );

    this.saveCart(updatedItems);
  }

  decreaseQuantity(id: number): void {
    const updatedItems = this.getItems()
      .map(item =>
        item.id === id
          ? { ...item, cantidad: item.cantidad - 1 }
          : item
      )
      .filter(item => item.cantidad > 0);

    this.saveCart(updatedItems);
  }

  removeItem(id: number): void {
    const updatedItems = this.getItems().filter(item => item.id !== id);
    this.saveCart(updatedItems);
  }

  clearCart(): void {
    this.saveCart([]);
  }

  getTotalItems(): number {
    return this.getItems().reduce((total, item) => total + item.cantidad, 0);
  }

  getTotalPrice(): number {
    return this.getItems().reduce((total, item) => total + (item.precio * item.cantidad), 0);
  }
}