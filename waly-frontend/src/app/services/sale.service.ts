import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateSalePayload, Sale } from '../models/sale.model';
import { ApiCollectionResponse, ApiItemResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class SaleService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/sales`;

  getSales(all: boolean = true): Observable<Sale[]> {
    let params = new HttpParams();
    if (all) {
      params = params.set('all', 'true');
    }

    return this.http
      .get<ApiCollectionResponse<Sale>>(this.apiUrl, { params })
      .pipe(
        map((response) => response.data ?? []),
        catchError(this.handleError)
      );
  }

  getSaleById(id: number): Observable<Sale> {
    return this.http
      .get<ApiItemResponse<Sale>>(`${this.apiUrl}/${id}`)
      .pipe(
        map((response) => response.data),
        catchError(this.handleError)
      );
  }

  createSale(payload: CreateSalePayload): Observable<Sale> {
    return this.http
      .post<ApiItemResponse<Sale>>(this.apiUrl, payload)
      .pipe(
        map((response) => response.data),
        catchError(this.handleError)
      );
  }

  deleteSale(id: number): Observable<{ message: string }> {
    return this.http
      .delete<{ message: string }>(`${this.apiUrl}/${id}`)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: any) {
    const validationErrors = error?.error?.errors;
    if (validationErrors) {
      const firstKey = Object.keys(validationErrors)[0];
      const firstMessage = Array.isArray(validationErrors[firstKey])
        ? validationErrors[firstKey][0]
        : validationErrors[firstKey];
      return throwError(() => new Error(firstMessage || 'Error de validación en el pedido.'));
    }

    const message =
      error?.error?.message ||
      error?.message ||
      'Ocurrió un error al procesar el pedido.';
    return throwError(() => new Error(message));
  }
}
