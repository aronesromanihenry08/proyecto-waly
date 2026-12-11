// src/app/services/product.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

import { environment } from '../../environments/environment';
import { Product } from '../models/product.model';
import { ApiCollectionResponse, ApiItemResponse } from '../models/api-response.model';

export interface ProductPayload {
  category_id: number | null;
  name: string;
  description: string | null;
  benefits?: string[] | null;
  price: number;
  stock: number;
  image?: File | null;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/products`;

  getProducts(all: boolean = false): Observable<Product[]> {
    let params = new HttpParams();
    if (all) {
      params = params.set('all', 'true');
    }
    return this.http
      .get<ApiCollectionResponse<Product>>(this.apiUrl, { params })
      .pipe(
        map((response) => response.data ?? []),
        catchError(this.handleError)
      );
  }

  getProductById(id: number): Observable<Product> {
    return this.http
      .get<ApiItemResponse<Product>>(`${this.apiUrl}/${id}`)
      .pipe(
        map((response) => response.data),
        catchError(this.handleError)
      );
  }

  createProduct(payload: ProductPayload): Observable<Product> {
    const formData = this.buildFormData(payload);

    return this.http
      .post<ApiItemResponse<Product>>(this.apiUrl, formData)
      .pipe(
        map((response) => response.data),
        catchError(this.handleError)
      );
  }

  updateProduct(id: number, payload: ProductPayload): Observable<Product> {
    const formData = this.buildFormData(payload, true);

    return this.http
      .post<ApiItemResponse<Product>>(`${this.apiUrl}/${id}`, formData)
      .pipe(
        map((response) => response.data),
        catchError(this.handleError)
      );
  }

  toggleProductStatus(id: number): Observable<{ message?: string; data?: Product }> {
    return this.http
      .patch<{ message?: string; data?: Product }>(`${this.apiUrl}/${id}/status`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  private buildFormData(payload: ProductPayload, isUpdate = false): FormData {
    const formData = new FormData();

    if (isUpdate) {
      formData.append('_method', 'PUT');
    }

    if (payload.category_id !== null && payload.category_id !== undefined) {
      formData.append('category_id', String(payload.category_id));
    }

    formData.append('name', payload.name);
    formData.append('description', payload.description ?? '');
    if (payload.benefits !== undefined) {
      formData.append('benefits', JSON.stringify(payload.benefits ?? []));
    }
    formData.append('price', String(payload.price));
    formData.append('stock', String(payload.stock));

    if (payload.image) {
      formData.append('image', payload.image);
    }

    return formData;
  }

  private handleError(error: any) {
    console.error('Error completo en ProductService:', error);
    console.error('Status:', error?.status);
    console.error('Response body completo:', JSON.stringify(error?.error, null, 2));
    console.error('Validation errors completo:', JSON.stringify(error?.error?.errors, null, 2));

    const validationErrors = error?.error?.errors;

    if (validationErrors) {
      const firstKey = Object.keys(validationErrors)[0];
      const firstMessage = Array.isArray(validationErrors[firstKey])
        ? validationErrors[firstKey][0]
        : validationErrors[firstKey];

      return throwError(() => new Error(firstMessage || 'Error de validación.'));
    }

    const message =
      error?.error?.message ||
      error?.message ||
      'Ocurrió un error al comunicarse con el servidor.';

    return throwError(() => new Error(message));
  }
}