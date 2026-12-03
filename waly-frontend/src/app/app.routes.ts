import { Routes } from '@angular/router';

import { PublicLayoutComponent } from './core/layout/public-layout/public-layout.component';

import { HomeComponent } from './pages/public/home/home.component';
import { About } from './pages/public/about/about.component';
import { CatalogComponent } from './pages/public/catalog/catalog.component';
import { Contact } from './pages/public/contact/contact.component';
import { Login } from './pages/public/login/login.component';
import { Register } from './pages/public/register/register.component';
import { Cart } from './pages/public/cart/cart.component';
import { ProductDetail } from './pages/public/product-detail/product-detail.component';
import { ForgotPasswordComponent } from './pages/public/forgot-password/forgot-password';
import { ResetPasswordComponent } from './pages/public/reset-password/reset-password';

import { AdminLayoutComponent } from './core/layout/admin-layout/admin-layout.component';
import { AdminProductsComponent } from './pages/admin/products/admin-products/admin-products.component';
import { CategoriesComponent } from './pages/admin/categories/categories.component';
import { UsersComponent } from './pages/admin/users/users.component';

import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },
  { path: 'registro', component: Register, canActivate: [guestGuard] },
  { path: 'forgot-password', component: ForgotPasswordComponent, canActivate: [guestGuard] },
  { path: 'reset-password', component: ResetPasswordComponent, canActivate: [guestGuard] },

  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      { path: '', component: HomeComponent },
      { path: 'catalogo', component: CatalogComponent },
      { path: 'product-detail', component: ProductDetail },
      { path: 'nosotros', component: About },
      { path: 'contacto', component: Contact },
      { path: 'carrito', component: Cart, canActivate: [authGuard] },
    ]
  },

  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', redirectTo: 'productos', pathMatch: 'full' },
      { path: 'productos', component: AdminProductsComponent },
      { path: 'categorias', component: CategoriesComponent },
      { path: 'usuarios', component: UsersComponent },

      { path: 'pedidos', redirectTo: 'productos', pathMatch: 'full' },
      { path: 'resenas', redirectTo: 'productos', pathMatch: 'full' },
      { path: '', redirectTo: 'productos', pathMatch: 'full' }
    ]
  },

  { path: '**', redirectTo: '' }
];