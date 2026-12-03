import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Sale } from '../../../models/sale.model';
import { Product } from '../../../models/product.model';
import { SaleService } from '../../../services/sale.service';
import { ProductService } from '../../../services/product.service';

interface DraftSaleItem {
  product_id: number | null;
  quantity: number;
}

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.component.html'
})
export class OrdersComponent implements OnInit {
  private readonly saleService = inject(SaleService);
  private readonly productService = inject(ProductService);

  sales: Sale[] = [];
  products: Product[] = [];

  isLoading = false;
  isSubmitting = false;
  searchTerm = '';

  selectedSale: Sale | null = null;
  isCreateModalOpen = false;
  draftItems: DraftSaleItem[] = [{ product_id: null, quantity: 1 }];

  successMessage = '';
  errorMessage = '';

  ngOnInit(): void {
    this.loadSales();
    this.loadProducts();
  }

  loadSales(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.saleService.getSales(true).subscribe({
      next: (sales) => {
        this.sales = sales;
        this.isLoading = false;
      },
      error: (err: Error) => {
        this.errorMessage = err.message || 'No se pudieron cargar los pedidos.';
        this.isLoading = false;
      }
    });
  }

  loadProducts(): void {
    this.productService.getProducts(false).subscribe({
      next: (products) => {
        this.products = products.filter((p) => p.is_active && p.stock > 0);
      }
    });
  }

  get filteredSales(): Sale[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.sales;

    return this.sales.filter((sale) => {
      const idMatch = `#${sale.id}`.includes(q) || String(sale.id).includes(q);
      const userMatch =
        (sale.user?.name || '').toLowerCase().includes(q) ||
        (sale.user?.email || '').toLowerCase().includes(q);
      const productMatch = (sale.details ?? []).some((d) =>
        (d.product_name || '').toLowerCase().includes(q)
      );
      return idMatch || userMatch || productMatch;
    });
  }

  get totalRevenue(): number {
    return this.sales.reduce((acc, s) => acc + Number(s.total_amount || 0), 0);
  }

  get averageTicket(): number {
    return this.sales.length > 0 ? this.totalRevenue / this.sales.length : 0;
  }

  getItemsCount(sale: Sale): number {
    return (sale.details ?? []).reduce((acc, d) => acc + Number(d.quantity || 0), 0);
  }

  openDetailModal(sale: Sale): void {
    this.selectedSale = sale;
  }

  closeDetailModal(): void {
    this.selectedSale = null;
  }

  openCreateModal(): void {
    this.errorMessage = '';
    this.draftItems = [{ product_id: null, quantity: 1 }];
    this.isCreateModalOpen = true;
    this.loadProducts();
  }

  closeCreateModal(): void {
    this.isCreateModalOpen = false;
  }

  addDraftLine(): void {
    this.draftItems.push({ product_id: null, quantity: 1 });
  }

  removeDraftLine(index: number): void {
    if (this.draftItems.length > 1) {
      this.draftItems.splice(index, 1);
    }
  }

  getDraftTotal(): number {
    return this.draftItems.reduce((sum, item) => {
      const prod = this.products.find((p) => p.id === Number(item.product_id));
      if (!prod || !item.quantity || item.quantity < 1) return sum;
      return sum + Number(prod.price) * Number(item.quantity);
    }, 0);
  }

  submitManualSale(): void {
    const validDetails = this.draftItems
      .filter((i) => i.product_id !== null && i.quantity >= 1)
      .map((i) => ({
        product_id: Number(i.product_id),
        quantity: Number(i.quantity)
      }));

    if (validDetails.length === 0) {
      this.errorMessage = 'Selecciona al menos un producto y cantidad válida.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    this.saleService.createSale({ details: validDetails }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.isCreateModalOpen = false;
        this.showSuccess('Pedido registrado correctamente y stock actualizado.');
        this.loadSales();
        this.loadProducts();
      },
      error: (err: Error) => {
        this.isSubmitting = false;
        this.errorMessage = err.message;
      }
    });
  }

  deleteOrder(sale: Sale): void {
    if (!confirm(`¿Seguro que deseas anular el pedido #${sale.id}? El stock será devuelto automáticamente.`)) {
      return;
    }

    this.saleService.deleteSale(sale.id).subscribe({
      next: () => {
        if (this.selectedSale?.id === sale.id) {
          this.selectedSale = null;
        }
        this.showSuccess(`Pedido #${sale.id} anulado y stock repuesto.`);
        this.loadSales();
        this.loadProducts();
      },
      error: (err: Error) => {
        this.errorMessage = err.message;
      }
    });
  }

  private showSuccess(msg: string): void {
    this.successMessage = msg;
    setTimeout(() => {
      if (this.successMessage === msg) {
        this.successMessage = '';
      }
    }, 3500);
  }
}
