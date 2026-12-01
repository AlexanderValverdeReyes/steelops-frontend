import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { ConfiguracionService } from '../../../core/services/configuracion.service';
import { AppIconComponent } from '../app-icon/app-icon.component';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AppIconComponent],
  template: `
    <header class="topbar">
      <!-- Left: Dynamic Breadcrumb -->
      <div class="topbar-left">
        <span class="breadcrumb-company">{{ configService.empresaNombreSignal().replace(' S.A.', '') }}</span>
        <span class="breadcrumb-sep">/</span>
        <span class="breadcrumb-active">{{ activeViewName }}</span>
      </div>

      <!-- Right: Quick Search + Reactive Alerts Bell + User Badge -->
      <div class="topbar-right">
        <div class="quick-search">
          <app-icon name="search" [size]="15"></app-icon>
          <input
            type="search"
            placeholder="Buscar lote, colada, DUA o vale..."
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchChange($event)"
            (keydown.enter)="onSearchEnter()"
            aria-label="Buscador rápido"
          />
        </div>

        <!-- Notification Bell with Active Reactive Alerts Counter -->
        <div class="alerts-dropdown-wrapper">
          <button
            type="button"
            class="bell-btn"
            aria-label="Alertas operativas activas"
            (click)="toggleAlertsPanel()"
          >
            <app-icon name="bell" [size]="18"></app-icon>
            @if (dashboardService.alertasCountSignal() > 0) {
              <span class="bell-counter tabular-nums">
                {{ dashboardService.alertasCountSignal() }}
              </span>
            }
          </button>

          @if (showAlertsPanel()) {
            <div class="alerts-popover">
              <div class="alerts-popover-header">
                <span class="alerts-popover-title">Alertas operativas activas</span>
                <span class="badge badge-danger tabular-nums">
                  {{ dashboardService.alertasCountSignal() }} activas
                </span>
              </div>
              <div class="alerts-popover-list">
                @for (alerta of dashboardService.alertasListSignal(); track alerta) {
                  <div class="alert-pop-item" (click)="navigateToAlertSource(alerta)">
                    <app-icon
                      [name]="alerta.includes('ADUANA') ? 'ship' : 'shield-check'"
                      [size]="15"
                    ></app-icon>
                    <span>{{ alerta }}</span>
                  </div>
                } @empty {
                  <div class="alert-pop-empty">
                    Sin alertas críticas pendientes en patio o aduana.
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- User Badge -->
        <div class="topbar-user-badge">
          <span class="user-dot"></span>
          <span class="user-username">{{ authService.currentUserSignal()?.username }}</span>
          <span class="user-rol-pill">{{ authService.getRoleDisplayName(authService.currentUserSignal()?.rol) }}</span>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      height: 56px;
      background-color: #FFFFFF;
      border-bottom: 1px solid #E2E8F0;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      position: sticky;
      top: 0;
      z-index: 15;
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13.5px;
    }

    .breadcrumb-company {
      color: #64748B;
      font-weight: 500;
    }

    .breadcrumb-sep {
      color: #CBD5E1;
    }

    .breadcrumb-active {
      color: #0F172A;
      font-weight: 600;
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .quick-search {
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 6px 12px;
      width: 265px;
      color: #64748B;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      &:focus-within {
        background-color: #FFFFFF;
        border-color: #0F172A;
      }

      input {
        border: none;
        background: transparent;
        outline: none;
        width: 100%;
        font-family: inherit;
        font-size: 12.5px;
        color: #0F172A;

        &::placeholder {
          color: #94A3B8;
        }
      }

      @media (max-width: 768px) {
        display: none;
      }
    }

    .alerts-dropdown-wrapper {
      position: relative;
    }

    .bell-btn {
      position: relative;
      width: 36px;
      height: 36px;
      border-radius: 8px;
      border: 1px solid #E2E8F0;
      background-color: #FFFFFF;
      color: #0F172A;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.14s ease;

      &:hover {
        background-color: #F8FAFC;
      }
    }

    .bell-counter {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 9999px;
      background-color: #B91C1C;
      color: #FFFFFF;
      font-size: 10px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #FFFFFF;
    }

    .alerts-popover {
      position: absolute;
      right: 0;
      top: calc(100% + 8px);
      width: 360px;
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      box-shadow: 0 12px 28px -4px rgba(15, 23, 42, 0.15);
      z-index: 50;
      overflow: hidden;
    }

    .alerts-popover-header {
      padding: 12px 14px;
      border-bottom: 1px solid #E2E8F0;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .alerts-popover-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #0F172A;
    }

    .alerts-popover-list {
      max-height: 280px;
      overflow-y: auto;
    }

    .alert-pop-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 11px 14px;
      font-size: 12px;
      color: #0F172A;
      border-bottom: 1px solid #F1F5F9;
      cursor: pointer;
      transition: background-color 0.12s ease;

      &:hover {
        background-color: #F8FAFC;
      }
    }

    .alert-pop-empty {
      padding: 20px 14px;
      text-align: center;
      font-size: 12px;
      color: #64748B;
    }

    .topbar-user-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 10px;
      border-radius: 9999px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      font-size: 12px;
    }

    .user-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: #15803D;
    }

    .user-username {
      font-weight: 600;
      color: #0F172A;
    }

    .user-rol-pill {
      font-size: 10.5px;
      font-weight: 600;
      color: #475569;
      background-color: #E2E8F0;
      padding: 1px 7px;
      border-radius: 9999px;
    }
  `]
})
export class TopbarComponent {
  readonly authService = inject(AuthService);
  readonly dashboardService = inject(DashboardService);
  readonly configService = inject(ConfiguracionService);
  private readonly router = inject(Router);

  @Input() activeViewName = 'Dashboard';

  readonly searchQuery = signal<string>('');
  readonly showAlertsPanel = signal<boolean>(false);

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.dashboardService.setGlobalSearch(val);
  }

  onSearchEnter(): void {
    const q = this.searchQuery().trim();
    if (!q) return;
    if (q.toUpperCase().startsWith('IMP') && this.authService.hasRole(['ROLE_ADMIN', 'ROLE_LOGISTICA'])) {
      this.router.navigate(['/importaciones']);
    } else if (q.toUpperCase().startsWith('VAL') && this.authService.hasRole(['ROLE_ADMIN', 'ROLE_ALMACEN'])) {
      this.router.navigate(['/despachos']);
    } else if (q.toUpperCase().startsWith('RET') && this.authService.hasRole(['ROLE_ADMIN', 'ROLE_ALMACEN'])) {
      this.router.navigate(['/retazos']);
    } else {
      this.router.navigate(['/inventario']);
    }
  }

  toggleAlertsPanel(): void {
    this.showAlertsPanel.update(v => !v);
  }

  navigateToAlertSource(alerta: string): void {
    this.showAlertsPanel.set(false);
    if (alerta.includes('ADUANA')) {
      if (this.authService.hasRole(['ROLE_ADMIN', 'ROLE_LOGISTICA'])) {
        this.router.navigate(['/importaciones']);
      }
    } else {
      if (this.authService.hasRole(['ROLE_ADMIN', 'ROLE_QA_QC'])) {
        this.router.navigate(['/qa-qc']);
      }
    }
  }

  getShortRole(rol?: string): string {
    switch (rol) {
      case 'ROLE_ADMIN':
        return 'ADMIN';
      case 'ROLE_LOGISTICA':
        return 'LOGÍSTICA';
      case 'ROLE_QA_QC':
        return 'QA/QC';
      case 'ROLE_ALMACEN':
        return 'ALMACÉN';
      default:
        return 'WMS';
    }
  }
}
