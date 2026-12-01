import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventarioService } from '../../core/services/inventario.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { ToastService } from '../../core/services/toast.service';
import {
  EstadoQa,
  LoteInventarioResponseDTO
} from '../../core/models/steelops.models';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ModalDialogComponent } from '../../shared/components/modal-dialog/modal-dialog.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    KpiCardComponent,
    StatusBadgeComponent,
    ModalDialogComponent,
    AppIconComponent
  ],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Inventario de acero estructural</h1>
          <p class="page-subtitle">
            Control físico de existencias por Bahía/Rack, trazabilidad de colada y disponibilidad para corte
          </p>
        </div>

        <div class="page-actions">
          <button
            type="button"
            class="btn-primary"
            [disabled]="exportando()"
            (click)="descargarCsv()"
          >
            <app-icon name="download" [size]="15"></app-icon>
            <span>{{ exportando() ? 'Generando CSV...' : 'Exportar CSV' }}</span>
          </button>
        </div>
      </div>

      <!-- 4 Top KPI Cards -->
      <div class="kpi-grid-4">
        <app-kpi-card
          title="Total lotes registrados"
          [value]="lotes().length"
          unit="lotes"
          subtitle="En patio principal y racks"
          icon="boxes"
          tone="default"
          badgeStatus="EN PATIO"
          badgeLabel="En patio"
        ></app-kpi-card>

        <app-kpi-card
          title="Peso disponible total"
          [value]="pesoTotalDisponibleKg() | number:'1.0-0'"
          unit="kg"
          [subtitle]="(pesoTotalDisponibleKg() / 1000 | number:'1.1-1') + ' toneladas métricas'"
          icon="layers"
          tone="info"
          badgeStatus="DISPONIBLE"
          badgeLabel="Disponible"
        ></app-kpi-card>

        <app-kpi-card
          title="Stock liberado QA/QC"
          [value]="pesoLiberadoKg() | number:'1.0-0'"
          unit="kg"
          [subtitle]="lotesLiberadosCount() + ' lotes aptos para producción'"
          icon="shield-check"
          tone="success"
          badgeStatus="LIBERADO"
          badgeLabel="Liberado"
        ></app-kpi-card>

        <app-kpi-card
          title="Bloqueado en cuarentena"
          [value]="pesoCuarentenaKg() | number:'1.0-0'"
          unit="kg"
          [subtitle]="lotesCuarentenaCount() + ' lotes pendientes MTR'"
          icon="alert-triangle"
          tone="warning"
          badgeStatus="CUARENTENA"
          badgeLabel="Cuarentena"
        ></app-kpi-card>
      </div>

      <!-- Filter Bar + Dense Inventory Table -->
      <section class="card">
        <div class="inv-filters">
          <div class="search-field">
            <app-icon name="search" [size]="15"></app-icon>
            <input
              type="search"
              placeholder="Buscar en tiempo real por código (STK-...), colada (HT-...), perfil o norma..."
              [ngModel]="search()"
              (ngModelChange)="onSearchChange($event)"
            />
          </div>

          <div class="location-pills">
            @for (ub of ubicaciones; track ub) {
              <button
                type="button"
                class="loc-btn"
                [class.active]="ubicacionSeleccionada() === ub"
                (click)="cambiarUbicacion(ub)"
              >
                {{ ub }}
              </button>
            }
          </div>

          <select
            class="form-control qa-select"
            [ngModel]="estadoSeleccionado()"
            (ngModelChange)="cambiarEstadoQa($event)"
            aria-label="Filtrar por estado QA"
          >
            <option value="TODOS">Todos los estados QA</option>
            <option value="LIBERADO">Liberado</option>
            <option value="CUARENTENA">Cuarentena</option>
            <option value="RECHAZADO">Rechazado</option>
          </select>
        </div>

        <div tabindex="0" role="region" aria-label="Inventario estructural" class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Código Lote</th>
                <th>Perfil / Material</th>
                <th>Norma ASTM</th>
                <th>Colada (Heat N°)</th>
                <th>Ubicación</th>
                <th class="col-numeric">Long. Disp. / Inic.</th>
                <th class="col-numeric">Peso Disponible</th>
                <th>MTR</th>
                <th>Estado QA</th>
                <th>OT Asignada</th>
                <th class="col-actions">Detalle</th>
              </tr>
            </thead>
            <tbody>
              @for (lote of lotes(); track lote.id) {
                <tr>
                  <td class="col-code">{{ lote.codigoLote }}</td>
                  <td>
                    <strong>{{ lote.tipoPerfil }}</strong>
                    @if (lote.codigoImp) {
                      <div class="sub-meta">Origen: {{ lote.codigoImp }}</div>
                    }
                  </td>
                  <td>{{ lote.normaAstm }}</td>
                  <td>
                    <span class="heat-code">{{ lote.coladaHeatNumber }}</span>
                  </td>
                  <td>
                    <span class="badge badge-neutral">{{ lote.ubicacionPatio }}</span>
                  </td>
                  <td class="col-numeric">
                    <strong>{{ lote.longitudDisponibleM | number:'1.2-2' }} m</strong>
                    <span class="muted-slash"> / {{ lote.longitudInicialM | number:'1.1-1' }} m</span>
                  </td>
                  <td class="col-numeric">
                    <strong>{{ lote.pesoDisponibleKg | number:'1.0-0' }} kg</strong>
                  </td>
                  <td>
                    <app-status-badge
                      [status]="lote.mtrAdjunto ? 'SI' : 'NO'"
                      [label]="lote.mtrAdjunto ? 'Validado' : 'Pendiente'"
                      [showDot]="false"
                    ></app-status-badge>
                  </td>
                  <td>
                    <app-status-badge [status]="lote.estadoQa"></app-status-badge>
                  </td>
                  <td>
                    @if (lote.codigoOtAsignada) {
                      <span class="ot-badge" [title]="lote.nombreProyectoOt || ''">
                        {{ lote.codigoOtAsignada }}
                      </span>
                    } @else {
                      <span class="sub-meta">Libre en patio</span>
                    }
                  </td>
                  <td class="col-actions">
                    <button
                      type="button"
                      class="btn-secondary btn-sm"
                      (click)="verDetalleLote(lote)"
                    >
                      Ficha
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="11" class="empty-table-state">
                    No existen lotes que coincidan con los filtros seleccionados.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Modal Detalle Técnico del Lote -->
      <app-modal-dialog
        [isOpen]="showDetalleModal()"
        [title]="'Ficha Técnica de Lote · ' + (loteDetalle()?.codigoLote || '')"
        [subtitle]="(loteDetalle()?.tipoPerfil || '') + ' · ' + (loteDetalle()?.normaAstm || '')"
        maxWidth="540px"
        (closed)="showDetalleModal.set(false)"
      >
        @if (loteDetalle(); as l) {
          <div class="detail-grid tabular-nums">
            <div class="detail-box">
              <span class="d-label">Colada Siderúrgica (Heat Number)</span>
              <strong class="col-code">{{ l.coladaHeatNumber }}</strong>
            </div>
            <div class="detail-box">
              <span class="d-label">Ubicación Física en Almacén</span>
              <strong>{{ l.ubicacionPatio }}</strong>
            </div>
            <div class="detail-box">
              <span class="d-label">Longitud Inicial / Disponible</span>
              <strong>{{ l.longitudInicialM | number:'1.2-2' }} m → {{ l.longitudDisponibleM | number:'1.2-2' }} m</strong>
            </div>
            <div class="detail-box">
              <span class="d-label">Peso Inicial / Disponible</span>
              <strong>{{ l.pesoInicialKg | number:'1.0-0' }} kg → {{ l.pesoDisponibleKg | number:'1.0-0' }} kg</strong>
            </div>
            <div class="detail-box">
              <span class="d-label">Estado QA/QC y Certificado MTR</span>
              <div>
                <app-status-badge [status]="l.estadoQa"></app-status-badge>
              </div>
            </div>
            <div class="detail-box">
              <span class="d-label">Importación de Origen</span>
              <strong class="col-code">{{ l.codigoImp || 'Stock Base' }}</strong>
            </div>
            <div class="detail-box detail-full">
              <span class="d-label">Orden de Trabajo Asignada</span>
              <strong>
                {{ l.codigoOtAsignada ? (l.codigoOtAsignada + ' — ' + l.nombreProyectoOt) : 'Disponible sin reserva de OT' }}
              </strong>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-primary" (click)="showDetalleModal.set(false)">
              Cerrar ficha
            </button>
          </div>
        }
      </app-modal-dialog>
    </div>
  `,
  styles: [`
    .inv-filters {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .search-field {
      flex: 1;
      min-width: 260px;
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 8px 12px;
      color: #64748B;

      input {
        border: none;
        outline: none;
        background: transparent;
        width: 100%;
        font-size: 13px;
        color: #0F172A;
      }
    }

    .location-pills {
      display: flex;
      align-items: center;
      gap: 4px;
      background-color: #F1F5F9;
      padding: 4px;
      border-radius: 8px;
    }

    .loc-btn {
      border: none;
      background: transparent;
      padding: 6px 12px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      color: #64748B;
      cursor: pointer;

      &.active {
        background-color: #FFFFFF;
        color: #0F172A;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
      }
    }

    .qa-select {
      width: auto;
      min-width: 180px;
      padding: 7px 12px;
      font-size: 12.5px;
    }

    .sub-meta {
      font-size: 11px;
      color: #64748B;
    }

    .heat-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
      font-weight: 700;
      color: #0F172A;
      background-color: #F8FAFC;
      padding: 2px 7px;
      border-radius: 5px;
      border: 1px solid #E2E8F0;
    }

    .muted-slash {
      color: #94A3B8;
      font-size: 11.5px;
    }

    .ot-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
      font-weight: 600;
      color: #1D4ED8;
      background-color: #DBEAFE;
      padding: 2px 8px;
      border-radius: 9999px;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 14px;

      .detail-box {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .detail-full {
        grid-column: 1 / -1;
      }
      .d-label {
        font-size: 11px;
        color: #64748B;
      }
      strong {
        font-size: 13px;
        color: #0F172A;
      }
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid #E2E8F0;
    }
  `]
})
export class InventarioComponent implements OnInit {
  private readonly inventarioService = inject(InventarioService);
  private readonly dashboardService = inject(DashboardService);
  private readonly toastService = inject(ToastService);

  readonly lotes = signal<LoteInventarioResponseDTO[]>([]);
  readonly search = signal<string>('');
  readonly ubicacionSeleccionada = signal<string>('Todos');
  readonly estadoSeleccionado = signal<string>('TODOS');
  readonly exportando = signal<boolean>(false);

  readonly showDetalleModal = signal<boolean>(false);
  readonly loteDetalle = signal<LoteInventarioResponseDTO | null>(null);

  readonly ubicaciones = ['Todos', 'Bahía A', 'Bahía B', 'Racks'];

  readonly pesoTotalDisponibleKg = computed(() =>
    this.lotes().reduce((acc, l) => acc + (l.pesoDisponibleKg || 0), 0)
  );

  readonly pesoLiberadoKg = computed(() =>
    this.lotes()
      .filter(l => l.estadoQa === 'LIBERADO')
      .reduce((acc, l) => acc + (l.pesoDisponibleKg || 0), 0)
  );

  readonly lotesLiberadosCount = computed(
    () => this.lotes().filter(l => l.estadoQa === 'LIBERADO').length
  );

  readonly pesoCuarentenaKg = computed(() =>
    this.lotes()
      .filter(l => l.estadoQa === 'CUARENTENA')
      .reduce((acc, l) => acc + (l.pesoDisponibleKg || 0), 0)
  );

  readonly lotesCuarentenaCount = computed(
    () => this.lotes().filter(l => l.estadoQa === 'CUARENTENA').length
  );

  constructor() {
    effect(
      () => {
        const globalQuery = this.dashboardService.globalSearchSignal();
        if (globalQuery && globalQuery !== this.search()) {
          this.search.set(globalQuery);
          this.consultarApi();
        }
      },
      { allowSignalWrites: true }
    );
  }

  ngOnInit(): void {
    this.consultarApi();
  }

  onSearchChange(val: string): void {
    this.search.set(val);
    this.consultarApi();
  }

  cambiarUbicacion(ubicacion: string): void {
    this.ubicacionSeleccionada.set(ubicacion);
    this.consultarApi();
  }

  cambiarEstadoQa(estado: string): void {
    this.estadoSeleccionado.set(estado);
    this.consultarApi();
  }

  consultarApi(): void {
    const est =
      this.estadoSeleccionado() === 'TODOS'
        ? null
        : (this.estadoSeleccionado() as EstadoQa);

    this.inventarioService
      .listarInventario(this.search(), this.ubicacionSeleccionada(), est)
      .subscribe({
        next: data => this.lotes.set(data)
      });
  }

  descargarCsv(): void {
    this.exportando.set(true);
    this.inventarioService.exportarCsv().subscribe({
      next: blob => {
        this.exportando.set(false);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'inventario_steelops.csv';
        a.click();
        window.URL.revokeObjectURL(url);
        this.toastService.success(
          'Exportación CSV completada',
          'Se descargó el archivo inventario_steelops.csv con todas las coladas.'
        );
      },
      error: () => {
        this.exportando.set(false);
      }
    });
  }

  verDetalleLote(lote: LoteInventarioResponseDTO): void {
    this.loteDetalle.set(lote);
    this.showDetalleModal.set(true);
  }
}
