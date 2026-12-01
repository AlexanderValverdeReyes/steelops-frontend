import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { InventarioService } from '../../core/services/inventario.service';
import { ConfiguracionService } from '../../core/services/configuracion.service';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardResumenResponseDTO,
  LoteInventarioResponseDTO
} from '../../core/models/steelops.models';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

interface NormaBarStat {
  norma: string;
  disponibleKg: number;
  consumidoKg: number;
  totalInicialKg: number;
  pctDisponible: number;
  pctConsumido: number;
  lotesCount: number;
}

interface QuickAccessAction {
  label: string;
  route: string;
  icon: string;
  allowedRoles: string[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    KpiCardComponent,
    StatusBadgeComponent,
    AppIconComponent
  ],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Dashboard operativo</h1>
          <p class="page-subtitle">
            Resumen ejecutivo en tiempo real · {{ fechaActual2026 }}
          </p>
        </div>
        <div class="page-actions">
          @for (action of visibleQuickActions(); track action.route) {
            <a [routerLink]="action.route" class="btn-secondary btn-sm">
              <app-icon [name]="action.icon" [size]="14"></app-icon>
              <span>{{ action.label }}</span>
            </a>
          }
          <span class="badge badge-neutral">
            <span class="badge-dot"></span>
            {{ configService.almacenActivoSignal() }}
          </span>
          <button type="button" class="btn-secondary btn-sm" (click)="cargarDatos()">
            <app-icon name="refresh-cw" [size]="14"></app-icon>
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      <!-- Row 1: 4 White KPI Cards -->
      <div class="kpi-grid-4">
        <app-kpi-card
          title="Lotes en cuarentena"
          [value]="lotesCuarentenaCount()"
          unit="lotes"
          [subtitle]="(pesoCuarentenaKg() | number:'1.0-0') + ' kg sin MTR validado'"
          icon="shield-check"
          tone="warning"
          badgeStatus="CUARENTENA"
          badgeLabel="Cuarentena"
          [clickable]="canAccess(['ROLE_ADMIN', 'ROLE_QA_QC'])"
          (cardClick)="irA('/qa-qc', ['ROLE_ADMIN', 'ROLE_QA_QC'])"
        ></app-kpi-card>

        <app-kpi-card
          title="Tonelaje en tránsito / aduana"
          [value]="tonelajeTransitoYAduana() | number:'1.1-1'"
          unit="T"
          [subtitle]="(resumen()?.tonelajeAduanaRiesgo || 0) + ' T en riesgo de demora'"
          icon="ship"
          tone="info"
          badgeStatus="TRANSITO_MARITIMO"
          badgeLabel="Tránsito"
          [clickable]="canAccess(['ROLE_ADMIN', 'ROLE_LOGISTICA'])"
          (cardClick)="irA('/importaciones', ['ROLE_ADMIN', 'ROLE_LOGISTICA'])"
        ></app-kpi-card>

        <app-kpi-card
          title="Stock liberado para obra"
          [value]="(resumen()?.stockLiberadoKg || 0) | number:'1.0-0'"
          unit="kg"
          subtitle="Certificados MTR aprobados"
          icon="boxes"
          tone="success"
          badgeStatus="LIBERADO"
          badgeLabel="Liberado"
          [clickable]="true"
          (cardClick)="irA('/inventario')"
        ></app-kpi-card>

        <app-kpi-card
          title="Retazos útiles disponibles"
          [value]="(resumen()?.metrosRetazosUtiles || 0) | number:'1.2-2'"
          unit="m"
          subtitle="Trazabilidad de colada activa"
          icon="scissors"
          tone="default"
          badgeStatus="DISPONIBLE"
          badgeLabel="Disponible"
          [clickable]="canAccess(['ROLE_ADMIN', 'ROLE_ALMACEN'])"
          (cardClick)="irA('/retazos', ['ROLE_ADMIN', 'ROLE_ALMACEN'])"
        ></app-kpi-card>
      </div>

      <!-- Row 2: Asymmetric Intermediate Row (65% Left / 35% Right) -->
      <div class="asymmetric-row">
        <!-- Left (65%): Consumo y existencias por norma ASTM -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Consumo y existencias por norma ASTM</h2>
              <p class="card-subtitle">
                Comparativa estructural de acero disponible vs. despachado/cortado en patio
              </p>
            </div>
            <div class="chart-legend">
              <span class="legend-item">
                <span class="legend-swatch swatch-dark"></span> Stock disponible (kg)
              </span>
              <span class="legend-item">
                <span class="legend-swatch swatch-slate"></span> Consumido en OT (kg)
              </span>
            </div>
          </div>

          <div class="astm-chart-container">
            @for (stat of normaStats(); track stat.norma) {
              <div class="astm-bar-group">
                <div class="astm-bar-header">
                  <div>
                    <span class="astm-norma-name">{{ stat.norma }}</span>
                    <span class="astm-lotes-pill">{{ stat.lotesCount }} lotes registrados</span>
                  </div>
                  <div class="astm-totals tabular-nums">
                    <strong>{{ stat.disponibleKg | number:'1.0-0' }} kg</strong> disponibles
                    <span class="text-sep">·</span>
                    <span>{{ stat.consumidoKg | number:'1.0-0' }} kg consumidos</span>
                  </div>
                </div>

                <!-- Clean SVG / CSS Stacked & Proportional Bar -->
                <div class="astm-bar-track" role="img" [attr.aria-label]="stat.norma">
                  <div
                    class="astm-bar-fill-available"
                    [style.width.%]="stat.pctDisponible"
                    [title]="'Disponible: ' + stat.disponibleKg + ' kg'"
                  ></div>
                  <div
                    class="astm-bar-fill-consumed"
                    [style.width.%]="stat.pctConsumido"
                    [title]="'Consumido: ' + stat.consumidoKg + ' kg'"
                  ></div>
                </div>

                <div class="astm-bar-foot tabular-nums">
                  <span>Capacidad inicial: {{ stat.totalInicialKg | number:'1.0-0' }} kg</span>
                  <span>Disponibilidad: {{ stat.pctDisponible | number:'1.0-1' }}%</span>
                </div>
              </div>
            }
          </div>

          <!-- Mini-Kanban Summary Strip -->
          <div class="mini-kanban-strip">
            <div class="mini-kanban-label">Flujo Aduanero y Patio (Kanban):</div>
            <div class="mini-kanban-pills">
              <div class="mk-pill">
                <span class="mk-stage">Tránsito Marítimo</span>
                <strong class="tabular-nums">{{ getKanbanCount('TRANSITO_MARITIMO') }}</strong>
              </div>
              <div class="mk-pill">
                <span class="mk-stage">Aduana / Agente</span>
                <strong class="tabular-nums">{{ getKanbanCount('ADUANA_AGENTE') }}</strong>
              </div>
              <div class="mk-pill">
                <span class="mk-stage">Descarga en Patio</span>
                <strong class="tabular-nums">{{ getKanbanCount('DESCARGA_PATIO') }}</strong>
              </div>
              <div class="mk-pill">
                <span class="mk-stage">Concluido</span>
                <strong class="tabular-nums">{{ getKanbanCount('CONCLUIDO') }}</strong>
              </div>
            </div>
          </div>
        </section>

        <!-- Right (35%): Alertas operativas -->
        <section class="card alerts-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Alertas operativas</h2>
              <p class="card-subtitle">Sobreestadía en puerto y lotes bloqueados</p>
            </div>
            <app-status-badge
              status="EN RIESGO"
              [label]="(resumen()?.alertasReactivas?.length || 0) + ' activas'"
            ></app-status-badge>
          </div>

          <div class="alerts-list">
            @for (alerta of resumen()?.alertasReactivas || []; track alerta) {
              <div
                class="alert-item"
                [class.alert-aduana]="alerta.includes('ADUANA')"
                [class.alert-qa]="!alerta.includes('ADUANA')"
              >
                <div class="alert-item-icon">
                  <app-icon
                    [name]="alerta.includes('ADUANA') ? 'alert-triangle' : 'shield-check'"
                    [size]="16"
                  ></app-icon>
                </div>
                <div class="alert-item-body">
                  <p class="alert-item-text">{{ alerta }}</p>
                  @if (alerta.includes('ADUANA') ? canAccess(['ROLE_ADMIN', 'ROLE_LOGISTICA']) : canAccess(['ROLE_ADMIN', 'ROLE_QA_QC'])) {
                    <a
                      [routerLink]="alerta.includes('ADUANA') ? '/importaciones' : '/qa-qc'"
                      class="alert-item-link"
                    >
                      {{ alerta.includes('ADUANA') ? 'Gestionar desaduanaje →' : 'Ir a Recepción QA/QC →' }}
                    </a>
                  }
                </div>
              </div>
            } @empty {
              <div class="empty-alerts">
                No existen alertas operativas críticas activas.
              </div>
            }
          </div>

          <div class="alerts-card-footer">
            @if (canAccess(['ROLE_ADMIN', 'ROLE_QA_QC'])) {
              <a routerLink="/qa-qc" class="btn-secondary btn-sm full-link-btn">
                <span>Inspeccionar lotes en Recepción QA/QC</span>
                <app-icon name="arrow-right" [size]="14"></app-icon>
              </a>
            } @else if (canAccess(['ROLE_LOGISTICA'])) {
              <a routerLink="/importaciones" class="btn-secondary btn-sm full-link-btn">
                <span>Gestionar embarques en Importaciones</span>
                <app-icon name="arrow-right" [size]="14"></app-icon>
              </a>
            } @else if (canAccess(['ROLE_ALMACEN'])) {
              <a routerLink="/retazos" class="btn-secondary btn-sm full-link-btn">
                <span>Ir a Simulador de corte y Retazos</span>
                <app-icon name="arrow-right" [size]="14"></app-icon>
              </a>
            }
          </div>
        </section>
      </div>

      <!-- Row 3: Tabla "Actividad reciente" (AuditoriaLog) -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Actividad reciente</h2>
            <p class="card-subtitle">Últimos movimientos transaccionales registrados en bitácora</p>
          </div>
          @if (canAccess(['ROLE_ADMIN'])) {
            <a routerLink="/reportes" class="btn-secondary btn-sm">
              <span>Ver bitácora completa</span>
              <app-icon name="arrow-right" [size]="14"></app-icon>
            </a>
          }
        </div>

        <div tabindex="0" role="region" aria-label="Actividad reciente" class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Fecha / Hora</th>
                <th>Módulo</th>
                <th>Acción</th>
                <th>Detalle Operativo</th>
                <th>Usuario</th>
              </tr>
            </thead>
            <tbody>
              @for (log of resumen()?.ultimosMovimientos || []; track log.id) {
                <tr>
                  <td class="col-code">{{ log.fechaHora | date:'dd/MM/yyyy HH:mm' }}</td>
                  <td>
                    <app-status-badge
                      [status]="getModuloBadgeStatus(log.modulo)"
                      [label]="log.modulo"
                    ></app-status-badge>
                  </td>
                  <td class="col-code">{{ log.accion }}</td>
                  <td>{{ log.detalle }}</td>
                  <td>
                    <span class="user-chip">{{ log.usuario }}</span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="empty-table-state">
                    Sin movimientos recientes registrados.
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
    .asymmetric-row {
      display: grid;
      grid-template-columns: 65fr 35fr;
      gap: 18px;

      @media (max-width: 1080px) {
        grid-template-columns: 1fr;
      }
    }

    .chart-legend {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 500;
      color: #64748B;
    }

    .legend-swatch {
      width: 10px;
      height: 10px;
      border-radius: 3px;

      &.swatch-dark {
        background-color: #0F172A;
      }
      &.swatch-slate {
        background-color: #94A3B8;
      }
    }

    .astm-chart-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
      padding: 8px 0 16px;
    }

    .astm-bar-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .astm-bar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }

    .astm-norma-name {
      font-size: 13.5px;
      font-weight: 700;
      color: #0F172A;
      margin-right: 8px;
    }

    .astm-lotes-pill {
      font-size: 11px;
      font-weight: 600;
      color: #475569;
      background-color: #F1F5F9;
      padding: 2px 8px;
      border-radius: 9999px;
    }

    .astm-totals {
      font-size: 12.5px;
      color: #64748B;

      strong {
        color: #0F172A;
      }
      .text-sep {
        margin: 0 6px;
        color: #CBD5E1;
      }
    }

    .astm-bar-track {
      width: 100%;
      height: 24px;
      background-color: #F1F5F9;
      border-radius: 6px;
      overflow: hidden;
      display: flex;
      border: 1px solid #E2E8F0;
    }

    .astm-bar-fill-available {
      height: 100%;
      background-color: #0F172A;
      transition: width 0.35s ease;
    }

    .astm-bar-fill-consumed {
      height: 100%;
      background-color: #94A3B8;
      transition: width 0.35s ease;
    }

    .astm-bar-foot {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      color: #64748B;
    }

    .mini-kanban-strip {
      margin-top: 8px;
      padding-top: 16px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mini-kanban-label {
      font-size: 11.5px;
      font-weight: 600;
      color: #64748B;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .mini-kanban-pills {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;

      @media (max-width: 640px) {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    .mk-pill {
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 8px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .mk-stage {
        font-size: 11.5px;
        color: #475569;
        font-weight: 500;
      }
      strong {
        font-size: 14px;
        color: #0F172A;
      }
    }

    .alerts-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .alerts-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
    }

    .alert-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 11px 12px;
      border-radius: 10px;
      border: 1px solid #E2E8F0;
      background-color: #F8FAFC;

      &.alert-aduana {
        background-color: #FFFBEB;
        border-color: #FDE68A;
        .alert-item-icon {
          color: #B45309;
        }
      }

      &.alert-qa {
        background-color: #FEF2F2;
        border-color: #FECACA;
        .alert-item-icon {
          color: #B91C1C;
        }
      }
    }

    .alert-item-icon {
      margin-top: 2px;
    }

    .alert-item-body {
      flex: 1;
      min-width: 0;
    }

    .alert-item-text {
      font-size: 12px;
      color: #0F172A;
      line-height: 1.45;
      font-weight: 500;
    }

    .alert-item-link {
      display: inline-block;
      margin-top: 4px;
      font-size: 11.5px;
      font-weight: 600;
      color: #0F172A;
      text-decoration: underline;
    }

    .alerts-card-footer {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid #E2E8F0;
    }

    .full-link-btn {
      width: 100%;
    }

    .empty-alerts {
      padding: 28px 12px;
      text-align: center;
      color: #64748B;
      font-size: 12.5px;
    }

    .user-chip {
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
      background-color: #F1F5F9;
      color: #0F172A;
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly inventarioService = inject(InventarioService);
  readonly configService = inject(ConfiguracionService);
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly resumen = signal<DashboardResumenResponseDTO | null>(null);
  readonly lotes = signal<LoteInventarioResponseDTO[]>([]);

  private readonly quickActions: QuickAccessAction[] = [
    {
      label: 'Importaciones',
      route: '/importaciones',
      icon: 'ship',
      allowedRoles: ['ROLE_ADMIN', 'ROLE_LOGISTICA']
    },
    {
      label: 'Recepción QA/QC',
      route: '/qa-qc',
      icon: 'shield-check',
      allowedRoles: ['ROLE_ADMIN', 'ROLE_QA_QC']
    },
    {
      label: 'Simulador de corte',
      route: '/retazos',
      icon: 'scissors',
      allowedRoles: ['ROLE_ADMIN', 'ROLE_ALMACEN']
    },
    {
      label: 'Despachos',
      route: '/despachos',
      icon: 'truck',
      allowedRoles: ['ROLE_ADMIN', 'ROLE_ALMACEN']
    }
  ];

  readonly visibleQuickActions = computed(() =>
    this.quickActions.filter(action => this.authService.hasRole(action.allowedRoles))
  );

  readonly fechaActual2026 = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  readonly lotesCuarentenaCount = computed(
    () => this.lotes().filter(l => l.estadoQa === 'CUARENTENA').length
  );

  readonly pesoCuarentenaKg = computed(() =>
    this.lotes()
      .filter(l => l.estadoQa === 'CUARENTENA')
      .reduce((acc, l) => acc + (l.pesoDisponibleKg || 0), 0)
  );

  readonly tonelajeTransitoYAduana = computed(() => {
    const r = this.resumen();
    if (!r) return 0;
    const transito = r.tonelajeTransito || 0;
    const aduanaCol = r.miniKanban?.['ADUANA_AGENTE'];
    const aduanaTon = aduanaCol ? Number(aduanaCol.toneladasTotales || 0) : r.tonelajeAduanaRiesgo || 0;
    return transito + aduanaTon;
  });

  readonly normaStats = computed<NormaBarStat[]>(() => {
    const allLotes = this.lotes();
    const normas = ['ASTM A36', 'ASTM A572 Gr.50'];
    return normas.map(norma => {
      const subset = allLotes.filter(l => l.normaAstm === norma);
      const totalInicialKg = subset.reduce((s, l) => s + (l.pesoInicialKg || 0), 0) || 1;
      const disponibleKg = subset.reduce((s, l) => s + (l.pesoDisponibleKg || 0), 0);
      const consumidoKg = Math.max(0, totalInicialKg - disponibleKg);
      const pctDisponible = Math.min(100, (disponibleKg / totalInicialKg) * 100);
      const pctConsumido = Math.min(100 - pctDisponible, (consumidoKg / totalInicialKg) * 100);

      return {
        norma,
        disponibleKg,
        consumidoKg,
        totalInicialKg: subset.length ? totalInicialKg : 0,
        pctDisponible,
        pctConsumido,
        lotesCount: subset.length
      };
    });
  });

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.dashboardService.obtenerResumen().subscribe({
      next: data => this.resumen.set(data)
    });
    this.inventarioService.listarInventario().subscribe({
      next: lista => this.lotes.set(lista)
    });
  }

  getKanbanCount(estado: string): number {
    return this.resumen()?.miniKanban?.[estado]?.cantidad || 0;
  }

  getModuloBadgeStatus(modulo: string): string {
    if (modulo.includes('QA')) return 'LIBERADO';
    if (modulo.includes('IMPORT')) return 'TRANSITO_MARITIMO';
    if (modulo.includes('CORTE') || modulo.includes('RETAZO')) return 'ADUANA_AGENTE';
    if (modulo.includes('DESPACHO')) return 'ACTIVA';
    return 'CONCLUIDO';
  }

  canAccess(allowedRoles: string[]): boolean {
    return this.authService.hasRole(allowedRoles);
  }

  irA(ruta: string, allowedRoles?: string[]): void {
    if (allowedRoles && !this.authService.hasRole(allowedRoles)) {
      return;
    }
    this.router.navigate([ruta]);
  }
}
