import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {
  EjecutarCorteRequestDTO,
  ReasignarRetazoRequestDTO,
  RegistroCorteResponseDTO,
  RetazoUtilResponseDTO,
  ScrapAcumuladoResponseDTO
} from '../models/steelops.models';
import { DashboardService } from './dashboard.service';

@Injectable({
  providedIn: 'root'
})
export class CorteService {
  private readonly http = inject(HttpClient);
  private readonly dashboardService = inject(DashboardService);
  private readonly baseUrl = 'https://steelops-backend-xakg.onrender.com/api/v1';

  ejecutarCorte(request: EjecutarCorteRequestDTO): Observable<RegistroCorteResponseDTO> {
    return this.http.post<RegistroCorteResponseDTO>(`${this.baseUrl}/cortes/ejecutar`, request).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }

  obtenerScrapAcumulado(): Observable<ScrapAcumuladoResponseDTO> {
    return this.http.get<ScrapAcumuladoResponseDTO>(`${this.baseUrl}/cortes/scrap-acumulado`);
  }

  listarRetazos(): Observable<RetazoUtilResponseDTO[]> {
    return this.http.get<RetazoUtilResponseDTO[]>(`${this.baseUrl}/retazos`);
  }

  reasignarRetazo(id: number, request: ReasignarRetazoRequestDTO): Observable<RetazoUtilResponseDTO> {
    return this.http.patch<RetazoUtilResponseDTO>(`${this.baseUrl}/retazos/${id}/reasignar`, request).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }
}
