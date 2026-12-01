import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ImportacionService } from '../../core/services/importacion.service';
import { ToastService } from '../../core/services/toast.service';
import {
  EstadoAduanero,
  ExpedienteImportacionResponseDTO,
  ImportacionResponseDTO
} from '../../core/models/steelops.models';
import { KanbanCardComponent } from '../../shared/components/kanban-card/kanban-card.component';
import { ModalDialogComponent } from '../../shared/components/modal-dialog/modal-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

interface KanbanColumnDef {
  key: EstadoAduanero;
  title: string;
  subtitle: string;
}

@Component({
  selector: 'app-importaciones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    KanbanCardComponent,
    ModalDialogComponent,
    StatusBadgeComponent,
    AppIconComponent
  ],
  template: `
    <div class="page-container">
      <!-- Header & Top Actions -->
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Importaciones y tráfico marítimo</h1>
          <p class="page-subtitle">
            Control Kanban de embarques, desaduanaje DUA/BL en Puerto del Callao y descarga a patio
          </p>
        </div>

        <div class="page-actions">
          <div class="filter-box">
            <app-icon name="search" [size]="14"></app-icon>
            <input
              type="search"
              placeholder="Filtrar por código, proveedor, DUA..."
              [ngModel]="filtroTexto()"
              (ngModelChange)="filtroTexto.set($event)"
            />
          </div>

          <select
            class="form-control filter-select"
            [ngModel]="filtroNorma()"
            (ngModelChange)="filtroNorma.set($event)"
            aria-label="Filtrar por norma ASTM"
          >
            <option value="TODAS">Todas las normas</option>
            <option value="ASTM A36">ASTM A36</option>
            <option value="ASTM A572 Gr.50">ASTM A572 Gr.50</option>
          </select>

          <button type="button" class="btn-primary" (click)="abrirModalNueva()">
            <app-icon name="plus" [size]="16"></app-icon>
            <span>+ Nueva importación</span>
          </button>
        </div>
      </div>

      <!-- 4-Column Kanban Board -->
      <div class="kanban-board">
        @for (col of kanbanColumns; track col.key) {
          <section class="kanban-column">
            <div class="kanban-col-header">
              <div>
                <h2 class="kanban-col-title">{{ col.title }}</h2>
                <span class="kanban-col-sub">{{ col.subtitle }}</span>
              </div>
              <div class="kanban-col-counters tabular-nums">
                <span class="col-count-pill">{{ getByEstado(col.key).length }}</span>
                <span class="col-ton-pill">{{ getToneladasByEstado(col.key) | number:'1.0-1' }} T</span>
              </div>
            </div>

            <div class="kanban-col-body">
              @for (imp of getByEstado(col.key); track imp.id) {
                <app-kanban-card
                  [importacion]="imp"
                  [advancing]="advancingId() === imp.id"
                  (viewExpediente)="verExpediente($event)"
                  (advanceStage)="avanzarEtapa($event)"
                ></app-kanban-card>
              } @empty {
                <div class="kanban-empty">
                  Sin embarques en esta etapa
                </div>
              }
            </div>
          </section>
        }
      </div>

      <!-- Bottom Table: "Próximos arribos" -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Próximos arribos y resumen de embarques</h2>
            <p class="card-subtitle">
              Consolidado documental de manifiestos marítimos y estado aduanero actual
            </p>
          </div>
          <span class="badge badge-info tabular-nums">
            Total acumulado: {{ totalToneladasGlobal() | number:'1.1-1' }} T
          </span>
        </div>

        <div tabindex="0" role="region" aria-label="Próximos arribos" class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Proveedor / País</th>
                <th>Material Estructural</th>
                <th>Norma ASTM</th>
                <th class="col-numeric">Toneladas</th>
                <th>DUA / DAM</th>
                <th>Bill of Lading</th>
                <th>Incoterm</th>
                <th class="col-numeric">Días Puerto</th>
                <th>Estado</th>
                <th class="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (imp of importacionesFiltradas(); track imp.id) {
                <tr>
                  <td class="col-code">{{ imp.codigoImp }}</td>
                  <td>
                    <strong>{{ imp.proveedor }}</strong>
                    <div class="sub-cell">{{ imp.paisOrigen }}</div>
                  </td>
                  <td>{{ imp.tipoMaterial }}</td>
                  <td>{{ imp.normaAstm }}</td>
                  <td class="col-numeric">{{ imp.toneladas | number:'1.1-1' }} T</td>
                  <td class="col-code">{{ imp.dua }}</td>
                  <td class="col-code">{{ imp.bl }}</td>
                  <td>
                    <span class="badge badge-neutral">{{ imp.incoterm }}</span>
                  </td>
                  <td class="col-numeric">
                    <span [class.text-danger-bold]="imp.enRiesgoDemora">
                      {{ imp.diasEnPuerto }} días
                    </span>
                  </td>
                  <td>
                    @if (imp.enRiesgoDemora) {
                      <app-status-badge status="EN RIESGO" label="En riesgo"></app-status-badge>
                    } @else {
                      <app-status-badge [status]="imp.estadoAduanero"></app-status-badge>
                    }
                  </td>
                  <td class="col-actions">
                    <div class="row-btns">
                      <button
                        type="button"
                        class="btn-secondary btn-sm"
                        (click)="verExpediente(imp)"
                      >
                        Expediente
                      </button>
                      @if (imp.estadoAduanero !== 'CONCLUIDO') {
                        <button
                          type="button"
                          class="btn-primary btn-sm"
                          [disabled]="advancingId() === imp.id"
                          (click)="avanzarEtapa(imp)"
                        >
                          Avanzar →
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="11" class="empty-table-state">
                    No se encontraron embarques con el criterio aplicado.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Modal 1: + Nueva Importación (ReactiveForm) -->
      <app-modal-dialog
        [isOpen]="showNuevaModal()"
        title="Registrar nueva importación marítima"
        subtitle="El embarque ingresará inicialmente en la etapa Tránsito Marítimo"
        maxWidth="580px"
        (closed)="showNuevaModal.set(false)"
      >
        <form [formGroup]="nuevaForm" (ngSubmit)="guardarNuevaImportacion()" novalidate>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="proveedor">Proveedor Siderúrgico *</label>
              <input
                id="proveedor"
                type="text"
                class="form-control"
                formControlName="proveedor"
                placeholder="Ej. Gerdau Corsa, POSCO, ArcelorMittal"
              />
              @if (nuevaForm.controls.proveedor.invalid && nuevaForm.controls.proveedor.touched) {
                <span class="form-error">El proveedor es obligatorio.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="paisOrigen">País de origen *</label>
              <input
                id="paisOrigen"
                type="text"
                class="form-control"
                formControlName="paisOrigen"
                placeholder="Ej. Brasil, Corea del Sur, España"
              />
              @if (nuevaForm.controls.paisOrigen.invalid && nuevaForm.controls.paisOrigen.touched) {
                <span class="form-error">El país de origen es obligatorio.</span>
              }
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="tipoMaterial">Tipo de perfil / material *</label>
              <input
                id="tipoMaterial"
                type="text"
                class="form-control"
                formControlName="tipoMaterial"
                placeholder="Ej. Viga W14x30, Plancha 16mm"
              />
              @if (nuevaForm.controls.tipoMaterial.invalid && nuevaForm.controls.tipoMaterial.touched) {
                <span class="form-error">Especifica el perfil o material.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="normaAstm">Norma ASTM *</label>
              <select id="normaAstm" class="form-control" formControlName="normaAstm">
                <option value="ASTM A572 Gr.50">ASTM A572 Gr.50</option>
                <option value="ASTM A36">ASTM A36</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="toneladas">Toneladas métricas (T) *</label>
              <input
                id="toneladas"
                type="number"
                step="0.5"
                class="form-control"
                formControlName="toneladas"
              />
              @if (nuevaForm.controls.toneladas.invalid && nuevaForm.controls.toneladas.touched) {
                <span class="form-error">Ingresa un tonelaje mayor a 0.</span>
              }
            </div>

            <div class="form-group">
              <label class="form-label" for="incoterm">Incoterm 2020 *</label>
              <select id="incoterm" class="form-control" formControlName="incoterm">
                <option value="CIF">CIF (Cost, Insurance & Freight)</option>
                <option value="FOB">FOB (Free On Board)</option>
                <option value="CFR">CFR (Cost & Freight)</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="dua">N° DUA / DAM (Opcional)</label>
              <input
                id="dua"
                type="text"
                class="form-control"
                formControlName="dua"
                placeholder="Ej. 118-2026-10-045120"
              />
            </div>

            <div class="form-group">
              <label class="form-label" for="bl">N° Bill of Lading (Opcional)</label>
              <input
                id="bl"
                type="text"
                class="form-control"
                formControlName="bl"
                placeholder="Ej. MAEU-2026-9951"
              />
            </div>
          </div>

          <div class="modal-actions">
            <button
              type="button"
              class="btn-secondary"
              (click)="showNuevaModal.set(false)"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="submitting()"
            >
              {{ submitting() ? 'Registrando...' : 'Registrar embarque' }}
            </button>
          </div>
        </form>
      </app-modal-dialog>

      <!-- Modal 2: Expediente Documental DUA/BL/Packing List -->
      <app-modal-dialog
        [isOpen]="showExpedienteModal()"
        [title]="'Expediente Aduanero · ' + (expedienteActual()?.codigoImp || '')"
        [subtitle]="(expedienteActual()?.proveedor || '') + ' (' + (expedienteActual()?.paisOrigen || '') + ')'"
        maxWidth="620px"
        (closed)="showExpedienteModal.set(false)"
      >
        @if (expedienteActual(); as exp) {
          <div class="expediente-grid tabular-nums">
            <div class="exp-item">
              <span class="exp-label">Material / Norma</span>
              <strong>{{ exp.tipoMaterial }} · {{ exp.normaAstm }}</strong>
            </div>
            <div class="exp-item">
              <span class="exp-label">Peso / Valor CIF Estimado</span>
              <strong>{{ exp.toneladas | number:'1.1-1' }} T · USD {{ exp.valorEstimadoUsd | number:'1.2-2' }}</strong>
            </div>
            <div class="exp-item">
              <span class="exp-label">Declaración DUA / DAM</span>
              <strong class="col-code">{{ exp.dua }}</strong>
            </div>
            <div class="exp-item">
              <span class="exp-label">Bill of Lading (B/L)</span>
              <strong class="col-code">{{ exp.bl }}</strong>
            </div>
            <div class="exp-item">
              <span class="exp-label">Packing List</span>
              <strong class="col-code">{{ exp.packingList }}</strong>
            </div>
            <div class="exp-item">
              <span class="exp-label">Factura Internacional</span>
              <strong class="col-code">{{ exp.facturaCif }}</strong>
            </div>
            <div class="exp-item exp-full">
              <span class="exp-label">Puerto de Destino y Agencia de Aduana</span>
              <strong>{{ exp.puertoDestino }} — {{ exp.agenteAduanal }}</strong>
            </div>
          </div>

          <div class="checklist-box">
            <h3 class="checklist-title">Checklist Documental de Nacionalización</h3>
            <ul class="checklist-items">
              @for (doc of exp.checklistDocumental; track doc) {
                <li>
                  <app-icon name="check-circle" [size]="15"></app-icon>
                  <span>{{ doc }}</span>
                </li>
              }
            </ul>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-primary" (click)="showExpedienteModal.set(false)">
              Cerrar expediente
            </button>
          </div>
        }
      </app-modal-dialog>
    </div>
  `,
  styles: [`
    .filter-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 7px 12px;
      width: 250px;
      color: #64748B;

      input {
        border: none;
        outline: none;
        width: 100%;
        font-size: 12.5px;
        color: #0F172A;
        background: transparent;
      }
    }

    .filter-select {
      width: auto;
      min-width: 165px;
      padding: 7px 12px;
      font-size: 12.5px;
    }

    .kanban-board {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      align-items: start;

      @media (max-width: 1200px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      @media (max-width: 680px) {
        grid-template-columns: 1fr;
      }
    }

    .kanban-column {
      background-color: #F1F5F9;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 420px;
    }

    .kanban-col-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      padding: 4px 4px 8px;
      border-bottom: 1px solid #E2E8F0;
    }

    .kanban-col-title {
      font-size: 13px;
      font-weight: 700;
      color: #0F172A;
    }

    .kanban-col-sub {
      font-size: 11px;
      color: #64748B;
      display: block;
    }

    .kanban-col-counters {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .col-count-pill {
      background-color: #0F172A;
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 9999px;
    }

    .col-ton-pill {
      background-color: #FFFFFF;
      border: 1px solid #CBD5E1;
      color: #475569;
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 9999px;
    }

    .kanban-col-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .kanban-empty {
      padding: 28px 12px;
      text-align: center;
      font-size: 12px;
      color: #64748B;
      border: 1px dashed #CBD5E1;
      border-radius: 8px;
    }

    .sub-cell {
      font-size: 11.5px;
      color: #64748B;
    }

    .text-danger-bold {
      color: #B91C1C;
      font-weight: 700;
    }

    .row-btns {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;

      @media (max-width: 520px) {
        grid-template-columns: 1fr;
      }
    }

    .modal-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid #E2E8F0;
    }

    .expediente-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 14px;

      .exp-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .exp-full {
        grid-column: 1 / -1;
      }
      .exp-label {
        font-size: 11px;
        color: #64748B;
        font-weight: 500;
      }
      strong {
        font-size: 12.5px;
        color: #0F172A;
      }
    }

    .checklist-box {
      margin-top: 16px;
    }

    .checklist-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #0F172A;
      margin-bottom: 10px;
    }

    .checklist-items {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 8px;

      li {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #15803D;
        background-color: #DCFCE7;
        padding: 8px 12px;
        border-radius: 8px;
        font-weight: 500;
      }
    }
  `]
})
export class ImportacionesComponent implements OnInit {
  private readonly importacionService = inject(ImportacionService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly importaciones = signal<ImportacionResponseDTO[]>([]);
  readonly filtroTexto = signal<string>('');
  readonly filtroNorma = signal<string>('TODAS');
  readonly advancingId = signal<number | null>(null);

  readonly showNuevaModal = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);

  readonly showExpedienteModal = signal<boolean>(false);
  readonly expedienteActual = signal<ExpedienteImportacionResponseDTO | null>(null);

  readonly kanbanColumns: KanbanColumnDef[] = [
    {
      key: 'TRANSITO_MARITIMO',
      title: 'Tránsito Marítimo',
      subtitle: 'Navegación internacional'
    },
    {
      key: 'ADUANA_AGENTE',
      title: 'Aduana / Agente',
      subtitle: 'Puerto del Callao · DAM'
    },
    {
      key: 'DESCARGA_PATIO',
      title: 'Descarga en Patio',
      subtitle: 'Genera lote en Cuarentena'
    },
    {
      key: 'CONCLUIDO',
      title: 'Concluido',
      subtitle: 'Expediente cerrado'
    }
  ];

  readonly nuevaForm = this.fb.nonNullable.group({
    proveedor: ['', [Validators.required, Validators.minLength(2)]],
    paisOrigen: ['', [Validators.required]],
    tipoMaterial: ['', [Validators.required]],
    normaAstm: ['ASTM A572 Gr.50', [Validators.required]],
    toneladas: [35.0, [Validators.required, Validators.min(0.5)]],
    incoterm: ['CIF', [Validators.required]],
    dua: [''],
    bl: ['']
  });

  readonly importacionesFiltradas = computed(() => {
    const q = this.filtroTexto().trim().toLowerCase();
    const norma = this.filtroNorma();
    return this.importaciones().filter(imp => {
      const matchNorma = norma === 'TODAS' || imp.normaAstm === norma;
      const matchText =
        !q ||
        imp.codigoImp.toLowerCase().includes(q) ||
        imp.proveedor.toLowerCase().includes(q) ||
        imp.paisOrigen.toLowerCase().includes(q) ||
        imp.tipoMaterial.toLowerCase().includes(q) ||
        (imp.dua || '').toLowerCase().includes(q) ||
        (imp.bl || '').toLowerCase().includes(q);
      return matchNorma && matchText;
    });
  });

  readonly totalToneladasGlobal = computed(() =>
    this.importacionesFiltradas().reduce((sum, i) => sum + (i.toneladas || 0), 0)
  );

  ngOnInit(): void {
    this.cargarImportaciones();
  }

  cargarImportaciones(): void {
    this.importacionService.listarTodas().subscribe({
      next: data => this.importaciones.set(data)
    });
  }

  getByEstado(estado: EstadoAduanero): ImportacionResponseDTO[] {
    return this.importacionesFiltradas().filter(i => i.estadoAduanero === estado);
  }

  getToneladasByEstado(estado: EstadoAduanero): number {
    return this.getByEstado(estado).reduce((acc, i) => acc + (i.toneladas || 0), 0);
  }

  abrirModalNueva(): void {
    this.nuevaForm.reset({
      proveedor: '',
      paisOrigen: '',
      tipoMaterial: '',
      normaAstm: 'ASTM A572 Gr.50',
      toneladas: 35.0,
      incoterm: 'CIF',
      dua: '',
      bl: ''
    });
    this.showNuevaModal.set(true);
  }

  guardarNuevaImportacion(): void {
    if (this.nuevaForm.invalid) {
      this.nuevaForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const payload = this.nuevaForm.getRawValue();
    this.importacionService.crearImportacion(payload).subscribe({
      next: creada => {
        this.submitting.set(false);
        this.showNuevaModal.set(false);
        this.toastService.success(
          `Embarque ${creada.codigoImp} registrado`,
          `${creada.proveedor} (${creada.toneladas} T) agregado a Tránsito Marítimo.`
        );
        this.cargarImportaciones();
      },
      error: () => {
        this.submitting.set(false);
      }
    });
  }

  avanzarEtapa(imp: ImportacionResponseDTO): void {
    this.advancingId.set(imp.id);
    this.importacionService.avanzarEstado(imp.id).subscribe({
      next: actualizada => {
        this.advancingId.set(null);
        if (actualizada.estadoAduanero === 'DESCARGA_PATIO') {
          this.toastService.info(
            `${actualizada.codigoImp} en Descarga en Patio`,
            `Se generó automáticamente un lote en CUARENTENA para inspección QA/QC.`
          );
        } else {
          this.toastService.success(
            `Etapa actualizada (${actualizada.codigoImp})`,
            `Nuevo estado aduanero: ${actualizada.estadoAduanero}`
          );
        }
        this.cargarImportaciones();
      },
      error: () => {
        this.advancingId.set(null);
      }
    });
  }

  verExpediente(imp: ImportacionResponseDTO): void {
    this.importacionService.obtenerExpediente(imp.id).subscribe({
      next: exp => {
        this.expedienteActual.set(exp);
        this.showExpedienteModal.set(true);
      }
    });
  }
}
