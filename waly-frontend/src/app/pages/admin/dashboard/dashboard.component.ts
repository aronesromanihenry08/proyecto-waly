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

export type DashboardPeriod = 'today' | '7d' | '30d' | 'all';
export type ChartMetric = 'revenue' | 'orders';

export interface ChartBucket {
  label: string;
  sublabel: string;
  revenue: number;
  orders: number;
  heightPercent: number;
}

export interface TopProductStat {
  name: string;
  quantity: number;
  revenue: number;
  sharePercent: number;
}

export interface SmartAlert {
  type: 'critical' | 'warning' | 'info';
  badge: string;
  title: string;
  detail: string;
  link: string;
}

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

  selectedPeriod: DashboardPeriod = '30d';
  chartMetric: ChartMetric = 'revenue';

  readonly periodOptions: { key: DashboardPeriod; label: string }[] = [
    { key: 'today', label: 'Hoy' },
    { key: '7d', label: '7 días' },
    { key: '30d', label: '30 días' },
    { key: 'all', label: 'Todo' }
  ];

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

  setPeriod(period: DashboardPeriod): void {
    this.selectedPeriod = period;
  }

  setChartMetric(metric: ChartMetric): void {
    this.chartMetric = metric;
  }

  private getPeriodBounds(period: DashboardPeriod): { start: Date; prevStart: Date; prevEnd: Date } | null {
    const now = new Date();

    if (period === 'all') {
      return null;
    }

    if (period === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const prevStart = new Date(start);
      prevStart.setDate(prevStart.getDate() - 1);
      return { start, prevStart, prevEnd: start };
    }

    const days = period === '7d' ? 7 : 30;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - days);

    return { start, prevStart, prevEnd: start };
  }

  get filteredSales(): Sale[] {
    const bounds = this.getPeriodBounds(this.selectedPeriod);
    if (!bounds) return this.sales;

    return this.sales.filter((s) => {
      const d = new Date(s.created_at);
      return d >= bounds.start;
    });
  }

  private get previousPeriodSales(): Sale[] {
    const bounds = this.getPeriodBounds(this.selectedPeriod);
    if (!bounds) return [];

    return this.sales.filter((s) => {
      const d = new Date(s.created_at);
      return d >= bounds.prevStart && d < bounds.prevEnd;
    });
  }

  get comparisonLabel(): string {
    switch (this.selectedPeriod) {
      case 'today':
        return 'vs ayer';
      case '7d':
        return 'vs 7 días previos';
      case '30d':
        return 'vs 30 días previos';
      default:
        return 'histórico acumulado';
    }
  }

  private computeDelta(current: number, previous: number): number | null {
    if (this.selectedPeriod === 'all') return null;
    if (previous === 0) {
      return current > 0 ? 100 : 0;
    }
    return ((current - previous) / previous) * 100;
  }

  get periodRevenue(): number {
    return this.filteredSales.reduce((acc, s) => acc + Number(s.total_amount || 0), 0);
  }

  get revenueDelta(): number | null {
    const prev = this.previousPeriodSales.reduce((acc, s) => acc + Number(s.total_amount || 0), 0);
    return this.computeDelta(this.periodRevenue, prev);
  }

  get periodOrdersCount(): number {
    return this.filteredSales.length;
  }

  get ordersDelta(): number | null {
    return this.computeDelta(this.periodOrdersCount, this.previousPeriodSales.length);
  }

  get averageTicket(): number {
    return this.periodOrdersCount > 0 ? this.periodRevenue / this.periodOrdersCount : 0;
  }

  get periodUnitsSold(): number {
    return this.filteredSales.reduce((acc, s) => acc + this.getItemsCount(s), 0);
  }

  get activeProductsCount(): number {
    return this.products.filter((p) => p.is_active).length;
  }

  get chartBuckets(): ChartBucket[] {
    const now = new Date();
    const raw: { label: string; sublabel: string; revenue: number; orders: number }[] = [];

    if (this.selectedPeriod === 'today') {
      for (let h = 0; h < 24; h += 4) {
        const slotStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0, 0, 0);
        const slotEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h + 4, 0, 0, 0);
        const inSlot = this.filteredSales.filter((s) => {
          const d = new Date(s.created_at);
          return d >= slotStart && d < slotEnd;
        });
        raw.push({
          label: `${String(h).padStart(2, '0')}h`,
          sublabel: `${String(h).padStart(2, '0')}:00 - ${String(h + 3).padStart(2, '0')}:59`,
          revenue: inSlot.reduce((a, s) => a + Number(s.total_amount || 0), 0),
          orders: inSlot.length
        });
      }
    } else if (this.selectedPeriod === '7d') {
      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
      for (let i = 6; i >= 0; i--) {
        const dStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0, 0);
        const dEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1, 0, 0, 0, 0);
        const inDay = this.filteredSales.filter((s) => {
          const d = new Date(s.created_at);
          return d >= dStart && d < dEnd;
        });
        raw.push({
          label: dayNames[dStart.getDay()],
          sublabel: `${String(dStart.getDate()).padStart(2, '0')}/${String(dStart.getMonth() + 1).padStart(2, '0')}`,
          revenue: inDay.reduce((a, s) => a + Number(s.total_amount || 0), 0),
          orders: inDay.length
        });
      }
    } else if (this.selectedPeriod === '30d') {
      // 10 bloques de 3 días para lectura limpia
      for (let b = 9; b >= 0; b--) {
        const endOffset = b * 3;
        const startOffset = endOffset + 2;
        const bStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - startOffset, 0, 0, 0, 0);
        const bEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - endOffset + 1, 0, 0, 0, 0);
        const inBlock = this.filteredSales.filter((s) => {
          const d = new Date(s.created_at);
          return d >= bStart && d < bEnd;
        });
        const lbl = `${String(bStart.getDate()).padStart(2, '0')}/${String(bStart.getMonth() + 1).padStart(2, '0')}`;
        raw.push({
          label: lbl,
          sublabel: `${lbl} (${3}d)`,
          revenue: inBlock.reduce((a, s) => a + Number(s.total_amount || 0), 0),
          orders: inBlock.length
        });
      }
    } else {
      const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      for (let m = 5; m >= 0; m--) {
        const mStart = new Date(now.getFullYear(), now.getMonth() - m, 1, 0, 0, 0, 0);
        const mEnd = new Date(now.getFullYear(), now.getMonth() - m + 1, 1, 0, 0, 0, 0);
        const inMonth = this.sales.filter((s) => {
          const d = new Date(s.created_at);
          return d >= mStart && d < mEnd;
        });
        raw.push({
          label: monthNames[mStart.getMonth()],
          sublabel: `${monthNames[mStart.getMonth()]} ${mStart.getFullYear()}`,
          revenue: inMonth.reduce((a, s) => a + Number(s.total_amount || 0), 0),
          orders: inMonth.length
        });
      }
    }

    const maxVal = Math.max(
      ...raw.map((r) => (this.chartMetric === 'revenue' ? r.revenue : r.orders)),
      1
    );

    return raw.map((r) => {
      const val = this.chartMetric === 'revenue' ? r.revenue : r.orders;
      return {
        ...r,
        heightPercent: val > 0 ? Math.max(Math.round((val / maxVal) * 100), 10) : 4
      };
    });
  }

  get topProducts(): TopProductStat[] {
    const map = new Map<string, { name: string; quantity: number; revenue: number }>();

    for (const sale of this.filteredSales) {
      for (const detail of sale.details ?? []) {
        const key = String(detail.product_id);
        const name = detail.product_name || `Producto #${detail.product_id}`;
        const prev = map.get(key) ?? { name, quantity: 0, revenue: 0 };
        prev.quantity += Number(detail.quantity || 0);
        prev.revenue += Number(detail.subtotal || Number(detail.quantity) * Number(detail.unit_price) || 0);
        map.set(key, prev);
      }
    }

    const sorted = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    const maxRev = Math.max(...sorted.map((s) => s.revenue), 1);

    return sorted.map((item) => ({
      ...item,
      sharePercent: Math.max(Math.round((item.revenue / maxRev) * 100), 8)
    }));
  }

  get smartAlerts(): SmartAlert[] {
    const alerts: SmartAlert[] = [];

    for (const p of this.products) {
      if (p.is_active && p.stock === 0) {
        alerts.push({
          type: 'critical',
          badge: 'Agotado',
          title: p.name,
          detail: '0 unidades disponibles en catálogo activo',
          link: '/admin/productos'
        });
      } else if (p.is_active && p.stock > 0 && p.stock <= 5) {
        alerts.push({
          type: 'warning',
          badge: `${p.stock} unid.`,
          title: p.name,
          detail: 'Stock crítico próximo a agotarse',
          link: '/admin/productos'
        });
      }
    }

    const withoutImage = this.products.filter((p) => p.is_active && !p.image);
    if (withoutImage.length > 0) {
      alerts.push({
        type: 'info',
        badge: `${withoutImage.length} sin foto`,
        title: 'Productos sin imagen',
        detail: withoutImage.map((p) => p.name).slice(0, 2).join(', '),
        link: '/admin/productos'
      });
    }

    const activeCategoriesWithoutProducts = this.categories.filter(
      (c) => c.is_active && !this.products.some((p) => p.category_id === c.id && p.is_active)
    );
    if (activeCategoriesWithoutProducts.length > 0) {
      alerts.push({
        type: 'info',
        badge: `${activeCategoriesWithoutProducts.length} cat.`,
        title: 'Categorías sin productos activos',
        detail: activeCategoriesWithoutProducts.map((c) => c.name).slice(0, 2).join(', '),
        link: '/admin/categorias'
      });
    }

    return alerts.slice(0, 6);
  }

  get recentSales(): Sale[] {
    return this.filteredSales.slice(0, 5);
  }

  getItemsCount(sale: Sale): number {
    return (sale.details ?? []).reduce((acc, d) => acc + Number(d.quantity || 0), 0);
  }
}
