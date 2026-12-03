import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';

import { ProductService } from '../../../services/product.service';
import { CategoryService } from '../../../services/category.service';
import { UserService } from '../../../services/user.service';
import { SaleService } from '../../../services/sale.service';
import { Product } from '../../../models/product.model';
import { Category } from '../../../models/category.model';
import { User } from '../../../models/user.model';
import { Sale } from '../../../models/sale.model';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly userService = inject(UserService);
  private readonly saleService = inject(SaleService);

  isLoading = true;
  products: Product[] = [];
  categories: Category[] = [];
  users: User[] = [];
  sales: Sale[] = [];

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.isLoading = true;

    forkJoin({
      products: this.productService.getProducts(true).pipe(catchError(() => of([]))),
      categories: this.categoryService.getCategories(true).pipe(catchError(() => of([]))),
      usersResp: this.userService.getUsers().pipe(catchError(() => of({ data: [], total: 0 }))),
      sales: this.saleService.getSales(true).pipe(catchError(() => of([])))
    }).subscribe(({ products, categories, usersResp, sales }) => {
      this.products = products;
      this.categories = categories;
      this.users = usersResp.data ?? [];
      this.sales = sales;
      this.isLoading = false;
    });
  }

  get totalRevenue(): number {
    return this.sales.reduce((acc, s) => acc + Number(s.total_amount || 0), 0);
  }

  get activeProductsCount(): number {
    return this.products.filter((p) => p.is_active).length;
  }

  get lowStockProducts(): Product[] {
    return this.products.filter((p) => p.is_active && p.stock <= 5);
  }

  get recentSales(): Sale[] {
    return this.sales.slice(0, 5);
  }

  getItemsCount(sale: Sale): number {
    return (sale.details ?? []).reduce((acc, d) => acc + Number(d.quantity || 0), 0);
  }
}
