import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {
  ExpedienteImportacionResponseDTO,
  ImportacionRequestDTO,
  ImportacionResponseDTO
} from '../models/steelops.models';
import { DashboardService } from './dashboard.service';

@Injectable({
  providedIn: 'root'
})
export class ImportacionService {
  private readonly http = inject(HttpClient);
  private readonly dashboardService = inject(DashboardService);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/importaciones';

  listarTodas(): Observable<ImportacionResponseDTO[]> {
    return this.http.get<ImportacionResponseDTO[]>(this.apiUrl);
  }

  crearImportacion(request: ImportacionRequestDTO): Observable<ImportacionResponseDTO> {
    return this.http.post<ImportacionResponseDTO>(this.apiUrl, request).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }

  avanzarEstado(id: number): Observable<ImportacionResponseDTO> {
    return this.http.patch<ImportacionResponseDTO>(`${this.apiUrl}/${id}/avanzar`, {}).pipe(
      tap(() => this.dashboardService.refrescarAlertas())
    );
  }

  obtenerExpediente(id: number): Observable<ExpedienteImportacionResponseDTO> {
    return this.http.get<ExpedienteImportacionResponseDTO>(`${this.apiUrl}/${id}/expediente`);
  }
}
