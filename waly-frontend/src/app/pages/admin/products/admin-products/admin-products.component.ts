import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';

import { Product } from '../../../../models/product.model';
import { Category } from '../../../../models/category.model';
import { ProductPayload, ProductService } from '../../../../services/product.service';
import { CategoryService } from '../../../../services/category.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './admin-products.component.html'
})
export class AdminProductsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);

  products: Product[] = [];
  categories: Category[] = [];

  searchTerm = '';
  selectedCategoryFilter: number | null = null;

  isLoading = false;
  isSubmitting = false;
  isModalOpen = false;
  editingProductId: number | null = null;

  errorMessage = '';
  successMessage = '';

  get filteredProducts(): Product[] {
    const query = this.searchTerm.trim().toLowerCase();

    return this.products.filter((product) => {
      if (
        this.selectedCategoryFilter !== null &&
        Number(product.category_id) !== Number(this.selectedCategoryFilter)
      ) {
        return false;
      }

      if (query) {
        const nameMatch = product.name.toLowerCase().includes(query);
        const descMatch = (product.description || '').toLowerCase().includes(query);
        const catMatch = (product.category?.name || '').toLowerCase().includes(query);
        if (!nameMatch && !descMatch && !catMatch) return false;
      }

      return true;
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedCategoryFilter = null;
  }

  selectedImageFile: File | null = null;
  imagePreview: string | null = null;

  readonly storageBaseUrl = environment.apiBaseUrl
    ? `${environment.apiBaseUrl}/storage`
    : 'http://localhost:8000/storage';

  productForm = this.fb.group({
    category_id: [null as number | null, [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(255)]],
    description: ['', [Validators.maxLength(1000)]],
    benefitsText: ['', [Validators.maxLength(2000)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.productService.getProducts(true).subscribe({
      next: (products) => {
        this.products = products;
        this.isLoading = false;
      },
      error: (err: Error) => {
        this.errorMessage = err.message || 'Error al cargar productos.';
        this.isLoading = false;
      }
    });
  }

  loadCategories(): void {
    this.categoryService.getCategories(true).subscribe({
      next: (categories) => {
        this.categories = categories;
      },
      error: (err: Error) => {
        console.error('Error al cargar categorías:', err.message);
      }
    });
  }

  openCreateModal(): void {
    this.resetForm();
    this.isModalOpen = true;
  }

  openEditModal(product: Product): void {
    this.resetForm();

    this.editingProductId = product.id;
    this.productForm.patchValue({
      category_id: product.category_id ?? product.category?.id ?? null,
      name: product.name,
      description: product.description ?? '',
      benefitsText: (product.benefits ?? []).join('\n'),
      price: Number(product.price),
      stock: Number(product.stock),
    });

    this.imagePreview = product.image ? this.getImageUrl(product.image) : null;
    this.isModalOpen = true;
  }

  closeModal(): void {
    if (this.isSubmitting) {
      return;
    }

    this.isModalOpen = false;
    this.resetForm();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    if (!file) {
      this.selectedImageFile = null;
      this.imagePreview = this.editingProductId ? this.imagePreview : null;
      return;
    }

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const maxSizeInBytes = 5 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      this.errorMessage = 'La imagen debe ser JPG, JPEG, PNG o WEBP.';
      input.value = '';
      this.selectedImageFile = null;
      return;
    }

    if (file.size > maxSizeInBytes) {
      this.errorMessage = 'La imagen no debe superar los 5MB.';
      input.value = '';
      this.selectedImageFile = null;
      return;
    }

    this.selectedImageFile = file;
    this.errorMessage = '';

    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreview = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  removeSelectedImage(fileInput?: HTMLInputElement): void {
    this.selectedImageFile = null;
    this.imagePreview = null;

    if (fileInput) {
      fileInput.value = '';
    }
  }

  onSubmit(): void {
    this.errorMessage = '';

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.errorMessage = 'Completa correctamente los campos obligatorios.';
      return;
    }

    this.isSubmitting = true;

    const formValue = this.productForm.getRawValue();

    const benefits = (formValue.benefitsText ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const payload: ProductPayload = {
      category_id: formValue.category_id ?? null,
      name: (formValue.name ?? '').trim(),
      description: (formValue.description ?? '').trim() || null,
      benefits: benefits.length > 0 ? benefits : null,
      price: Number(formValue.price ?? 0),
      stock: Number(formValue.stock ?? 0),
      image: this.selectedImageFile,
    };

    const request$ = this.editingProductId
      ? this.productService.updateProduct(this.editingProductId, payload)
      : this.productService.createProduct(payload);

    request$.subscribe({
      next: () => {
        this.successMessage = `Producto ${this.editingProductId ? 'actualizado' : 'creado'} con éxito.`;
        this.finishSubmit();
      },
      error: (err: Error) => {
        this.errorMessage = err.message || 'Error al guardar el producto.';
        this.isSubmitting = false;
      }
    });
  }

  toggleStatus(product: Product): void {
    const action = product.is_active ? 'inhabilitar' : 'habilitar';
    if (!confirm(`¿Estás seguro de ${action} "${product.name}"?`)) {
      return;
    }

    this.productService.toggleProductStatus(product.id).subscribe({
      next: () => {
        this.successMessage = `Producto ${action}do.`;
        this.loadProducts();
        setTimeout(() => {
          this.successMessage = '';
        }, 3000);
      },
      error: (err: Error) => {
        this.errorMessage = err.message || `Error al ${action} el producto.`;
      }
    });
  }

  private finishSubmit(): void {
    this.isSubmitting = false;
    this.isModalOpen = false;
    this.resetForm();
    this.loadProducts();

    setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }

  resetForm(): void {
    this.editingProductId = null;
    this.selectedImageFile = null;
    this.imagePreview = null;
    this.errorMessage = '';

    this.productForm.reset({
      category_id: null,
      name: '',
      description: '',
      benefitsText: '',
      price: 0,
      stock: 0,
    });

    this.productForm.markAsPristine();
    this.productForm.markAsUntouched();
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('bg-black/50')) {
      this.closeModal();
    }
  }

  getImageUrl(path: string | null | undefined): string {
    if (!path) {
      return '';
    }

    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    return `${this.storageBaseUrl}/${path}`;
  }

  hasFieldError(controlName: keyof typeof this.productForm.controls): boolean {
    const control = this.productForm.controls[controlName];
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  getFieldError(controlName: keyof typeof this.productForm.controls): string {
    const control = this.productForm.controls[controlName];

    if (!control || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      const labels: Record<string, string> = {
        category_id: 'La categoría es obligatoria.',
        name: 'El nombre es obligatorio.',
        price: 'El precio es obligatorio.',
        stock: 'El stock es obligatorio.'
      };

      return labels[controlName] || 'Este campo es obligatorio.';
    }

    if (control.errors['maxlength']) {
      if (controlName === 'name') {
        return 'El nombre no debe superar los 255 caracteres.';
      }

      if (controlName === 'description') {
        return 'La descripción no debe superar los 1000 caracteres.';
      }
    }

    if (control.errors['min']) {
      if (controlName === 'price') {
        return 'El precio debe ser mayor a 0.';
      }

      if (controlName === 'stock') {
        return 'El stock no puede ser negativo.';
      }
    }

    return 'Campo inválido.';
  }

  get f() {
    return this.productForm.controls;
  }
}