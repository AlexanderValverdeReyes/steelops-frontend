import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReporteService } from '../../core/services/reporte.service';
import {
  AuditoriaLogResponseDTO,
  ReporteMetricasResponseDTO
} from '../../core/models/steelops.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent, AppIconComponent],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Reportes ejecutivos y auditoría</h1>
          <p class="page-subtitle">
            Indicadores de aprovechamiento metalúrgico vs. scrap, tiempos en aduana y registro inalterable de operaciones
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn-secondary btn-sm" (click)="cargarReportes()">
            <app-icon name="refresh-cw" [size]="14"></app-icon>
            <span>Actualizar métricas</span>
          </button>
        </div>
      </div>

      <!-- 3 Metric Cards with Visual Progress Bars -->
      <div class="report-metrics-grid">
        <!-- Card 1: Ratio de aprovechamiento de acero vs. scrap generado -->
        <article class="card metric-card">
          <div class="mc-header">
            <div>
              <span class="mc-label">Ratio de aprovechamiento de acero vs. scrap</span>
              <div class="mc-big tabular-nums">
                {{ (metricas()?.porcentajeEficiencia || 0) | number:'1.1-2' }}%
                <span class="mc-unit">eficiencia</span>
              </div>
            </div>
            <app-status-badge status="LIBERADO" label="Óptimo"></app-status-badge>
          </div>

          <div class="progress-bar-wrap">
            <div
              class="progress-bar-fill fill-success"
              [style.width.%]="metricas()?.porcentajeEficiencia || 0"
            ></div>
          </div>

          <div class="mc-breakdown tabular-nums">
            <div>
              <span>Acero aprovechado:</span>
              <strong>{{ (metricas()?.kgAprovechados || 0) | number:'1.0-0' }} kg</strong>
            </div>
            <div>
              <span>Retazos útiles:</span>
              <strong>{{ (metricas()?.kgRetazosUtiles || 0) | number:'1.0-0' }} kg</strong>
            </div>
            <div>
              <span>Scrap generado:</span>
              <strong class="text-danger">{{ (metricas()?.kgScrap || 0) | number:'1.2-2' }} kg</strong>
            </div>
          </div>
        </article>

        <!-- Card 2: Días promedio de permanencia en aduana -->
        <article class="card metric-card">
          <div class="mc-header">
            <div>
              <span class="mc-label">Días promedio de permanencia en aduana</span>
              <div class="mc-big tabular-nums">
                {{ (metricas()?.diasPromedioAduana || 0) | number:'1.1-2' }}
                <span class="mc-unit">días / embarque</span>
              </div>
            </div>
            <app-status-badge status="ADUANA_AGENTE" label="Callao"></app-status-badge>
          </div>

          <div class="progress-bar-wrap">
            <div
              class="progress-bar-fill fill-info"
              [style.width.%]=" MathMin100(((metricas()?.diasPromedioAduana || 0) / 7) * 100)"
            ></div>
          </div>

          <div class="mc-breakdown tabular-nums">
            <div>
              <span>Tránsito marítimo:</span>
              <strong>{{ getTonAduana('TRANSITO_MARITIMO') | number:'1.1-1' }} T</strong>
            </div>
            <div>
              <span>En agente aduanal:</span>
              <strong>{{ getTonAduana('ADUANA_AGENTE') | number:'1.1-1' }} T</strong>
            </div>
            <div>
              <span>En patio / concluido:</span>
              <strong>{{ (getTonAduana('DESCARGA_PATIO') + getTonAduana('CONCLUIDO')) | number:'1.1-1' }} T</strong>
            </div>
          </div>
        </article>

        <!-- Card 3: Resumen de lotes por estado -->
        <article class="card metric-card">
          <div class="mc-header">
            <div>
              <span class="mc-label">Resumen de lotes por estado QA/QC</span>
              <div class="mc-big tabular-nums">
                {{ totalLotesCount() }}
                <span class="mc-unit">lotes totales</span>
              </div>
            </div>
            <app-status-badge status="VALIDADO" [label]="(metricas()?.totalDespachosEmitidos || 0) + ' despachos'"></app-status-badge>
          </div>

          <div class="multi-progress-bar">
            <div
              class="mp-segment seg-liberado"
              [style.width.%]="getPctEstadoLote('LIBERADO')"
              title="Liberados"
            ></div>
            <div
              class="mp-segment seg-cuarentena"
              [style.width.%]="getPctEstadoLote('CUARENTENA')"
              title="Cuarentena"
            ></div>
            <div
              class="mp-segment seg-rechazado"
              [style.width.%]="getPctEstadoLote('RECHAZADO')"
              title="Rechazados"
            ></div>
          </div>

          <div class="mc-breakdown tabular-nums">
            <div>
              <span>Liberados (MTR):</span>
              <strong>{{ getCountEstadoLote('LIBERADO') }} lotes</strong>
            </div>
            <div>
              <span>En cuarentena:</span>
              <strong>{{ getCountEstadoLote('CUARENTENA') }} lotes</strong>
            </div>
            <div>
              <span>Rechazados (RNC):</span>
              <strong class="text-danger">{{ getCountEstadoLote('RECHAZADO') }} lotes</strong>
            </div>
          </div>
        </article>
      </div>

      <!-- Immutable Audit Log Table -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Registro de Auditoría (Audit Log)</h2>
            <p class="card-subtitle">
              Bitácora cronológica inalterable de eventos críticos por usuario y módulo operativo
            </p>
          </div>

          <div class="audit-filters">
            <div class="search-mini">
              <app-icon name="search" [size]="14"></app-icon>
              <input
                type="search"
                placeholder="Buscar usuario, acción o detalle..."
                [ngModel]="filtroTexto()"
                (ngModelChange)="filtroTexto.set($event)"
              />
            </div>

            <select
              class="form-control select-mini"
              [ngModel]="filtroModulo()"
              (ngModelChange)="filtroModulo.set($event)"
              aria-label="Filtrar por módulo"
            >
              <option value="TODOS">Todos los módulos</option>
              <option value="IMPORTACIONES">IMPORTACIONES</option>
              <option value="QA/QC">QA/QC</option>
              <option value="CORTES">CORTES / RETAZOS</option>
              <option value="DESPACHOS">DESPACHOS</option>
              <option value="CONFIGURACION">CONFIGURACIÓN</option>
            </select>
          </div>
        </div>

        <div tabindex="0" role="region" aria-label="Registro de Auditoría" class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha y Hora</th>
                <th>Usuario</th>
                <th>Módulo</th>
                <th>Acción Ejecutada</th>
                <th>Detalle Técnico del Evento</th>
              </tr>
            </thead>
            <tbody>
              @for (log of auditoriaFiltrada(); track log.id) {
                <tr>
                  <td class="col-code">#{{ log.id }}</td>
                  <td class="col-code">{{ log.fechaHora | date:'dd/MM/yyyy HH:mm:ss' }}</td>
                  <td>
                    <span class="user-pill">{{ log.usuario }}</span>
                  </td>
                  <td>
                    <app-status-badge
                      [status]="getStatusForModulo(log.modulo)"
                      [label]="log.modulo"
                    ></app-status-badge>
                  </td>
                  <td class="col-code">{{ log.accion }}</td>
                  <td>{{ log.detalle }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-table-state">
                    No existen registros de auditoría para el filtro seleccionado.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .report-metrics-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;

      @media (max-width: 1080px) {
        grid-template-columns: 1fr;
      }
    }

    .metric-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }

    .mc-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .mc-label {
      font-size: 12.5px;
      font-weight: 600;
      color: #64748B;
      display: block;
    }

    .mc-big {
      font-size: 28px;
      font-weight: 700;
      color: #0F172A;
      margin-top: 4px;
      letter-spacing: -0.025em;

      .mc-unit {
        font-size: 13px;
        font-weight: 600;
        color: #64748B;
        margin-left: 4px;
      }
    }

    .progress-bar-wrap,
    .multi-progress-bar {
      width: 100%;
      height: 10px;
      background-color: #F1F5F9;
      border-radius: 9999px;
      overflow: hidden;
      display: flex;
    }

    .progress-bar-fill {
      height: 100%;
      border-radius: 9999px;
      transition: width 0.35s ease;

      &.fill-success {
        background-color: #15803D;
      }
      &.fill-info {
        background-color: #1D4ED8;
      }
    }

    .mp-segment {
      height: 100%;
      transition: width 0.35s ease;

      &.seg-liberado {
        background-color: #15803D;
      }
      &.seg-cuarentena {
        background-color: #B45309;
      }
      &.seg-rechazado {
        background-color: #B91C1C;
      }
    }

    .mc-breakdown {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding-top: 10px;
      border-top: 1px solid #F1F5F9;
      font-size: 12px;

      div {
        display: flex;
        justify-content: space-between;
        color: #64748B;
      }

      strong {
        color: #0F172A;
      }

      .text-danger {
        color: #B91C1C;
      }
    }

    .audit-filters {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .search-mini {
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 6px 11px;
      width: 240px;
      color: #64748B;

      input {
        border: none;
        outline: none;
        background: transparent;
        width: 100%;
        font-size: 12.5px;
        color: #0F172A;
      }
    }

    .select-mini {
      width: auto;
      min-width: 170px;
      padding: 6px 11px;
      font-size: 12.5px;
    }

    .user-pill {
      font-size: 11.5px;
      font-weight: 600;
      background-color: #F1F5F9;
      color: #0F172A;
      padding: 3px 8px;
      border-radius: 6px;
    }
  `]
})
export class ReportesComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);

  readonly metricas = signal<ReporteMetricasResponseDTO | null>(null);
  readonly auditoria = signal<AuditoriaLogResponseDTO[]>([]);
  readonly filtroTexto = signal<string>('');
  readonly filtroModulo = signal<string>('TODOS');

  readonly totalLotesCount = computed(() => {
    const mapa = this.metricas()?.totalLotesPorEstado || {};
    return Object.values(mapa).reduce((acc, v) => acc + Number(v || 0), 0);
  });

  readonly auditoriaFiltrada = computed(() => {
    const q = this.filtroTexto().trim().toLowerCase();
    const mod = this.filtroModulo();
    return this.auditoria().filter(item => {
      const matchModulo = mod === 'TODOS' || item.modulo.toUpperCase().includes(mod);
      const matchTexto =
        !q ||
        item.usuario.toLowerCase().includes(q) ||
        item.accion.toLowerCase().includes(q) ||
        item.detalle.toLowerCase().includes(q) ||
        item.modulo.toLowerCase().includes(q);
      return matchModulo && matchTexto;
    });
  });

  ngOnInit(): void {
    this.cargarReportes();
  }

  cargarReportes(): void {
    this.reporteService.obtenerMetricas().subscribe({
      next: m => this.metricas.set(m)
    });
    this.reporteService.listarAuditoria().subscribe({
      next: logs => this.auditoria.set(logs)
    });
  }

  getTonAduana(estado: string): number {
    return this.metricas()?.toneladasPorEstadoAduanero?.[estado] || 0;
  }

  getCountEstadoLote(estado: string): number {
    return this.metricas()?.totalLotesPorEstado?.[estado] || 0;
  }

  getPctEstadoLote(estado: string): number {
    const total = this.totalLotesCount();
    if (!total) return 0;
    return (this.getCountEstadoLote(estado) / total) * 100;
  }

  MathMin100(val: number): number {
    return Math.min(100, Math.max(0, val));
  }

  getStatusForModulo(modulo: string): string {
    if (modulo.includes('QA')) return 'LIBERADO';
    if (modulo.includes('IMPORT')) return 'TRANSITO_MARITIMO';
    if (modulo.includes('CORTE') || modulo.includes('RETAZO')) return 'ADUANA_AGENTE';
    if (modulo.includes('DESPACHO')) return 'ACTIVA';
    return 'CONCLUIDO';
  }
}
