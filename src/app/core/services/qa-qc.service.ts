import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import {
  EstadoQa,
  InspeccionQaQcResponseDTO,
  RechazarRncRequestDTO,
  ValidarMtrRequestDTO
} from '../models/steelops.models';
import { DashboardService } from './dashboard.service';

@Injectable({
  providedIn: 'root'
})
export class QaQcService {
  private readonly http = inject(HttpClient);
  private readonly dashboardService = inject(DashboardService);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/qa-qc';

  private readonly pendientesCountSubject = new BehaviorSubject<number>(0);
  readonly pendientesCount$ = this.pendientesCountSubject.asObservable();
  readonly pendientesCountSignal = signal<number>(0);

  listarInspecciones(estado?: EstadoQa | null): Observable<InspeccionQaQcResponseDTO[]> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<InspeccionQaQcResponseDTO[]>(this.apiUrl, { params }).pipe(
      tap(lista => {
        if (!estado) {
          const cuarentenaCount = lista.filter(i => i.estadoQa === 'CUARENTENA').length;
          this.pendientesCountSubject.next(cuarentenaCount);
          this.pendientesCountSignal.set(cuarentenaCount);
        }
      })
    );
  }

  validarMtr(loteId: number, request: ValidarMtrRequestDTO): Observable<InspeccionQaQcResponseDTO> {
    return this.http.post<InspeccionQaQcResponseDTO>(`${this.apiUrl}/${loteId}/validar-mtr`, request).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }

  rechazarRnc(loteId: number, request: RechazarRncRequestDTO): Observable<InspeccionQaQcResponseDTO> {
    return this.http.post<InspeccionQaQcResponseDTO>(`${this.apiUrl}/${loteId}/rechazar-rnc`, request).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }
}
