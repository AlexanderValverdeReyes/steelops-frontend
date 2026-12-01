import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { QaQcService } from '../../core/services/qa-qc.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  EstadoQa,
  InspeccionQaQcResponseDTO
} from '../../core/models/steelops.models';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ModalDialogComponent } from '../../shared/components/modal-dialog/modal-dialog.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

@Component({
  selector: 'app-qa-qc',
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
          <h1 class="page-title">Recepción y Control de Calidad (QA/QC)</h1>
          <p class="page-subtitle">
            Inspección metalúrgica por colada (Heat Number), validación de Certificados MTR y emisión de RNC
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn-secondary btn-sm" (click)="cargarInspecciones()">
            <app-icon name="refresh-cw" [size]="14"></app-icon>
            <span>Refrescar lotes</span>
          </button>
        </div>
      </div>

      <!-- 2-Column Layout: 72% Left Table / 28% Right 3 KPI Cards -->
      <div class="qa-layout">
        <!-- Left (72%): Inspection Table by Heat Number -->
        <section class="card">
          <div class="qa-toolbar">
            <div class="qa-search">
              <app-icon name="search" [size]="15"></app-icon>
              <input
                type="search"
                placeholder="Buscar por colada (HT-...), lote o perfil..."
                [ngModel]="busqueda()"
                (ngModelChange)="busqueda.set($event)"
              />
            </div>

            <div class="qa-filter-tabs">
              @for (tab of filterTabs; track tab.value) {
                <button
                  type="button"
                  class="tab-pill"
                  [class.active]="estadoFiltro() === tab.value"
                  (click)="cambiarFiltroEstado(tab.value)"
                >
                  {{ tab.label }}
                </button>
              }
            </div>
          </div>

          <div tabindex="0" role="region" aria-label="Inspecciones por colada" class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Colada (Heat N°)</th>
                  <th>Perfil / Norma ASTM</th>
                  <th class="col-numeric">Peso Disp.</th>
                  <th>Química / Fluencia</th>
                  <th>Estado QA</th>
                  <th>Inspector / Observación</th>
                  <th class="col-actions">Acciones QA/QC</th>
                </tr>
              </thead>
              <tbody>
                @for (item of inspeccionesFiltradas(); track item.loteId) {
                  <tr>
                    <td class="col-code">{{ item.codigoLote }}</td>
                    <td>
                      <span class="heat-pill">{{ item.coladaHeatNumber }}</span>
                    </td>
                    <td>
                      <strong>{{ item.tipoPerfil }}</strong>
                      <div class="sub-text">{{ item.normaAstm }} · {{ item.ubicacionPatio }}</div>
                    </td>
                    <td class="col-numeric">{{ item.pesoDisponibleKg | number:'1.0-0' }} kg</td>
                    <td class="tabular-nums">
                      @if (item.carbonoPct !== null && item.limiteFluenciaMpa !== null) {
                        <div class="chem-values">
                          <span>C: {{ item.carbonoPct | number:'1.2-2' }}% · Mn: {{ item.manganesoPct | number:'1.2-2' }}%</span>
                          <strong>{{ item.limiteFluenciaMpa | number:'1.0-0' }} MPa</strong>
                        </div>
                      } @else {
                        <span class="sub-text">Sin ensayo registrado</span>
                      }
                    </td>
                    <td>
                      <app-status-badge [status]="item.estadoQa"></app-status-badge>
                    </td>
                    <td>
                      <div class="inspector-cell">
                        <strong>{{ item.inspectorResponsable }}</strong>
                        @if (item.observacionesRnc) {
                          <span class="obs-text" [title]="item.observacionesRnc">
                            {{ item.observacionesRnc }}
                          </span>
                        }
                      </div>
                    </td>
                    <td class="col-actions">
                      <div class="qa-action-btns">
                        <button
                          type="button"
                          class="btn-success-outline btn-sm"
                          (click)="abrirModalMtr(item)"
                        >
                          Validar MTR
                        </button>
                        <button
                          type="button"
                          class="btn-danger-outline btn-sm"
                          (click)="abrirModalRnc(item)"
                        >
                          Reportar RNC
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="empty-table-state">
                      No se encontraron lotes para el estado o colada consultada.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <!-- Right (28%): 3 Quality KPI Cards -->
        <aside class="qa-kpi-sidebar">
          <app-kpi-card
            title="Pendientes de revisar"
            [value]="pendientesCount()"
            unit="lotes"
            subtitle="En cuarentena esperando MTR"
            icon="alert-triangle"
            tone="warning"
            badgeStatus="CUARENTENA"
            badgeLabel="Cuarentena"
          ></app-kpi-card>

          <app-kpi-card
            title="Certificados validados"
            [value]="validadosCount()"
            unit="MTRs"
            subtitle="Liberados para corte y obra"
            icon="shield-check"
            tone="success"
            badgeStatus="VALIDADO"
            badgeLabel="Validado"
          ></app-kpi-card>

          <app-kpi-card
            title="Trazabilidad completa %"
            [value]="(trazabilidadPct() | number:'1.0-1') + '%'"
            subtitle="Coladas con certificado MTR activo"
            icon="check-circle"
            tone="info"
            badgeStatus="EN CURSO"
            badgeLabel="Norma ASTM"
          ></app-kpi-card>

          <div class="card norm-reference-card">
            <h3 class="norm-ref-title">Parámetros ASTM de Referencia</h3>
            <div class="norm-ref-item">
              <strong>ASTM A36</strong>
              <span>%C máx: 0.26% · Fluencia mín: 250 MPa</span>
            </div>
            <div class="norm-ref-item">
              <strong>ASTM A572 Gr.50</strong>
              <span>%C máx: 0.23% · Fluencia mín: 345 MPa</span>
            </div>
          </div>
        </aside>
      </div>

      <!-- Modal 1: Validar MTR -->
      <app-modal-dialog
        [isOpen]="showMtrModal()"
        [title]="'Validar Certificado MTR · ' + (loteSeleccionado()?.codigoLote || '')"
        [subtitle]="'Colada ' + (loteSeleccionado()?.coladaHeatNumber || '') + ' · ' + (loteSeleccionado()?.normaAstm || '')"
        maxWidth="520px"
        (closed)="showMtrModal.set(false)"
      >
        <form [formGroup]="mtrForm" (ngSubmit)="confirmarValidarMtr()" novalidate>
          <div class="form-group">
            <label class="form-label" for="mtrInspector">Inspector QA/QC Responsable *</label>
            <input
              id="mtrInspector"
              type="text"
              class="form-control"
              formControlName="inspectorResponsable"
            />
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label" for="carbonoPct">% Carbono (%C) *</label>
              <input
                id="carbonoPct"
                type="number"
                step="0.01"
                class="form-control tabular-nums"
                formControlName="carbonoPct"
              />
              @if (mtrForm.controls.carbonoPct.invalid && mtrForm.controls.carbonoPct.touched) {
                <span class="form-error">Valor entre 0.01 y 1.50%</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="manganesoPct">% Manganeso (%Mn) *</label>
              <input
                id="manganesoPct"
                type="number"
                step="0.01"
                class="form-control tabular-nums"
                formControlName="manganesoPct"
              />
              @if (mtrForm.controls.manganesoPct.invalid && mtrForm.controls.manganesoPct.touched) {
                <span class="form-error">Valor requerido &gt;= 0</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="limiteFluenciaMpa">Fluencia (MPa) *</label>
              <input
                id="limiteFluenciaMpa"
                type="number"
                step="1"
                class="form-control tabular-nums"
                formControlName="limiteFluenciaMpa"
              />
              @if (mtrForm.controls.limiteFluenciaMpa.invalid && mtrForm.controls.limiteFluenciaMpa.touched) {
                <span class="form-error">Mínimo 200 MPa</span>
              }
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="mtrObs">Dictamen técnico MTR</label>
            <textarea
              id="mtrObs"
              rows="3"
              class="form-control"
              formControlName="observaciones"
              placeholder="Certificado MTR verificado conforme a norma ASTM..."
            ></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-secondary" (click)="showMtrModal.set(false)">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" [disabled]="submitting()">
              {{ submitting() ? 'Validando...' : 'Aprobar MTR y Liberar Lote' }}
            </button>
          </div>
        </form>
      </app-modal-dialog>

      <!-- Modal 2: Reportar RNC -->
      <app-modal-dialog
        [isOpen]="showRncModal()"
        [title]="'Emitir Reporte de No Conformidad (RNC) · ' + (loteSeleccionado()?.codigoLote || '')"
        [subtitle]="'Colada ' + (loteSeleccionado()?.coladaHeatNumber || '') + ' quedará bloqueada como RECHAZADO'"
        maxWidth="520px"
        (closed)="showRncModal.set(false)"
      >
        <form [formGroup]="rncForm" (ngSubmit)="confirmarRechazoRnc()" novalidate>
          <div class="form-group">
            <label class="form-label" for="rncInspector">Inspector QA/QC Responsable *</label>
            <input
              id="rncInspector"
              type="text"
              class="form-control"
              formControlName="inspectorResponsable"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="observacionesRnc">
              Motivo obligatorio de No Conformidad (RNC) *
            </label>
            <textarea
              id="observacionesRnc"
              rows="3"
              class="form-control"
              formControlName="observacionesRnc"
              placeholder="Describa la desviación química, fisura ultrasónica o discrepancia de colada..."
            ></textarea>
            @if (rncForm.controls.observacionesRnc.invalid && rncForm.controls.observacionesRnc.touched) {
              <span class="form-error">
                El motivo detallado de No Conformidad es estrictamente obligatorio (mín. 8 caracteres).
              </span>
            }
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label" for="rncC">% Carbono medido</label>
              <input id="rncC" type="number" step="0.01" class="form-control" formControlName="carbonoPct" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rncMn">% Manganeso medido</label>
              <input id="rncMn" type="number" step="0.01" class="form-control" formControlName="manganesoPct" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rncFluencia">Fluencia (MPa)</label>
              <input id="rncFluencia" type="number" step="1" class="form-control" formControlName="limiteFluenciaMpa" />
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-secondary" (click)="showRncModal.set(false)">
              Cancelar
            </button>
            <button type="submit" class="btn-danger-outline" [disabled]="submitting()">
              {{ submitting() ? 'Procesando RNC...' : 'Confirmar RNC y Rechazar Lote' }}
            </button>
          </div>
        </form>
      </app-modal-dialog>
    </div>
  `,
  styles: [`
    .qa-layout {
      display: grid;
      grid-template-columns: 72fr 28fr;
      gap: 18px;
      align-items: start;

      @media (max-width: 1120px) {
        grid-template-columns: 1fr;
      }
    }

    .qa-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .qa-search {
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 7px 12px;
      width: 300px;
      color: #64748B;

      input {
        border: none;
        background: transparent;
        outline: none;
        width: 100%;
        font-size: 12.5px;
        color: #0F172A;
      }
    }

    .qa-filter-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      background-color: #F1F5F9;
      padding: 4px;
      border-radius: 8px;
    }

    .tab-pill {
      border: none;
      background: transparent;
      padding: 6px 12px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      color: #64748B;
      cursor: pointer;
      transition: all 0.14s ease;

      &.active {
        background-color: #FFFFFF;
        color: #0F172A;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
      }
    }

    .heat-pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
      font-weight: 700;
      background-color: #F1F5F9;
      color: #0F172A;
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid #E2E8F0;
    }

    .sub-text {
      font-size: 11.5px;
      color: #64748B;
    }

    .chem-values {
      display: flex;
      flex-direction: column;
      font-size: 11.5px;
      color: #475569;

      strong {
        color: #0F172A;
      }
    }

    .inspector-cell {
      display: flex;
      flex-direction: column;
      max-width: 210px;
      font-size: 12px;

      .obs-text {
        font-size: 11px;
        color: #64748B;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .qa-action-btns {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .qa-kpi-sidebar {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .norm-reference-card {
      background-color: #F8FAFC;
      display: flex;
      flex-direction: column;
      gap: 10px;

      .norm-ref-title {
        font-size: 12.5px;
        font-weight: 700;
        color: #0F172A;
      }

      .norm-ref-item {
        display: flex;
        flex-direction: column;
        font-size: 12px;
        padding-top: 8px;
        border-top: 1px solid #E2E8F0;

        strong { color: #0F172A; }
        span { color: #64748B; font-size: 11.5px; }
      }
    }

    .form-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }

    .modal-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid #E2E8F0;
    }
  `]
})
export class QaQcComponent implements OnInit {
  private readonly qaQcService = inject(QaQcService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly todasInspecciones = signal<InspeccionQaQcResponseDTO[]>([]);
  readonly busqueda = signal<string>('');
  readonly estadoFiltro = signal<'TODOS' | EstadoQa>('TODOS');

  readonly loteSeleccionado = signal<InspeccionQaQcResponseDTO | null>(null);
  readonly showMtrModal = signal<boolean>(false);
  readonly showRncModal = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);

  readonly filterTabs: { label: string; value: 'TODOS' | EstadoQa }[] = [
    { label: 'Todos', value: 'TODOS' },
    { label: 'Cuarentena', value: 'CUARENTENA' },
    { label: 'Liberado', value: 'LIBERADO' },
    { label: 'Rechazado', value: 'RECHAZADO' }
  ];

  readonly mtrForm = this.fb.nonNullable.group({
    inspectorResponsable: ['Ing. Roberto Salazar Quispe', [Validators.required]],
    carbonoPct: [0.18, [Validators.required, Validators.min(0.01), Validators.max(1.5)]],
    manganesoPct: [1.20, [Validators.required, Validators.min(0.01), Validators.max(3.0)]],
    limiteFluenciaMpa: [360, [Validators.required, Validators.min(200), Validators.max(900)]],
    observaciones: ['Certificado MTR verificado conforme a especificación ASTM.']
  });

  readonly rncForm = this.fb.nonNullable.group({
    inspectorResponsable: ['Ing. Roberto Salazar Quispe', [Validators.required]],
    observacionesRnc: ['', [Validators.required, Validators.minLength(8)]],
    carbonoPct: [0.31],
    manganesoPct: [0.85],
    limiteFluenciaMpa: [215]
  });

  readonly inspeccionesFiltradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const est = this.estadoFiltro();
    return this.todasInspecciones().filter(item => {
      const matchEstado = est === 'TODOS' || item.estadoQa === est;
      const matchQuery =
        !q ||
        item.coladaHeatNumber.toLowerCase().includes(q) ||
        item.codigoLote.toLowerCase().includes(q) ||
        item.tipoPerfil.toLowerCase().includes(q) ||
        item.normaAstm.toLowerCase().includes(q);
      return matchEstado && matchQuery;
    });
  });

  readonly pendientesCount = computed(
    () => this.todasInspecciones().filter(i => i.estadoQa === 'CUARENTENA').length
  );

  readonly validadosCount = computed(
    () => this.todasInspecciones().filter(i => i.estadoQa === 'LIBERADO' && i.mtrAdjunto).length
  );

  readonly trazabilidadPct = computed(() => {
    const total = this.todasInspecciones().length;
    if (!total) return 0;
    return (this.validadosCount() / total) * 100;
  });

  ngOnInit(): void {
    this.cargarInspecciones();
  }

  cargarInspecciones(): void {
    this.qaQcService.listarInspecciones().subscribe({
      next: lista => this.todasInspecciones.set(lista)
    });
  }

  cambiarFiltroEstado(estado: 'TODOS' | EstadoQa): void {
    this.estadoFiltro.set(estado);
  }

  abrirModalMtr(item: InspeccionQaQcResponseDTO): void {
    this.loteSeleccionado.set(item);
    const currentUser = this.authService.getCurrentUser();
    const defaultFluencia = item.normaAstm.includes('572') ? 365 : 275;
    this.mtrForm.reset({
      inspectorResponsable: currentUser?.nombreCompleto || 'Ing. Roberto Salazar Quispe',
      carbonoPct: item.carbonoPct ?? 0.18,
      manganesoPct: item.manganesoPct ?? 1.22,
      limiteFluenciaMpa: item.limiteFluenciaMpa ?? defaultFluencia,
      observaciones: `Certificado MTR validado según ${item.normaAstm} para colada ${item.coladaHeatNumber}.`
    });
    this.showMtrModal.set(true);
  }

  confirmarValidarMtr(): void {
    const lote = this.loteSeleccionado();
    if (!lote || this.mtrForm.invalid) {
      this.mtrForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.qaQcService.validarMtr(lote.loteId, this.mtrForm.getRawValue()).subscribe({
      next: res => {
        this.submitting.set(false);
        this.showMtrModal.set(false);
        this.toastService.success(
          `Lote ${res.codigoLote} LIBERADO`,
          `Certificado MTR de colada ${res.coladaHeatNumber} validado exitosamente.`
        );
        this.cargarInspecciones();
      },
      error: () => {
        this.submitting.set(false);
      }
    });
  }

  abrirModalRnc(item: InspeccionQaQcResponseDTO): void {
    this.loteSeleccionado.set(item);
    const currentUser = this.authService.getCurrentUser();
    this.rncForm.reset({
      inspectorResponsable: currentUser?.nombreCompleto || 'Ing. Roberto Salazar Quispe',
      observacionesRnc: '',
      carbonoPct: item.carbonoPct ?? 0.31,
      manganesoPct: item.manganesoPct ?? 0.85,
      limiteFluenciaMpa: item.limiteFluenciaMpa ?? 215
    });
    this.showRncModal.set(true);
  }

  confirmarRechazoRnc(): void {
    const lote = this.loteSeleccionado();
    if (!lote || this.rncForm.invalid) {
      this.rncForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.qaQcService.rechazarRnc(lote.loteId, this.rncForm.getRawValue()).subscribe({
      next: res => {
        this.submitting.set(false);
        this.showRncModal.set(false);
        this.toastService.warning(
          `RNC emitido en lote ${res.codigoLote}`,
          `Colada ${res.coladaHeatNumber} marcada como RECHAZADO.`
        );
        this.cargarInspecciones();
      },
      error: () => {
        this.submitting.set(false);
      }
    });
  }
}
