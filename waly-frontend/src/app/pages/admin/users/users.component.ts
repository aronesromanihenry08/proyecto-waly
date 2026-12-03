import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { UserService } from '../../../services/user.service';
import { Role, User } from '../../../models/user.model';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.css'
})
export class UsersComponent implements OnInit {
  private userService = inject(UserService);

  users = signal<User[]>([]);
  roles = signal<Role[]>([]);
  isLoading = signal(false);

  errorMessage = signal('');
  successMessage = signal('');

  totalUsers = computed(() => this.users().length);
  totalVerifiedUsers = computed(() =>
    this.users().filter((user) => !!user.email_verified_at).length
  );

  ngOnInit(): void {
    this.loadUsers();
    this.loadRoles();
  }

  loadUsers(): void {
    this.isLoading.set(true);

    this.userService.getUsers().subscribe({
      next: (response) => {
        this.users.set(response.data ?? []);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudieron cargar los usuarios.'));
        this.isLoading.set(false);
      }
    });
  }

  loadRoles(): void {
    this.userService.getRoles().subscribe({
      next: (response) => {
        this.roles.set(response.data ?? []);
      },
      error: () => {
        this.roles.set([]);
      }
    });
  }

  toggleUserStatus(user: User): void {
    const action = user.is_active ? 'inhabilitar' : 'activar';
    const confirmed = confirm(`¿Estás seguro de ${action} a ${user.name}?`);
    if (!confirmed) {
      return;
    }

    this.userService.toggleUserStatus(user.id).subscribe({
      next: (response: any) => {
        this.successMessage.set(response.message || 'Estado actualizado.');
        this.loadUsers();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudo actualizar el estado.'));
      }
    });
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  getRoleLabel(user: User): string {
    return user.role?.name?.trim() || 'Sin rol';
  }

  getVerificationLabel(user: User): string {
    return user.email_verified_at ? 'Verificado' : 'No verificado';
  }

  isVerified(user: User): boolean {
    return !!user.email_verified_at;
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.error?.message) {
      return error.error.message;
    }

    if (error.error?.errors) {
      const firstKey = Object.keys(error.error.errors)[0];
      if (firstKey && error.error.errors[firstKey]?.length) {
        return error.error.errors[firstKey][0];
      }
    }

    return fallback;
  }
}