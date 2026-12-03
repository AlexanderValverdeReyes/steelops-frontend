import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { AuthResponseDTO, LoginRequestDTO } from '../models/steelops.models';

const STORAGE_TOKEN_KEY = 'steelops_jwt_token';
const STORAGE_USER_KEY = 'steelops_current_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/auth';

  private readonly currentUserSubject = new BehaviorSubject<AuthResponseDTO | null>(this.loadStoredUser());
  readonly currentUser$ = this.currentUserSubject.asObservable();

  readonly currentUserSignal = signal<AuthResponseDTO | null>(this.loadStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUserSignal() && !!this.getToken());

  login(credentials: LoginRequestDTO): Observable<AuthResponseDTO> {
    return this.http.post<AuthResponseDTO>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        localStorage.setItem(STORAGE_TOKEN_KEY, response.token);
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(response));
        this.currentUserSubject.next(response);
        this.currentUserSignal.set(response);
      })
    );
  }

  obtenerPerfilActual(): Observable<AuthResponseDTO> {
    return this.http.get<AuthResponseDTO>(`${this.apiUrl}/me`).pipe(
      tap(response => {
        const token = this.getToken() || response.token;
        const merged = { ...response, token };
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(merged));
        this.currentUserSubject.next(merged);
        this.currentUserSignal.set(merged);
      })
    );
  }

  logout(redirect = true): void {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    this.currentUserSubject.next(null);
    this.currentUserSignal.set(null);
    if (redirect) {
      this.router.navigate(['/login']);
    }
  }

  getToken(): string | null {
    return localStorage.getItem(STORAGE_TOKEN_KEY);
  }

  getCurrentUser(): AuthResponseDTO | null {
    return this.currentUserSubject.value;
  }

  hasRole(allowedRoles: string[]): boolean {
    const user = this.currentUserSignal() ?? this.currentUserSubject.value;
    if (!user) return false;
    if (!allowedRoles || allowedRoles.length === 0) return true;
    return allowedRoles.includes(user.rol);
  }

  getRoleDisplayName(rol?: string): string {
    switch (rol) {
      case 'ROLE_ADMIN':
        return 'Administrador';
      case 'ROLE_LOGISTICA':
        return 'Logística y Aduanas';
      case 'ROLE_QA_QC':
        return 'Control de Calidad QA/QC';
      case 'ROLE_ALMACEN':
        return 'Almacén y Despachos';
      default:
        return rol || 'Operador';
    }
  }

  getInitials(nombreCompleto?: string): string {
    if (!nombreCompleto) return 'SO';
    const clean = nombreCompleto
      .replace(/^(Ing\.|Lic\.|Téc\.|Sr\.|Sra\.)\s+/i, '')
      .trim();
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length > 2 ? 1 : 1][0]).toUpperCase();
  }

  private loadStoredUser(): AuthResponseDTO | null {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      const token = localStorage.getItem(STORAGE_TOKEN_KEY);
      if (!raw || !token) return null;
      return JSON.parse(raw) as AuthResponseDTO;
    } catch {
      return null;
    }
  }
}
