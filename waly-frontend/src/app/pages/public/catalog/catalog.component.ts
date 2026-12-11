import { Component, DestroyRef, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';

import { ProductService } from '../../../services/product.service';
import { CategoryService } from '../../../services/category.service';
import { CartItem, CartService } from '../../../services/cart.service';
import { Product } from '../../../models/product.model';
import { BusinessLine, Category } from '../../../models/category.model';
import { environment } from '../../../../environments/environment';

export type CatalogLineFilter = 'todos' | BusinessLine;

export interface VerticalTabOption {
  key: CatalogLineFilter;
  label: string;
  shortDesc: string;
}

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './catalog.component.html',
  styleUrl: './catalog.component.css'
})
export class CatalogComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly cartService = inject(CartService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly storageBaseUrl = environment.storageUrl ?? 'http://localhost:8000/storage';
  readonly fallbackImage = 'assets/images/waly-logo.png';
  readonly whatsappReserveUrl =
    'https://wa.me/51993415947?text=' +
    encodeURIComponent('Hola Bio Waly, quisiera consultar disponibilidad / reservar una visita al Recreo Vivencial.');
  readonly whatsappConsultUrl =
    'https://wa.me/51993415947?text=' +
    encodeURIComponent('Hola Bio Waly, quisiera consultar la carta y productos disponibles hoy.');

  readonly skeletonSlots = [1, 2, 3, 4, 5, 6, 7, 8];

  readonly verticalTabs: VerticalTabOption[] = [
    { key: 'todos', label: 'Todo el Menú', shortDesc: 'Todas nuestras líneas' },
    { key: 'emoliente', label: 'Emolientes Waly', shortDesc: 'Bebidas frutadas y tradicionales' },
    { key: 'recreo', label: 'Recreo Vivencial', shortDesc: 'Truchas frescas y platos criollos' },
    { key: 'naturales', label: 'Productos Naturales', shortDesc: 'Bienestar y despensa natural' }
  ];

  isLoading = true;
  errorMessage = '';

  products: Product[] = [];
  allCategories: Category[] = [];
  cartQuantities = new Map<number, number>();

  selectedLine: CatalogLineFilter = 'todos';
  selectedCategoryId: number | null = null;
  searchTerm = '';

  quickViewProduct: Product | null = null;
  quickViewQuantity = 1;

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.quickViewProduct) {
      this.closeQuickView();
    }
  }

  openQuickView(product: Product): void {
    this.quickViewProduct = product;
    this.quickViewQuantity = 1;
  }

  closeQuickView(): void {
    this.quickViewProduct = null;
    this.quickViewQuantity = 1;
  }

  incrementQuickViewQty(): void {
    if (!this.quickViewProduct) return;
    if (this.quickViewQuantity < this.quickViewProduct.stock) {
      this.quickViewQuantity++;
    }
  }

  decrementQuickViewQty(): void {
    if (this.quickViewQuantity > 1) {
      this.quickViewQuantity--;
    }
  }

  addQuickViewToCart(): void {
    if (!this.quickViewProduct || this.quickViewProduct.stock <= 0) return;

    const product = this.quickViewProduct;
    for (let i = 0; i < this.quickViewQuantity; i++) {
      this.cartService.addToCart({
        id: product.id,
        nombre: product.name,
        precio: Number(product.price),
        imagen: this.getImageUrl(product.image)
      });
    }
    this.closeQuickView();
  }

  getLineDisplayLabel(product: Product): string {
    const line = this.getCategoryLine(product.category_id);
    switch (line) {
      case 'emoliente':
        return 'Emolientes Waly';
      case 'recreo':
        return 'Recreo Vivencial';
      default:
        return 'Productos Naturales';
    }
  }

  getQuickViewWhatsAppUrl(product: Product): string {
    const total = (Number(product.price) * this.quickViewQuantity).toFixed(2);
    const text = `Hola Bio Waly, quiero pedir ${this.quickViewQuantity}x *${product.name}* (S/ ${total}).`;
    return `https://wa.me/51993415947?text=${encodeURIComponent(text)}`;
  }

  ngOnInit(): void {
    this.cartService.items$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((items: CartItem[]) => {
        const nextMap = new Map<number, number>();
        for (const item of items) {
          nextMap.set(item.id, item.cantidad);
        }
        this.cartQuantities = nextMap;
      });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const linea = params.get('linea') as CatalogLineFilter | null;
        if (linea && ['todos', 'emoliente', 'recreo', 'naturales'].includes(linea)) {
          if (this.selectedLine !== linea) {
            this.selectedLine = linea;
            this.selectedCategoryId = null;
          }
        }
      });

    this.loadCatalogData();
  }

  loadCatalogData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      categories: this.categoryService.getCategories(),
      products: this.productService.getProducts()
    }).subscribe({
      next: ({ categories, products }) => {
        this.allCategories = categories;
        this.products = products;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'No pudimos cargar el menú en este momento. Verifica tu conexión e inténtalo nuevamente.';
        this.isLoading = false;
      }
    });
  }

  private getCategoryLine(categoryId: number | null | undefined): BusinessLine {
    if (!categoryId) return 'naturales';
    const found = this.allCategories.find((c) => c.id === Number(categoryId));
    return found?.business_line || 'naturales';
  }

  getCategoryName(product: Product): string {
    if (product.category?.name) return product.category.name;
    const found = this.allCategories.find((c) => c.id === Number(product.category_id));
    return found?.name || 'Bio Waly';
  }

  get visibleSubcategories(): Category[] {
    if (this.selectedLine === 'todos') {
      return this.allCategories;
    }
    return this.allCategories.filter((c) => (c.business_line || 'naturales') === this.selectedLine);
  }

  get filteredProducts(): Product[] {
    const query = this.searchTerm.trim().toLowerCase();

    return this.products.filter((product) => {
      if (this.selectedLine !== 'todos') {
        const prodLine = this.getCategoryLine(product.category_id);
        if (prodLine !== this.selectedLine) return false;
      }

      if (this.selectedCategoryId !== null && Number(product.category_id) !== this.selectedCategoryId) {
        return false;
      }

      if (query) {
        const nameMatch = product.name.toLowerCase().includes(query);
        const descMatch = (product.description || '').toLowerCase().includes(query);
        const catMatch = this.getCategoryName(product).toLowerCase().includes(query);
        if (!nameMatch && !descMatch && !catMatch) return false;
      }

      return true;
    });
  }

  get hasActiveFilters(): boolean {
    return this.selectedLine !== 'todos' || this.selectedCategoryId !== null || this.searchTerm.trim().length > 0;
  }

  selectLine(line: CatalogLineFilter): void {
    this.selectedLine = line;
    this.selectedCategoryId = null;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { linea: line === 'todos' ? null : line },
      queryParamsHandling: 'merge'
    });
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId = categoryId;
  }

  clearSearch(): void {
    this.searchTerm = '';
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedCategoryId = null;
    this.selectLine('todos');
  }

  getCartQuantity(productId: number): number {
    return this.cartQuantities.get(productId) ?? 0;
  }

  addToCart(event: Event, product: Product): void {
    event.stopPropagation();
    event.preventDefault();
    if (product.stock <= 0) return;

    this.cartService.addToCart({
      id: product.id,
      nombre: product.name,
      precio: Number(product.price),
      imagen: this.getImageUrl(product.image)
    });
  }

  increaseQty(event: Event, product: Product): void {
    event.stopPropagation();
    event.preventDefault();
    const current = this.getCartQuantity(product.id);
    if (current >= product.stock) return;
    this.cartService.increaseQuantity(product.id);
  }

  decreaseQty(event: Event, product: Product): void {
    event.stopPropagation();
    event.preventDefault();
    this.cartService.decreaseQuantity(product.id);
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
    if (!img.src.endsWith('waly-logo.png')) {
      img.src = this.fallbackImage;
    }
  }
}
