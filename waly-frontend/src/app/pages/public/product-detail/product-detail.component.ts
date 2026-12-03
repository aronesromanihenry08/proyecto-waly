import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductService } from '../../../services/product.service';
import { CartService } from '../../../services/cart.service';
import { Product } from '../../../models/product.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, RouterLink],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css',
})
export class ProductDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);

  product: Product | null = null;
  isLoading = true;
  errorMessage = '';
  addedToCart = false;

  readonly storageBaseUrl = environment.storageUrl ?? 'http://localhost:8000/storage';
  readonly fallbackImage = 'https://cdn-icons-png.flaticon.com/512/3052/3052734.png';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.queryParamMap.get('id'));

    if (!id) {
      this.errorMessage = 'Producto no encontrado.';
      this.isLoading = false;
      return;
    }

    this.loadProduct(id);
  }

  loadProduct(id: number): void {
    this.productService.getProductById(id).subscribe({
      next: (product) => {
        this.product = product;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.message || 'No se pudo cargar el producto.';
        this.isLoading = false;
      }
    });
  }

  addToCart(): void {
    if (!this.product) return;

    this.cartService.addToCart({
      id: this.product.id,
      nombre: this.product.name,
      precio: Number(this.product.price),
      imagen: this.getImageUrl(this.product.image)
    });

    this.addedToCart = true;
    setTimeout(() => {
      this.addedToCart = false;
    }, 2500);
  }

  getImageUrl(path: string | null | undefined): string {
    if (!path) {
      return this.fallbackImage;
    }

    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    return `${this.storageBaseUrl}/${path}`;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = this.fallbackImage;
  }
}
