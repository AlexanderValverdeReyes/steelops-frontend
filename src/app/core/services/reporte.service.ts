import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuditoriaLogResponseDTO, ReporteMetricasResponseDTO } from '../models/steelops.models';

@Injectable({
  providedIn: 'root'
})
export class ReporteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/reportes';

  obtenerMetricas(): Observable<ReporteMetricasResponseDTO> {
    return this.http.get<ReporteMetricasResponseDTO>(`${this.apiUrl}/metricas`);
  }

  listarAuditoria(): Observable<AuditoriaLogResponseDTO[]> {
    return this.http.get<AuditoriaLogResponseDTO[]>(`${this.apiUrl}/auditoria`);
  }
}
