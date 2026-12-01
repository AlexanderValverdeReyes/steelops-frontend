import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { CorteService } from '../../core/services/corte.service';
import { InventarioService } from '../../core/services/inventario.service';
import { DespachoService } from '../../core/services/despacho.service';
import { ConfiguracionService } from '../../core/services/configuracion.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  LoteInventarioResponseDTO,
  OrdenTrabajoResponseDTO,
  RetazoUtilResponseDTO,
  ScrapAcumuladoResponseDTO
} from '../../core/models/steelops.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ModalDialogComponent } from '../../shared/components/modal-dialog/modal-dialog.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

@Component({
  selector: 'app-retazos',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    StatusBadgeComponent,
    ModalDialogComponent,
    AppIconComponent
  ],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Simulador de corte CNC y gestión de retazos</h1>
          <p class="page-subtitle">
            Clasificación automática de sobrante (Retazo Útil con herencia de colada vs. Chatarra/Scrap)
          </p>
        </div>
        <div class="page-actions">
          <span class="badge badge-info tabular-nums">
            Umbral vigente: &gt; {{ umbralRetazoM() | number:'1.2-2' }} m = Retazo útil
          </span>
        </div>
      </div>

      <!-- Top 2-Column Panel -->
      <div class="corte-top-grid">
        <!-- Left Card: Reactive Form "Ejecutar corte" -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Ejecutar corte</h2>
              <p class="card-subtitle">
                Solo se habilitan lotes en estado LIBERADO con longitud disponible &gt; 0 m
              </p>
            </div>
            <app-status-badge status="LIBERADO" label="Control QA Activo"></app-status-badge>
          </div>

          <form [formGroup]="corteForm" (ngSubmit)="onEjecutarCorte()" novalidate>
            <div class="form-group">
              <label class="form-label" for="loteId">
                <span>Seleccionar lote liberado *</span>
                <span class="form-hint tabular-nums">{{ lotesLiberadosDisponibles().length }} lotes aptos</span>
              </label>
              <select
                id="loteId"
                class="form-control"
                formControlName="loteId"
                (change)="onLoteChanged()"
              >
                <option [ngValue]="null">-- Seleccione un lote LIBERADO --</option>
                @for (lote of lotesLiberadosDisponibles(); track lote.id) {
                  <option [ngValue]="lote.id">
                    {{ lote.codigoLote }} · {{ lote.tipoPerfil }} ({{ lote.normaAstm }}) — Colada {{ lote.coladaHeatNumber }} · Disp: {{ lote.longitudDisponibleM | number:'1.2-2' }} m ({{ lote.pesoDisponibleKg | number:'1.0-0' }} kg)
                  </option>
                }
              </select>
            </div>

            @if (loteSeleccionadoActual(); as loteSel) {
              <div class="lote-preview-banner tabular-nums">
                <div>
                  <span class="lp-label">Colada original</span>
                  <strong class="col-code">{{ loteSel.coladaHeatNumber }}</strong>
                </div>
                <div>
                  <span class="lp-label">Longitud disponible</span>
                  <strong>{{ loteSel.longitudDisponibleM | number:'1.2-2' }} m</strong>
                </div>
                <div>
                  <span class="lp-label">Peso disponible</span>
                  <strong>{{ loteSel.pesoDisponibleKg | number:'1.0-0' }} kg</strong>
                </div>
                <div>
                  <span class="lp-label">Sobrante estimado</span>
                  <strong [class.text-scrap]="sobranteEstimadoM() <= umbralRetazoM()">
                    {{ sobranteEstimadoM() | number:'1.2-2' }} m
                    ({{ sobranteEstimadoM() > umbralRetazoM() ? 'RETAZO ÚTIL' : 'SCRAP' }})
                  </strong>
                </div>
              </div>
            }

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="longitudRequeridaM">
                  <span>Longitud requerida (m) *</span>
                  @if (loteSeleccionadoActual(); as l) {
                    <span class="form-hint tabular-nums">Máx: {{ l.longitudDisponibleM | number:'1.2-2' }} m</span>
                  }
                </label>
                <input
                  id="longitudRequeridaM"
                  type="number"
                  step="0.1"
                  class="form-control tabular-nums"
                  formControlName="longitudRequeridaM"
                  placeholder="Ej. 8.80"
                />
                @if (corteForm.controls.longitudRequeridaM.errors?.['required'] && corteForm.controls.longitudRequeridaM.touched) {
                  <span class="form-error">La longitud requerida es obligatoria.</span>
                }
                @if (corteForm.controls.longitudRequeridaM.errors?.['min'] && corteForm.controls.longitudRequeridaM.touched) {
                  <span class="form-error">La longitud requerida debe ser mayor a 0 m.</span>
                }
                @if (corteForm.errors?.['excedeLongitudDisponible']) {
                  <span class="form-error">
                    La longitud requerida ({{ corteForm.controls.longitudRequeridaM.value }} m) supera la longitud disponible del lote ({{ loteSeleccionadoActual()?.longitudDisponibleM }} m).
                  </span>
                }
              </div>

              <div class="form-group">
                <label class="form-label" for="otDestinoId">Orden de Trabajo (OT) *
                </label>
                <select id="otDestinoId" class="form-control" formControlName="otDestinoId">
                  <option [ngValue]="null">-- Seleccione OT destino --</option>
                  @for (ot of ordenesTrabajo(); track ot.id) {
                    <option [ngValue]="ot.id">
                      {{ ot.codigoOt }} — {{ ot.nombreProyecto }}
                    </option>
                  }
                </select>
                @if (corteForm.controls.otDestinoId.invalid && corteForm.controls.otDestinoId.touched) {
                  <span class="form-error">Selecciona la Orden de Trabajo de destino.</span>
                }
              </div>
            </div>

            <button
              type="submit"
              class="btn-primary full-width-btn"
              [disabled]="corteForm.invalid || ejecutandoCorte()"
            >
              <app-icon name="scissors" [size]="16"></app-icon>
              <span>{{ ejecutandoCorte() ? 'Procesando corte CNC...' : 'Ejecutar corte' }}</span>
            </button>
          </form>
        </section>

        <!-- Right Card: "Chatarra / Scrap acumulado" -->
        <section class="card scrap-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Chatarra / Scrap acumulado</h2>
              <p class="card-subtitle">Merma metalúrgica no reutilizable generada en banco de corte</p>
            </div>
            <app-status-badge status="SCRAP" label="Control de Merma"></app-status-badge>
          </div>

          <div class="scrap-main-figure tabular-nums">
            <span class="scrap-number">
              {{ (scrapData()?.totalScrapAcumuladoKg || 0) | number:'1.2-2' }}
            </span>
            <span class="scrap-unit">kg acumulados</span>
          </div>

          <div class="scrap-progress-section">
            <div class="scrap-progress-labels tabular-nums">
              <span>Cortes con generación de scrap: {{ scrapData()?.cantidadCortesConScrap || 0 }}</span>
              <span>Límite operativo mensual: 2,500 kg</span>
            </div>
            <div class="scrap-progress-track">
              <div
                class="scrap-progress-bar"
                [style.width.%]="scrapProgressPct()"
              ></div>
            </div>
          </div>

          <div class="scrap-rule-banner">
            <app-icon name="info" [size]="16"></app-icon>
            <span>
              Regla dinámica vigente:
              <strong>Sobrantes &lt;= {{ umbralRetazoM() | number:'1.2-2' }} m se contabilizan como scrap</strong>.
              Todo sobrante superior genera automáticamente un código hijo <code>RET-...</code> heredando la colada original.
            </span>
          </div>

          <!-- Mini Cut History -->
          <div class="mini-history">
            <h3 class="mh-title">Últimos cortes ejecutados</h3>
            @for (corte of (scrapData()?.historialCortes || []).slice(0, 3); track corte.id) {
              <div class="mh-row tabular-nums">
                <div>
                  <strong class="col-code">{{ corte.codigoLoteOrigen }}</strong>
                  <span> → {{ corte.codigoOtDestino }} (Req: {{ corte.longitudRequeridaM | number:'1.2-2' }} m)</span>
                </div>
                <app-status-badge
                  [status]="corte.tipoSobrante"
                  [label]="corte.tipoSobrante === 'RETAZO_UTIL' ? ('Retazo ' + corte.sobranteM + 'm') : ('Scrap ' + corte.scrapGeneradoKg + 'kg')"
                ></app-status-badge>
              </div>
            }
          </div>
        </section>
      </div>

      <!-- Bottom Table: "Retazos útiles en existencia" -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Retazos útiles en existencia</h2>
            <p class="card-subtitle">
              Excedentes reutilizables con trazabilidad de colada heredada del lote padre
            </p>
          </div>
          <span class="badge badge-success tabular-nums">
            {{ retazos().length }} retazos registrados
          </span>
        </div>

        <div tabindex="0" role="region" aria-label="Retazos útiles en existencia" class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Código Derivado</th>
                <th>Lote Padre</th>
                <th>Colada Heredada</th>
                <th>Perfil / Norma ASTM</th>
                <th class="col-numeric">Longitud Remanente</th>
                <th class="col-numeric">Peso Estimado</th>
                <th>Estado</th>
                <th>OT Asignada</th>
                <th>Fecha Generación</th>
                <th class="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (ret of retazos(); track ret.id) {
                <tr>
                  <td class="col-code">{{ ret.codigoHijo }}</td>
                  <td class="col-code">{{ ret.codigoLotePadre }}</td>
                  <td>
                    <span class="heat-code">{{ ret.coladaOriginal }}</span>
                  </td>
                  <td>
                    <strong>{{ ret.tipoPerfil }}</strong>
                    <div class="sub-meta">{{ ret.normaAstm }}</div>
                  </td>
                  <td class="col-numeric">
                    <strong>{{ ret.longitudRemanenteM | number:'1.2-2' }} m</strong>
                  </td>
                  <td class="col-numeric">{{ ret.pesoEstimadoKg | number:'1.0-0' }} kg</td>
                  <td>
                    <app-status-badge [status]="ret.estado"></app-status-badge>
                  </td>
                  <td>
                    @if (ret.codigoOtAsignada) {
                      <span class="ot-chip">
                        {{ ret.codigoOtAsignada }} · {{ ret.nombreProyectoOt }}
                      </span>
                    } @else {
                      <span class="sub-meta">Sin asignar (Libre)</span>
                    }
                  </td>
                  <td class="col-code">{{ ret.fechaGeneracion | date:'dd/MM/yyyy HH:mm' }}</td>
                  <td class="col-actions">
                    <button
                      type="button"
                      class="btn-secondary btn-sm"
                      (click)="abrirModalReasignar(ret)"
                    >
                      Reasignar OT
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="10" class="empty-table-state">
                    No hay retazos útiles registrados actualmente.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Modal Reasignar OT -->
      <app-modal-dialog
        [isOpen]="showReasignarModal()"
        [title]="'Reasignar Orden de Trabajo · ' + (retazoSeleccionado()?.codigoHijo || '')"
        [subtitle]="'Colada original heredada: ' + (retazoSeleccionado()?.coladaOriginal || '') + ' (' + (retazoSeleccionado()?.longitudRemanenteM || 0) + ' m)'"
        maxWidth="480px"
        (closed)="showReasignarModal.set(false)"
      >
        <form [formGroup]="reasignarForm" (ngSubmit)="confirmarReasignacion()" novalidate>
          <div class="form-group">
            <label class="form-label" for="otAsignadaId">Seleccionar nueva Orden de Trabajo (OT) *</label>
            <select id="otAsignadaId" class="form-control" formControlName="otAsignadaId">
              <option [ngValue]="null">-- Seleccione una Orden de Trabajo --</option>
              @for (ot of ordenesTrabajo(); track ot.id) {
                <option [ngValue]="ot.id">
                  {{ ot.codigoOt }} — {{ ot.nombreProyecto }} ({{ ot.cliente }})
                </option>
              }
            </select>
            @if (reasignarForm.controls.otAsignadaId.invalid && reasignarForm.controls.otAsignadaId.touched) {
              <span class="form-error">Debes seleccionar una Orden de Trabajo válida.</span>
            }
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-secondary" (click)="showReasignarModal.set(false)">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" [disabled]="submittingReasignacion()">
              {{ submittingReasignacion() ? 'Guardando...' : 'Confirmar asignación' }}
            </button>
          </div>
        </form>
      </app-modal-dialog>
    </div>
  `,
  styles: [`
    .corte-top-grid {
      display: grid;
      grid-template-columns: 54fr 46fr;
      gap: 18px;
      align-items: stretch;

      @media (max-width: 1040px) {
        grid-template-columns: 1fr;
      }
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;

      @media (max-width: 540px) {
        grid-template-columns: 1fr;
      }
    }

    .lote-preview-banner {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 14px;

      .lp-label {
        display: block;
        font-size: 10.5px;
        color: #64748B;
      }
      strong {
        font-size: 12.5px;
        color: #0F172A;
      }
      .text-scrap {
        color: #B91C1C;
      }
    }

    .full-width-btn {
      width: 100%;
      padding: 11px 16px;
      margin-top: 6px;
    }

    .scrap-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }

    .scrap-main-figure {
      display: flex;
      align-items: baseline;
      gap: 8px;

      .scrap-number {
        font-size: 32px;
        font-weight: 700;
        color: #0F172A;
        letter-spacing: -0.03em;
      }
      .scrap-unit {
        font-size: 13.5px;
        font-weight: 600;
        color: #64748B;
      }
    }

    .scrap-progress-section {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .scrap-progress-labels {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      color: #64748B;
    }

    .scrap-progress-track {
      width: 100%;
      height: 10px;
      background-color: #F1F5F9;
      border-radius: 9999px;
      overflow: hidden;
    }

    .scrap-progress-bar {
      height: 100%;
      background-color: #B91C1C;
      border-radius: 9999px;
      transition: width 0.3s ease;
    }

    .scrap-rule-banner {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      background-color: #FEF3C7;
      color: #92400E;
      border: 1px solid #FDE68A;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 12px;
      line-height: 1.45;

      code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 700;
      }
    }

    .mini-history {
      border-top: 1px solid #E2E8F0;
      padding-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;

      .mh-title {
        font-size: 11.5px;
        font-weight: 700;
        color: #64748B;
        text-transform: uppercase;
      }

      .mh-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        padding: 4px 0;
      }
    }

    .heat-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
      font-weight: 700;
      background-color: #F8FAFC;
      padding: 2px 7px;
      border-radius: 5px;
      border: 1px solid #E2E8F0;
    }

    .sub-meta {
      font-size: 11px;
      color: #64748B;
    }

    .ot-chip {
      font-size: 11.5px;
      font-weight: 600;
      color: #1D4ED8;
      background-color: #DBEAFE;
      padding: 3px 8px;
      border-radius: 9999px;
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid #E2E8F0;
    }
  `]
})
export class RetazosComponent implements OnInit {
  private readonly corteService = inject(CorteService);
  private readonly inventarioService = inject(InventarioService);
  private readonly despachoService = inject(DespachoService);
  private readonly configService = inject(ConfiguracionService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly lotesLiberados = signal<LoteInventarioResponseDTO[]>([]);
  readonly ordenesTrabajo = signal<OrdenTrabajoResponseDTO[]>([]);
  readonly scrapData = signal<ScrapAcumuladoResponseDTO | null>(null);
  readonly retazos = signal<RetazoUtilResponseDTO[]>([]);

  readonly ejecutandoCorte = signal<boolean>(false);
  readonly showReasignarModal = signal<boolean>(false);
  readonly retazoSeleccionado = signal<RetazoUtilResponseDTO | null>(null);
  readonly submittingReasignacion = signal<boolean>(false);

  readonly lotesLiberadosDisponibles = computed(() =>
    this.lotesLiberados().filter(
      l => l.estadoQa === 'LIBERADO' && (l.longitudDisponibleM || 0) > 0
    )
  );

  readonly umbralRetazoM = computed(
    () => this.scrapData()?.umbralMinimoRetazoM ?? this.configService.longitudMinRetazoSignal()
  );

  readonly scrapProgressPct = computed(() => {
    const scrap = this.scrapData()?.totalScrapAcumuladoKg || 0;
    return Math.min(100, (scrap / 2500) * 100);
  });

  readonly corteForm = this.fb.group(
    {
      loteId: [null as number | null, [Validators.required]],
      longitudRequeridaM: [8.5, [Validators.required, Validators.min(0.1)]],
      otDestinoId: [null as number | null, [Validators.required]]
    },
    { validators: [this.longitudDisponibleValidator()] }
  );

  readonly reasignarForm = this.fb.group({
    otAsignadaId: [null as number | null, [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.inventarioService.listarInventario(null, null, 'LIBERADO').subscribe({
      next: lotes => {
        this.lotesLiberados.set(lotes);
        const disponibles = lotes.filter(l => (l.longitudDisponibleM || 0) > 0);
        if (disponibles.length > 0 && !this.corteForm.value.loteId) {
          this.corteForm.patchValue({ loteId: disponibles[0].id });
          this.corteForm.updateValueAndValidity();
        }
      }
    });

    this.despachoService.listarOrdenesTrabajo().subscribe({
      next: ots => {
        this.ordenesTrabajo.set(ots);
        if (ots.length > 0 && !this.corteForm.value.otDestinoId) {
          this.corteForm.patchValue({ otDestinoId: ots[0].id });
        }
      }
    });

    this.corteService.obtenerScrapAcumulado().subscribe({
      next: data => this.scrapData.set(data)
    });

    this.corteService.listarRetazos().subscribe({
      next: lista => this.retazos.set(lista)
    });
  }

  loteSeleccionadoActual(): LoteInventarioResponseDTO | undefined {
    const id = Number(this.corteForm.value.loteId);
    return this.lotesLiberadosDisponibles().find(l => l.id === id);
  }

  sobranteEstimadoM(): number {
    const lote = this.loteSeleccionadoActual();
    if (!lote) return 0;
    const req = Number(this.corteForm.value.longitudRequeridaM || 0);
    return Math.max(0, Math.round((lote.longitudDisponibleM - req) * 100) / 100);
  }

  onLoteChanged(): void {
    this.corteForm.updateValueAndValidity();
  }

  onEjecutarCorte(): void {
    if (this.corteForm.invalid) {
      this.corteForm.markAllAsTouched();
      return;
    }

    const raw = this.corteForm.getRawValue();
    if (!raw.loteId || !raw.otDestinoId || !raw.longitudRequeridaM) return;

    this.ejecutandoCorte.set(true);
    this.corteService
      .ejecutarCorte({
        loteId: Number(raw.loteId),
        otDestinoId: Number(raw.otDestinoId),
        longitudRequeridaM: Number(raw.longitudRequeridaM),
        ejecutadoPor: this.authService.getCurrentUser()?.username || 'almacen'
      })
      .subscribe({
        next: res => {
          this.ejecutandoCorte.set(false);
          if (res.tipoSobrante === 'RETAZO_UTIL') {
            this.toastService.success(
              `Retazo útil ${res.retazoGenerado?.codigoHijo} generado`,
              res.mensajeResultado || `Heredó colada ${res.coladaHeatNumber}`
            );
          } else {
            this.toastService.warning(
              `Sobrante registrado como SCRAP`,
              res.mensajeResultado || `${res.scrapGeneradoKg} kg contabilizados en chatarra.`
            );
          }
          this.corteForm.patchValue({ loteId: null });
          this.cargarTodo();
        },
        error: () => {
          this.ejecutandoCorte.set(false);
        }
      });
  }

  abrirModalReasignar(retazo: RetazoUtilResponseDTO): void {
    this.retazoSeleccionado.set(retazo);
    this.reasignarForm.reset({
      otAsignadaId: retazo.otAsignadaId || (this.ordenesTrabajo()[0]?.id ?? null)
    });
    this.showReasignarModal.set(true);
  }

  confirmarReasignacion(): void {
    const ret = this.retazoSeleccionado();
    if (!ret || this.reasignarForm.invalid || !this.reasignarForm.value.otAsignadaId) {
      this.reasignarForm.markAllAsTouched();
      return;
    }

    this.submittingReasignacion.set(true);
    this.corteService
      .reasignarRetazo(ret.id, {
        otAsignadaId: Number(this.reasignarForm.value.otAsignadaId),
        usuarioResponsable: this.authService.getCurrentUser()?.username || 'almacen'
      })
      .subscribe({
        next: actualizado => {
          this.submittingReasignacion.set(false);
          this.showReasignarModal.set(false);
          this.toastService.success(
            `Retazo ${actualizado.codigoHijo} asignado`,
            `Vinculado a ${actualizado.codigoOtAsignada} (${actualizado.nombreProyectoOt}).`
          );
          this.cargarTodo();
        },
        error: () => {
          this.submittingReasignacion.set(false);
        }
      });
  }

  private longitudDisponibleValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const loteId = Number(group.get('loteId')?.value);
      const reqM = Number(group.get('longitudRequeridaM')?.value);
      if (!loteId || !reqM) return null;

      const lote = this.lotesLiberadosDisponibles().find(l => l.id === loteId);
      if (!lote) return null;

      if (reqM > lote.longitudDisponibleM) {
        return { excedeLongitudDisponible: true };
      }
      return null;
    };
  }
}
