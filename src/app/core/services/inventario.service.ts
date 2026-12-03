import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstadoQa, LoteInventarioResponseDTO } from '../models/steelops.models';

@Injectable({
  providedIn: 'root'
})
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://steelops-backend-xakg.onrender.com/api/v1/inventario';

  listarInventario(
    search?: string | null,
    ubicacion?: string | null,
    estadoQa?: EstadoQa | string | null
  ): Observable<LoteInventarioResponseDTO[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    if (ubicacion && ubicacion !== 'Todos') {
      params = params.set('ubicacion', ubicacion);
    }
    if (estadoQa && estadoQa !== 'TODOS') {
      params = params.set('estadoQa', estadoQa);
    }
    return this.http.get<LoteInventarioResponseDTO[]>(this.apiUrl, { params });
  }

  exportarCsv(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/exportar-csv`, {
      responseType: 'blob'
    });
  }
}
