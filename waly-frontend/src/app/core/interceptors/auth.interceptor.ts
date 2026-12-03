import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Detectar si es FormData (subida de imagen)
  const isFormData = req.body instanceof FormData;

  let headers: any = {
    Accept: 'application/json',
  };

  // SOLO agregar Authorization si hay token
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }


  const authReq = req.clone({
    setHeaders: headers,
  });

  return next(authReq);
};