import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfiguracionService } from '../../core/services/configuracion.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfiguracionResponseDTO } from '../../core/models/steelops.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

type ConfigSection = 'INVENTARIO_CORTES' | 'CONTROL_CALIDAD' | 'EMPRESA_SEDE';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadgeComponent, AppIconComponent],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Configuración del sistema WMS</h1>
          <p class="page-subtitle">
            Parámetros operativos dinámicos de sobreestadía aduanera, umbral de corte y sede corporativa
          </p>
        </div>
        <div class="page-actions">
          <app-status-badge status="LIBERADO" label="Sincronizado con H2 Backend"></app-status-badge>
        </div>
      </div>

      <!-- 2-Column Layout: Left Submenu + Right Reactive Form -->
      <div class="config-layout">
        <!-- Left Lateral Submenu -->
        <aside class="card config-nav-card">
          <button
            type="button"
            class="cfg-nav-btn"
            [class.active]="activeSection() === 'INVENTARIO_CORTES'"
            (click)="activeSection.set('INVENTARIO_CORTES')"
          >
            <app-icon name="scissors" [size]="17"></app-icon>
            <div>
              <div class="cfg-nav-title">Inventario y Cortes</div>
              <div class="cfg-nav-sub">Longitud mínima de retazo útil vs. scrap</div>
            </div>
          </button>

          <button
            type="button"
            class="cfg-nav-btn"
            [class.active]="activeSection() === 'CONTROL_CALIDAD'"
            (click)="activeSection.set('CONTROL_CALIDAD')"
          >
            <app-icon name="shield-check" [size]="17"></app-icon>
            <div>
              <div class="cfg-nav-title">Control de Calidad</div>
              <div class="cfg-nav-sub">Alertas de aduana y bloqueo QA/QC</div>
            </div>
          </button>

          <button
            type="button"
            class="cfg-nav-btn"
            [class.active]="activeSection() === 'EMPRESA_SEDE'"
            (click)="activeSection.set('EMPRESA_SEDE')"
          >
            <app-icon name="settings" [size]="17"></app-icon>
            <div>
              <div class="cfg-nav-title">Empresa y Sede</div>
              <div class="cfg-nav-sub">Razón social y patio estructural activo</div>
            </div>
          </button>
        </aside>

        <!-- Right Form Card -->
        <section class="card">
          <form [formGroup]="configForm" (ngSubmit)="guardarCambios()" novalidate>
            <!-- Section 1: Inventario y Cortes -->
            <div class="cfg-section-block" [class.highlighted]="activeSection() === 'INVENTARIO_CORTES'">
              <div class="cfg-sec-head">
                <h2 class="cfg-sec-title">1. Parámetros de Inventario y Simulador de Corte</h2>
                <span class="badge badge-neutral">longitud_min_retazo</span>
              </div>

              <div class="form-group">
                <label class="form-label" for="longitudMinRetazo">
                  <span>Longitud mínima para Retazo Útil (metros) *</span>
                  <span class="form-hint">Valor por defecto: 1.50 m</span>
                </label>
                <input
                  id="longitudMinRetazo"
                  type="number"
                  step="0.10"
                  class="form-control tabular-nums"
                  formControlName="longitudMinRetazo"
                />
                <span class="form-hint">
                  Todo sobrante de corte menor o igual a este valor se contabiliza automáticamente como Chatarra / Scrap.
                </span>
                @if (configForm.controls.longitudMinRetazo.invalid && configForm.controls.longitudMinRetazo.touched) {
                  <span class="form-error">Ingresa un umbral válido entre 0.20 m y 6.00 m.</span>
                }
              </div>
            </div>

            <!-- Section 2: Control de Calidad y Aduanas -->
            <div class="cfg-section-block" [class.highlighted]="activeSection() === 'CONTROL_CALIDAD'">
              <div class="cfg-sec-head">
                <h2 class="cfg-sec-title">2. Umbral de Alertas Operativas y Control QA/QC</h2>
                <span class="badge badge-neutral">dias_alerta_aduana</span>
              </div>

              <div class="form-group">
                <label class="form-label" for="diasAlertaAduana">
                  <span>Días máximos en puerto antes de disparar alerta de sobreestadía *</span>
                  <span class="form-hint">Valor por defecto: 3 días</span>
                </label>
                <input
                  id="diasAlertaAduana"
                  type="number"
                  step="1"
                  class="form-control tabular-nums"
                  formControlName="diasAlertaAduana"
                />
                <span class="form-hint">
                  Los embarques en etapa Aduana / Agente que superen este umbral activan alertas reactivas en el Dashboard y Topbar.
                </span>
                @if (configForm.controls.diasAlertaAduana.invalid && configForm.controls.diasAlertaAduana.touched) {
                  <span class="form-error">El umbral de días debe ser un entero mayor o igual a 1.</span>
                }
              </div>
            </div>

            <!-- Section 3: Empresa y Sede -->
            <div class="cfg-section-block" [class.highlighted]="activeSection() === 'EMPRESA_SEDE'">
              <div class="cfg-sec-head">
                <h2 class="cfg-sec-title">3. Identidad Corporativa y Sede Operativa</h2>
                <span class="badge badge-neutral">empresa_nombre · almacen_activo</span>
              </div>

              <div class="form-grid-2">
                <div class="form-group">
                  <label class="form-label" for="empresaNombre">Razón social corporativa *</label>
                  <input
                    id="empresaNombre"
                    type="text"
                    class="form-control"
                    formControlName="empresaNombre"
                  />
                  @if (configForm.controls.empresaNombre.invalid && configForm.controls.empresaNombre.touched) {
                    <span class="form-error">La razón social es obligatoria.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label" for="almacenActivo">Sede / Patio estructural activo *</label>
                  <input
                    id="almacenActivo"
                    type="text"
                    class="form-control"
                    formControlName="almacenActivo"
                  />
                  @if (configForm.controls.almacenActivo.invalid && configForm.controls.almacenActivo.touched) {
                    <span class="form-error">La sede de almacén activo es obligatoria.</span>
                  }
                </div>
              </div>
            </div>

            <div class="config-footer-actions">
              <button
                type="button"
                class="btn-secondary"
                (click)="restablecerValores()"
              >
                Restablecer
              </button>
              <button
                type="submit"
                class="btn-primary"
                [disabled]="configForm.invalid || guardando()"
              >
                {{ guardando() ? 'Guardando cambios...' : 'Guardar cambios' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .config-layout {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 20px;
      align-items: start;

      @media (max-width: 960px) {
        grid-template-columns: 1fr;
      }
    }

    .config-nav-card {
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .cfg-nav-btn {
      width: 100%;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      text-align: left;
      padding: 12px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      font-family: inherit;
      color: #475569;
      cursor: pointer;
      transition: all 0.14s ease;

      &:hover {
        background-color: #F8FAFC;
        color: #0F172A;
      }

      &.active {
        background-color: #F1F5F9;
        border-color: #E2E8F0;
        color: #0F172A;
      }

      .cfg-nav-title {
        font-size: 13px;
        font-weight: 700;
        color: #0F172A;
      }

      .cfg-nav-sub {
        font-size: 11.5px;
        color: #64748B;
        margin-top: 2px;
      }
    }

    .cfg-section-block {
      padding: 16px;
      border-radius: 10px;
      border: 1px solid #E2E8F0;
      background-color: #FFFFFF;
      margin-bottom: 16px;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      &.highlighted {
        border-color: #0F172A;
        background-color: #F8FAFC;
      }
    }

    .cfg-sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }

    .cfg-sec-title {
      font-size: 14px;
      font-weight: 700;
      color: #0F172A;
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .config-footer-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      padding-top: 12px;
      border-top: 1px solid #E2E8F0;
    }
  `]
})
export class ConfiguracionComponent implements OnInit {
  private readonly configService = inject(ConfiguracionService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly activeSection = signal<ConfigSection>('INVENTARIO_CORTES');
  readonly guardando = signal<boolean>(false);
  private snapshotInicial: ConfiguracionResponseDTO | null = null;

  readonly configForm = this.fb.nonNullable.group({
    diasAlertaAduana: [3, [Validators.required, Validators.min(1), Validators.max(30)]],
    longitudMinRetazo: [1.50, [Validators.required, Validators.min(0.2), Validators.max(6.0)]],
    almacenActivo: ['Patio Principal - Lima, Perú', [Validators.required]],
    empresaNombre: ['Echeverría Izquierdo S.A.', [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarConfiguracion();
  }

  cargarConfiguracion(): void {
    this.configService.obtenerConfiguracion().subscribe({
      next: cfg => {
        this.snapshotInicial = cfg;
        this.configForm.reset({
          diasAlertaAduana: cfg.diasAlertaAduana,
          longitudMinRetazo: cfg.longitudMinRetazo,
          almacenActivo: cfg.almacenActivo,
          empresaNombre: cfg.empresaNombre
        });
      }
    });
  }

  restablecerValores(): void {
    if (this.snapshotInicial) {
      this.configForm.reset({
        diasAlertaAduana: this.snapshotInicial.diasAlertaAduana,
        longitudMinRetazo: this.snapshotInicial.longitudMinRetazo,
        almacenActivo: this.snapshotInicial.almacenActivo,
        empresaNombre: this.snapshotInicial.empresaNombre
      });
    } else {
      this.configForm.reset({
        diasAlertaAduana: 3,
        longitudMinRetazo: 1.50,
        almacenActivo: 'Patio Principal - Lima, Perú',
        empresaNombre: 'Echeverría Izquierdo S.A.'
      });
    }
    this.toastService.info('Formulario restablecido', 'Se restauraron los valores cargados del servidor.');
  }

  guardarCambios(): void {
    if (this.configForm.invalid) {
      this.configForm.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    const payload = this.configForm.getRawValue();
    this.configService.actualizarConfiguracion(payload).subscribe({
      next: actualizado => {
        this.guardando.set(false);
        this.snapshotInicial = actualizado;
        this.toastService.success(
          'Configuración actualizada',
          `Parámetros sincronizados: alerta aduana = ${actualizado.diasAlertaAduana}d, retazo mín = ${actualizado.longitudMinRetazo}m.`
        );
      },
      error: () => {
        this.guardando.set(false);
      }
    });
  }
}
