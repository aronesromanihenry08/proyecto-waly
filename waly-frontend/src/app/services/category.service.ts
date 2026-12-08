// src/app/services/category.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { BusinessLine, Category } from '../models/category.model';
import { ApiCollectionResponse, ApiItemResponse } from '../models/api-response.model';

export interface CategoryPayload {
  name: string | null;
  description?: string | null;
  business_line?: BusinessLine | null;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/categories`;

  getCategories(all: boolean = false): Observable<Category[]> {
    let params = new HttpParams();
    if (all) {
      params = params.set('all', 'true');
    }
    return this.http
      .get<ApiCollectionResponse<Category>>(this.apiUrl, { params })
      .pipe(
        map((response) => response.data ?? [])
      );
  }

  createCategory(payload: CategoryPayload): Observable<Category> {
    return this.http
      .post<ApiItemResponse<Category>>(this.apiUrl, payload)
      .pipe(
        map((response) => response.data)
      );
  }

  updateCategory(id: number, payload: CategoryPayload): Observable<Category> {
    return this.http
      .put<ApiItemResponse<Category>>(`${this.apiUrl}/${id}`, payload)
      .pipe(
        map((response) => response.data)
      );
  }

  toggleCategoryStatus(id: number): Observable<{ message?: string; data?: Category }> {
    return this.http.patch<{ message?: string; data?: Category }>(`${this.apiUrl}/${id}/status`, {});
  }
}