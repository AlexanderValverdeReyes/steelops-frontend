import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {
  DespachoRequestDTO,
  DespachoResponseDTO,
  OrdenTrabajoResponseDTO
} from '../models/steelops.models';
import { DashboardService } from './dashboard.service';

@Injectable({
  providedIn: 'root'
})
export class DespachoService {
  private readonly http = inject(HttpClient);
  private readonly dashboardService = inject(DashboardService);
  private readonly baseUrl = 'https://steelops-backend-xakg.onrender.com/api/v1';

  listarOrdenesTrabajo(): Observable<OrdenTrabajoResponseDTO[]> {
    return this.http.get<OrdenTrabajoResponseDTO[]>(`${this.baseUrl}/ordenes-trabajo`);
  }

  listarDespachos(): Observable<DespachoResponseDTO[]> {
    return this.http.get<DespachoResponseDTO[]>(`${this.baseUrl}/despachos`);
  }

  crearDespacho(request: DespachoRequestDTO): Observable<DespachoResponseDTO> {
    return this.http.post<DespachoResponseDTO>(`${this.baseUrl}/despachos`, request).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }
}
