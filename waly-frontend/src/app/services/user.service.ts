import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Role, User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getUsers(): Observable<{ data: User[]; total: number }> {
    return this.http.get<{ data: User[]; total: number }>(`${this.apiUrl}/users`);
  }

  getRoles(): Observable<{ data: Role[] }> {
    return this.http.get<{ data: Role[] }>(`${this.apiUrl}/roles`);
  }

  createUser(payload: {
    name: string;
    email: string;
    password: string;
    role_id: number;
  }): Observable<{ message: string; data: User }> {
    return this.http.post<{ message: string; data: User }>(`${this.apiUrl}/users`, payload);
  }

  updateUser(
    id: number,
    payload: {
      name: string;
      email: string;
      password?: string;
      role_id: number;
    }
  ): Observable<{ message: string; data: User }> {
    return this.http.put<{ message: string; data: User }>(`${this.apiUrl}/users/${id}`, payload);
  }

  deleteUser(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/users/${id}`);
  }

  toggleUserStatus(id: number): Observable<{ message: string; data: User }> {
    return this.http.patch<{ message: string; data: User }>(`${this.apiUrl}/users/${id}/status`, {});
  }
}