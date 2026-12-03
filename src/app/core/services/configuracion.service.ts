import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import {
  ConfiguracionResponseDTO,
  ConfiguracionUpdateRequestDTO
} from '../models/steelops.models';
import { DashboardService } from './dashboard.service';

@Injectable({
  providedIn: 'root'
})
export class ConfiguracionService {
  private readonly http = inject(HttpClient);
  private readonly dashboardService = inject(DashboardService);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/configuracion';

  private readonly configSubject = new BehaviorSubject<ConfiguracionResponseDTO>({
    diasAlertaAduana: 3,
    longitudMinRetazo: 1.50,
    almacenActivo: 'Patio Principal - Lima, Perú',
    empresaNombre: 'Echeverría Izquierdo S.A.',
    parametros: {}
  });
  readonly config$ = this.configSubject.asObservable();

  readonly empresaNombreSignal = signal<string>('Echeverría Izquierdo S.A.');
  readonly almacenActivoSignal = signal<string>('Patio Principal - Lima, Perú');
  readonly longitudMinRetazoSignal = signal<number>(1.50);
  readonly diasAlertaAduanaSignal = signal<number>(3);

  obtenerConfiguracion(): Observable<ConfiguracionResponseDTO> {
    return this.http.get<ConfiguracionResponseDTO>(this.apiUrl).pipe(
      tap(config => this.syncSignals(config))
    );
  }

  actualizarConfiguracion(request: ConfiguracionUpdateRequestDTO): Observable<ConfiguracionResponseDTO> {
    return this.http.put<ConfiguracionResponseDTO>(this.apiUrl, request).pipe(
      tap(config => {
        this.syncSignals(config);
        this.dashboardService.refrescarAlertas();
      })
    );
  }

  private syncSignals(config: ConfiguracionResponseDTO): void {
    this.configSubject.next(config);
    this.empresaNombreSignal.set(config.empresaNombre || 'Echeverría Izquierdo S.A.');
    this.almacenActivoSignal.set(config.almacenActivo || 'Patio Principal - Lima, Perú');
    this.longitudMinRetazoSignal.set(config.longitudMinRetazo ?? 1.50);
    this.diasAlertaAduanaSignal.set(config.diasAlertaAduana ?? 3);
  }
}
