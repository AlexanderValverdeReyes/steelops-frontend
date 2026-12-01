import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DespachoService } from '../../core/services/despacho.service';
import { InventarioService } from '../../core/services/inventario.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  DespachoResponseDTO,
  LoteInventarioResponseDTO,
  OrdenTrabajoResponseDTO
} from '../../core/models/steelops.models';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ModalDialogComponent } from '../../shared/components/modal-dialog/modal-dialog.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

interface LoteSeleccionableDespacho {
  lote: LoteInventarioResponseDTO;
  selected: boolean;
  longitudRetiradaM: number;
}

@Component({
  selector: 'app-despachos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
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
          <h1 class="page-title">Despachos y Vales de Salida a Obra</h1>
          <p class="page-subtitle">
            Emisión de vales vinculados a Órdenes de Trabajo (OT) con descuento automático de stock
          </p>
        </div>
      </div>

      <!-- 4 Top KPI Cards -->
      <div class="kpi-grid-4">
        <app-kpi-card
          title="Vales de salida emitidos"
          [value]="despachos().length"
          unit="vales"
          subtitle="Histórico acumulado 2026"
          icon="file-text"
          tone="default"
          badgeStatus="EMITIDO"
          badgeLabel="Emitido"
        ></app-kpi-card>

        <app-kpi-card
          title="Peso total despachado"
          [value]="pesoTotalDespachadoKg() | number:'1.0-0'"
          unit="kg"
          [subtitle]="(pesoTotalDespachadoKg() / 1000 | number:'1.1-1') + ' T entregadas a obra'"
          icon="truck"
          tone="success"
          badgeStatus="EN RUTA"
          badgeLabel="En ruta"
        ></app-kpi-card>

        <app-kpi-card
          title="Órdenes de Trabajo activas"
          [value]="ordenesTrabajo().length"
          unit="proyectos"
          subtitle="Frentes de montaje vigentes"
          icon="layers"
          tone="info"
          badgeStatus="EN CURSO"
          badgeLabel="En curso"
        ></app-kpi-card>

        <app-kpi-card
          title="Lotes liberados disponibles"
          [value]="lotesDisponiblesParaDespacho().length"
          unit="lotes"
          subtitle="Con MTR validado para retiro"
          icon="shield-check"
          tone="success"
          badgeStatus="LIBERADO"
          badgeLabel="Liberado"
        ></app-kpi-card>
      </div>

      <!-- Historical Table of Emitted Vouchers -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Histórico de vales emitidos</h2>
            <p class="card-subtitle">Trazabilidad de entregas hacia proyectos y talleres</p>
          </div>
        </div>

        <div tabindex="0" role="region" aria-label="Vales de salida emitidos" class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>N° Vale</th>
                <th>OT / Proyecto</th>
                <th>Supervisor</th>
                <th class="col-numeric">Peso Total</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th class="col-actions">Detalle</th>
              </tr>
            </thead>
            <tbody>
              @for (d of despachos(); track d.id) {
                <tr>
                  <td class="col-code">{{ d.codigoVale }}</td>
                  <td>
                    <strong>{{ d.codigoOt }} — {{ d.nombreProyecto }}</strong>
                    <div class="sub-meta">{{ d.cliente }}</div>
                  </td>
                  <td>{{ d.supervisorResponsable }}</td>
                  <td class="col-numeric">
                    <strong>{{ d.pesoTotalKg | number:'1.2-2' }} kg</strong>
                  </td>
                  <td class="col-code">{{ d.fechaDespacho | date:'dd/MM/yyyy HH:mm' }}</td>
                  <td>
                    <app-status-badge status="REGISTRADO" label="Registrado"></app-status-badge>
                  </td>
                  <td class="col-actions">
                    <button
                      type="button"
                      class="btn-secondary btn-sm"
                      (click)="verDetalleVale(d)"
                    >
                      Ver ({{ d.detalles.length }} ítems)
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty-table-state">
                    No se han emitido vales de salida aún.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Bottom Card: "Preparación de salida" (Reactive Form) -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Preparación de salida</h2>
            <p class="card-subtitle">
              Seleccione la Orden de Trabajo, el supervisor responsable y los lotes LIBERADOS a despachar
            </p>
          </div>
          <span class="badge badge-success tabular-nums">
            Seleccionados: {{ itemsSeleccionadosCount() }} lotes ({{ pesoEstimadoSeleccionKg() | number:'1.0-0' }} kg)
          </span>
        </div>

        <form [formGroup]="despachoForm" (ngSubmit)="emitirValeSalida()" novalidate>
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label" for="ordenTrabajoId">Orden de Trabajo (OT) *</label>
              <select id="ordenTrabajoId" class="form-control" formControlName="ordenTrabajoId">
                <option [ngValue]="null">-- Seleccione OT / Proyecto --</option>
                @for (ot of ordenesTrabajo(); track ot.id) {
                  <option [ngValue]="ot.id">
                    {{ ot.codigoOt }} — {{ ot.nombreProyecto }} ({{ ot.cliente }})
                  </option>
                }
              </select>
              @if (despachoForm.controls.ordenTrabajoId.invalid && despachoForm.controls.ordenTrabajoId.touched) {
                <span class="form-error">Selecciona la Orden de Trabajo de destino.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="supervisorResponsable">Supervisor responsable *</label>
              <input
                id="supervisorResponsable"
                type="text"
                class="form-control"
                formControlName="supervisorResponsable"
                placeholder="Ej. Téc. Jorge Huamán Chávez"
              />
              @if (despachoForm.controls.supervisorResponsable.invalid && despachoForm.controls.supervisorResponsable.touched) {
                <span class="form-error">El supervisor responsable es obligatorio.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="observaciones">Observaciones / Guía de remisión</label>
              <input
                id="observaciones"
                type="text"
                class="form-control"
                formControlName="observaciones"
                placeholder="Ej. Despacho prioritario hacia frente de montaje..."
              />
            </div>
          </div>

          <div class="lotes-selection-box">
            <div class="ls-header">
              <span>Lotes en estado LIBERADO disponibles en patio</span>
              <span class="ls-sub">Marque los lotes e indique los metros a retirar</span>
            </div>

            <div tabindex="0" role="region" aria-label="Selección de lotes liberados" class="table-wrapper">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 46px">Sel.</th>
                    <th>Lote</th>
                    <th>Perfil / Norma</th>
                    <th>Colada (Heat N°)</th>
                    <th>Ubicación</th>
                    <th class="col-numeric">Long. Disponible</th>
                    <th class="col-numeric">Peso Disponible</th>
                    <th style="width: 170px">Longitud a retirar (m)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of filasLotes(); track row.lote.id) {
                    <tr [class.selected-row]="row.selected">
                      <td>
                        <input
                          type="checkbox"
                          [checked]="row.selected"
                          (change)="toggleLoteSelection(row, $any($event.target).checked)"
                          [attr.aria-label]="'Seleccionar lote ' + row.lote.codigoLote"
                        />
                      </td>
                      <td class="col-code">{{ row.lote.codigoLote }}</td>
                      <td>
                        <strong>{{ row.lote.tipoPerfil }}</strong>
                        <span class="sub-inline"> · {{ row.lote.normaAstm }}</span>
                      </td>
                      <td class="col-code">{{ row.lote.coladaHeatNumber }}</td>
                      <td>{{ row.lote.ubicacionPatio }}</td>
                      <td class="col-numeric">{{ row.lote.longitudDisponibleM | number:'1.2-2' }} m</td>
                      <td class="col-numeric">{{ row.lote.pesoDisponibleKg | number:'1.0-0' }} kg</td>
                      <td>
                        <input
                          type="number"
                          step="0.5"
                          min="0.1"
                          [max]="row.lote.longitudDisponibleM"
                          class="form-control input-compact tabular-nums"
                          [disabled]="!row.selected"
                          [ngModel]="row.longitudRetiradaM"
                          [ngModelOptions]="{ standalone: true }"
                          (ngModelChange)="updateRowLongitud(row, $event)"
                        />
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="8" class="empty-table-state">
                        No hay lotes LIBERADOS con stock disponible en este momento.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div class="prep-footer">
            <span class="prep-hint">
              Al emitir el vale se descontará inmediatamente el stock en inventario y se registrará en auditoría.
            </span>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="despachoForm.invalid || itemsSeleccionadosCount() === 0 || enviando()"
            >
              <app-icon name="truck" [size]="16"></app-icon>
              <span>{{ enviando() ? 'Emitiendo vale...' : 'Emitir Vale de Salida' }}</span>
            </button>
          </div>
        </form>
      </section>

      <!-- Modal Detalle del Vale de Despacho -->
      <app-modal-dialog
        [isOpen]="showValeModal()"
        [title]="'Detalle de Vale de Salida · ' + (valeActual()?.codigoVale || '')"
        [subtitle]="(valeActual()?.codigoOt || '') + ' — ' + (valeActual()?.nombreProyecto || '')"
        maxWidth="600px"
        (closed)="showValeModal.set(false)"
      >
        @if (valeActual(); as v) {
          <div class="vale-meta tabular-nums">
            <div>
              <span>Cliente:</span>
              <strong>{{ v.cliente }}</strong>
            </div>
            <div>
              <span>Supervisor Responsable:</span>
              <strong>{{ v.supervisorResponsable }}</strong>
            </div>
            <div>
              <span>Peso Total Retirado:</span>
              <strong>{{ v.pesoTotalKg | number:'1.2-2' }} kg</strong>
            </div>
            <div>
              <span>Fecha de Emisión:</span>
              <strong>{{ v.fechaDespacho | date:'dd/MM/yyyy HH:mm' }}</strong>
            </div>
          </div>

          @if (v.observaciones) {
            <p class="vale-obs">{{ v.observaciones }}</p>
          }

          <div class="table-wrapper" style="margin-top: 12px">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Perfil</th>
                  <th>Colada</th>
                  <th class="col-numeric">Long. Retirada</th>
                  <th class="col-numeric">Peso Retirado</th>
                </tr>
              </thead>
              <tbody>
                @for (det of v.detalles; track det.id) {
                  <tr>
                    <td class="col-code">{{ det.codigoLote }}</td>
                    <td>{{ det.tipoPerfil }} ({{ det.normaAstm }})</td>
                    <td class="col-code">{{ det.coladaHeatNumber }}</td>
                    <td class="col-numeric">{{ det.longitudRetiradaM | number:'1.2-2' }} m</td>
                    <td class="col-numeric">{{ det.pesoRetiradoKg | number:'1.2-2' }} kg</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-primary" (click)="showValeModal.set(false)">
              Cerrar comprobante
            </button>
          </div>
        }
      </app-modal-dialog>
    </div>
  `,
  styles: [`
    .sub-meta {
      font-size: 11px;
      color: #64748B;
    }

    .sub-inline {
      font-size: 11.5px;
      color: #64748B;
    }

    .form-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;

      @media (max-width: 960px) {
        grid-template-columns: 1fr;
      }
    }

    .lotes-selection-box {
      margin-top: 8px;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      overflow: hidden;
    }

    .ls-header {
      padding: 10px 14px;
      background-color: #F8FAFC;
      border-bottom: 1px solid #E2E8F0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12.5px;
      font-weight: 700;
      color: #0F172A;

      .ls-sub {
        font-size: 11.5px;
        font-weight: 500;
        color: #64748B;
      }
    }

    .selected-row {
      background-color: #F8FAFC;
    }

    .input-compact {
      padding: 5px 8px;
      font-size: 12.5px;
    }

    .prep-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid #E2E8F0;

      .prep-hint {
        font-size: 12px;
        color: #64748B;
      }
    }

    .vale-meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 12px;
      font-size: 12.5px;

      span {
        display: block;
        font-size: 11px;
        color: #64748B;
      }
      strong {
        color: #0F172A;
      }
    }

    .vale-obs {
      margin-top: 10px;
      font-size: 12px;
      color: #475569;
      background-color: #F1F5F9;
      padding: 8px 12px;
      border-radius: 6px;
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
export class DespachosComponent implements OnInit {
  private readonly despachoService = inject(DespachoService);
  private readonly inventarioService = inject(InventarioService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly despachos = signal<DespachoResponseDTO[]>([]);
  readonly ordenesTrabajo = signal<OrdenTrabajoResponseDTO[]>([]);
  readonly filasLotes = signal<LoteSeleccionableDespacho[]>([]);
  readonly enviando = signal<boolean>(false);

  readonly showValeModal = signal<boolean>(false);
  readonly valeActual = signal<DespachoResponseDTO | null>(null);

  readonly pesoTotalDespachadoKg = computed(() =>
    this.despachos().reduce((acc, d) => acc + (d.pesoTotalKg || 0), 0)
  );

  readonly lotesDisponiblesParaDespacho = computed(() =>
    this.filasLotes().map(f => f.lote)
  );

  readonly itemsSeleccionadosCount = computed(
    () => this.filasLotes().filter(f => f.selected && f.longitudRetiradaM > 0).length
  );

  readonly pesoEstimadoSeleccionKg = computed(() =>
    this.filasLotes()
      .filter(f => f.selected && f.longitudRetiradaM > 0)
      .reduce((acc, f) => {
        const prop =
          f.lote.longitudDisponibleM > 0
            ? f.longitudRetiradaM / f.lote.longitudDisponibleM
            : 0;
        return acc + f.lote.pesoDisponibleKg * prop;
      }, 0)
  );

  readonly despachoForm = this.fb.nonNullable.group({
    ordenTrabajoId: [null as number | null, [Validators.required]],
    supervisorResponsable: ['Téc. Jorge Huamán Chávez', [Validators.required]],
    observaciones: ['Despacho de perfiles estructurales con certificado MTR validado.']
  });

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (user?.nombreCompleto) {
      this.despachoForm.patchValue({ supervisorResponsable: user.nombreCompleto });
    }
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.despachoService.listarDespachos().subscribe({
      next: lista => this.despachos.set(lista)
    });

    this.despachoService.listarOrdenesTrabajo().subscribe({
      next: ots => {
        this.ordenesTrabajo.set(ots);
        if (ots.length > 0 && !this.despachoForm.value.ordenTrabajoId) {
          this.despachoForm.patchValue({ ordenTrabajoId: ots[0].id });
        }
      }
    });

    this.inventarioService.listarInventario(null, null, 'LIBERADO').subscribe({
      next: lotes => {
        const conStock = lotes.filter(
          l => l.estadoQa === 'LIBERADO' && (l.longitudDisponibleM || 0) > 0
        );
        this.filasLotes.set(
          conStock.map((l, idx) => ({
            lote: l,
            selected: idx === 0,
            longitudRetiradaM: Math.min(3.0, l.longitudDisponibleM)
          }))
        );
      }
    });
  }

  toggleLoteSelection(row: LoteSeleccionableDespacho, checked: boolean): void {
    this.filasLotes.update(list =>
      list.map(item =>
        item.lote.id === row.lote.id ? { ...item, selected: checked } : item
      )
    );
  }

  updateRowLongitud(row: LoteSeleccionableDespacho, value: number): void {
    const clamped = Math.max(0.1, Math.min(Number(value) || 0, row.lote.longitudDisponibleM));
    this.filasLotes.update(list =>
      list.map(item =>
        item.lote.id === row.lote.id ? { ...item, longitudRetiradaM: clamped } : item
      )
    );
  }

  emitirValeSalida(): void {
    if (this.despachoForm.invalid || !this.despachoForm.value.ordenTrabajoId) {
      this.despachoForm.markAllAsTouched();
      return;
    }

    const seleccionados = this.filasLotes().filter(
      f => f.selected && f.longitudRetiradaM > 0
    );
    if (seleccionados.length === 0) {
      this.toastService.warning(
        'Sin lotes seleccionados',
        'Selecciona al menos un lote LIBERADO para emitir el vale.'
      );
      return;
    }

    this.enviando.set(true);
    const raw = this.despachoForm.getRawValue();

    this.despachoService
      .crearDespacho({
        ordenTrabajoId: Number(raw.ordenTrabajoId),
        supervisorResponsable: raw.supervisorResponsable,
        observaciones: raw.observaciones,
        items: seleccionados.map(s => ({
          loteId: s.lote.id,
          longitudRetiradaM: s.longitudRetiradaM
        }))
      })
      .subscribe({
        next: creado => {
          this.enviando.set(false);
          this.toastService.success(
            `Vale ${creado.codigoVale} emitido`,
            `Se despacharon ${creado.pesoTotalKg} kg hacia ${creado.codigoOt}.`
          );
          this.cargarDatos();
        },
        error: () => {
          this.enviando.set(false);
        }
      });
  }

  verDetalleVale(despacho: DespachoResponseDTO): void {
    this.valeActual.set(despacho);
    this.showValeModal.set(true);
  }
}
