// src/app/pages/public/catalog/catalog.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ProductService } from '../../../services/product.service';
import { CategoryService } from '../../../services/category.service';
import { Product } from '../../../models/product.model';
import { Category } from '../../../models/category.model';
import { environment } from '../../../../environments/environment';

interface CatalogCategoryOption {
  id: number | null;
  name: string;
}

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe],
  templateUrl: './catalog.component.html',
  styleUrl: './catalog.component.css'
})
export class CatalogComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);

  readonly storageBaseUrl = environment.storageUrl ?? 'http://localhost:8000/storage';
  readonly fallbackImage = 'https://cdn-icons-png.flaticon.com/512/3052/3052734.png';

  isLoading = true;
  errorMessage = '';

  products: Product[] = [];
  categories: CatalogCategoryOption[] = [
    { id: null, name: 'Todas' }
  ];

  selectedCategoryId: number | null = null;

  get filteredProducts(): Product[] {
    if (this.selectedCategoryId === null) {
      return this.products;
    }

    return this.products.filter(
      (product) => Number(product.category_id) === this.selectedCategoryId
    );
  }

  ngOnInit(): void {
    this.loadCatalogData();
  }

  private loadCatalogData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      categories: this.categoryService.getCategories(),
      products: this.productService.getProducts()
    }).subscribe({
      next: ({ categories, products }) => {
        this.categories = [
          { id: null, name: 'Todas' },
          ...categories.map((category: Category) => ({
            id: category.id,
            name: category.name
          }))
        ];

        this.products = products;
        this.isLoading = false;
      },
      error: (error: Error) => {
        this.errorMessage = error?.message || 'Hubo un problema al cargar el catálogo.';
        this.isLoading = false;
        console.error('Error al cargar catálogo:', error);
      }
    });
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId = categoryId;
  }

  isCategorySelected(categoryId: number | null): boolean {
    return this.selectedCategoryId === categoryId;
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