import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryService } from '../../../services/category.service';
import { BusinessLine, Category } from '../../../models/category.model';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.css']
})
export class CategoriesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(CategoryService);

  categories: Category[] = [];

  isLoading = false;
  isSubmitting = false;
  isModalOpen = false;
  editingCategoryId: number | null = null;

  errorMessage = '';
  successMessage = '';

  readonly lineOptions: { value: BusinessLine; label: string }[] = [
    { value: 'emoliente', label: 'Emolientes Waly' },
    { value: 'recreo', label: 'Recreo Vivencial' },
    { value: 'naturales', label: 'Productos Naturales' }
  ];

  categoryForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    business_line: ['naturales' as BusinessLine, [Validators.required]],
    description: ['']
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  getLineLabel(line?: BusinessLine): string {
    switch (line) {
      case 'emoliente':
        return 'Emolientes Waly';
      case 'recreo':
        return 'Recreo Vivencial';
      default:
        return 'Productos Naturales';
    }
  }

  loadCategories(): void {
    this.isLoading = true;
    this.categoryService.getCategories(true).subscribe({
      next: (categories) => {
        this.categories = categories;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Error al cargar las categorías.';
        this.isLoading = false;
      }
    });
  }

  openCreateModal(): void {
    this.resetForm();
    this.isModalOpen = true;
  }

  openEditModal(category: Category): void {
    this.resetForm();
    this.editingCategoryId = category.id;
    this.categoryForm.patchValue({
      name: category.name,
      business_line: category.business_line || 'naturales',
      description: category.description || ''
    });
    this.isModalOpen = true;
  }

  closeModal(): void {
    if (this.isSubmitting) return;
    this.isModalOpen = false;
    this.resetForm();
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const payload = this.categoryForm.getRawValue();

    const request$ = this.editingCategoryId
      ? this.categoryService.updateCategory(this.editingCategoryId, payload)
      : this.categoryService.createCategory(payload);

    request$.subscribe({
      next: () => {
        this.successMessage = `Categoría ${this.editingCategoryId ? 'actualizada' : 'creada'} con éxito.`;
        this.finishSubmit();
      },
      error: (err: any) => {
        this.errorMessage = err?.error?.message || err.message || 'Error al guardar la categoría.';
        this.isSubmitting = false;
      }
    });
  }

  toggleStatus(category: Category): void {
    const action = category.is_active ? 'inhabilitar' : 'habilitar';
    if (confirm(`¿Estás seguro de ${action} la categoría "${category.name}"?`)) {
      this.categoryService.toggleCategoryStatus(category.id).subscribe({
        next: () => {
          this.successMessage = `Categoría ${action}da.`;
          this.loadCategories();
          setTimeout(() => (this.successMessage = ''), 3000);
        },
        error: (err: any) => {
          this.errorMessage = err.message || `Error al ${action}.`;
        }
      });
    }
  }

  private finishSubmit(): void {
    this.isSubmitting = false;
    this.isModalOpen = false;
    this.resetForm();
    this.loadCategories();
    setTimeout(() => (this.successMessage = ''), 3000);
  }

  resetForm(): void {
    this.editingCategoryId = null;
    this.categoryForm.reset({ name: '', business_line: 'naturales', description: '' });
    this.errorMessage = '';
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('bg-black/60')) {
      this.closeModal();
    }
  }
}
