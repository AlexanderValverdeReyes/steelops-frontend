import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastService = inject(ToastService);

  const token = authService.getToken();
  let authReq = req;

  if (token && req.url.startsWith('https://steelops-backend-xakg.onrender.com/api/v1')) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const serverMessage =
        error.error?.message ||
        (error.error?.validationErrors
          ? Object.values(error.error.validationErrors).join(' | ')
          : null) ||
        'No se pudo procesar la operación en el servidor.';

      if (error.status === 401) {
        if (!req.url.endsWith('/auth/login')) {
          toastService.warning('Sesión expirada', 'Por favor inicia sesión nuevamente.');
          authService.logout(true);
        }
      } else if (error.status === 400) {
        toastService.danger('Regla de negocio / Validación', serverMessage);
      } else if (error.status === 403) {
        const forbiddenMessage =
          error.error?.message ||
          'Acceso denegado: tu rol no tiene permisos para ejecutar esta operación.';
        toastService.danger('Acceso denegado (403)', forbiddenMessage);
      } else if (error.status === 409) {
        toastService.warning('Conflicto de estado (409)', serverMessage);
      } else if (error.status === 0) {
        toastService.danger(
          'Sin conexión al servidor',
          'Verifica que steelops-backend esté ejecutándose en http://localhost:8080'
        );
      }

      return throwError(() => error);
    })
  );
};
