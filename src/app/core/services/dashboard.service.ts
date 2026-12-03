import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { DashboardResumenResponseDTO } from '../models/steelops.models';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/dashboard';

  private readonly resumenSubject = new BehaviorSubject<DashboardResumenResponseDTO | null>(null);
  readonly resumen$ = this.resumenSubject.asObservable();

  private readonly alertasSubject = new BehaviorSubject<string[]>([]);
  readonly alertas$ = this.alertasSubject.asObservable();

  readonly alertasCountSignal = signal<number>(0);
  readonly alertasListSignal = signal<string[]>([]);
  readonly globalSearchSignal = signal<string>('');

  obtenerResumen(): Observable<DashboardResumenResponseDTO> {
    return this.http.get<DashboardResumenResponseDTO>(`${this.apiUrl}/resumen`).pipe(
      tap(resumen => {
        this.resumenSubject.next(resumen);
        const alertas = resumen.alertasReactivas || [];
        this.alertasSubject.next(alertas);
        this.alertasListSignal.set(alertas);
        this.alertasCountSignal.set(alertas.length);
      })
    );
  }

  refrescarAlertas(): void {
    this.obtenerResumen().subscribe({
      error: () => {
        // Silencioso en refrescos secundarios
      }
    });
  }

  setGlobalSearch(term: string): void {
    this.globalSearchSignal.set(term);
  }
}
