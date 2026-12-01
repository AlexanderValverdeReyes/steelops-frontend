import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AppIconComponent } from '../app-icon/app-icon.component';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  allowedRoles: string[];
  dividerBefore?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, AppIconComponent],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed">
      <!-- Brand Header -->
      <div class="sidebar-brand">
        <div class="brand-logo" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M5 7H19M5 17H19M12 7V17M8.5 7V17M15.5 7V17" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>
        @if (!collapsed) {
          <div class="brand-text">
            <span class="brand-name">SteelOps</span>
            <span class="brand-company">Echeverría Izquierdo</span>
          </div>
        }
      </div>

      <!-- Navigation Modules (Filtered strictly by RBAC) -->
      <nav class="sidebar-nav" aria-label="Navegación principal">
        @for (item of visibleNavItems(); track item.route) {
          @if (item.dividerBefore) {
            <div class="nav-divider" role="separator"></div>
          }
          <a
            [routerLink]="item.route"
            routerLinkActive="active"
            class="nav-link"
            [attr.title]="collapsed ? item.label : null"
          >
            <app-icon [name]="item.icon" [size]="18"></app-icon>
            @if (!collapsed) {
              <span class="nav-label">{{ item.label }}</span>
            }
          </a>
        }
      </nav>

      <!-- Sidebar Footer: User Profile + Logout + Collapse Toggle -->
      <div class="sidebar-footer">
        <div class="user-card" [class.user-card-collapsed]="collapsed">
          <div class="user-avatar">
            {{ authService.getInitials(authService.currentUserSignal()?.nombreCompleto) }}
          </div>
          @if (!collapsed) {
            <div class="user-meta">
              <div class="user-name" [title]="authService.currentUserSignal()?.nombreCompleto || ''">
                {{ authService.currentUserSignal()?.nombreCompleto || 'Usuario Activo' }}
              </div>
              <div class="user-role">
                {{ authService.getRoleDisplayName(authService.currentUserSignal()?.rol) }}
              </div>
            </div>
          }
        </div>

        <button
          type="button"
          class="footer-btn logout-btn"
          [attr.title]="collapsed ? 'Cerrar sesión' : null"
          (click)="logoutClick.emit()"
        >
          <app-icon name="log-out" [size]="16"></app-icon>
          @if (!collapsed) {
            <span>Cerrar sesión</span>
          }
        </button>

        <button
          type="button"
          class="footer-btn collapse-btn"
          [attr.title]="collapsed ? 'Expandir menú' : 'Colapsar menú'"
          (click)="toggleCollapse.emit()"
        >
          <app-icon [name]="collapsed ? 'chevron-right' : 'chevron-left'" [size]="16"></app-icon>
          @if (!collapsed) {
            <span>Colapsar menú</span>
          }
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: 240px;
      height: 100vh;
      position: sticky;
      top: 0;
      background-color: #FFFFFF;
      border-right: 1px solid #E2E8F0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: width 0.2s ease;
      flex-shrink: 0;
      user-select: none;
      z-index: 20;

      &.collapsed {
        width: 72px;
      }
    }

    .sidebar-brand {
      height: 56px;
      padding: 0 16px;
      display: flex;
      align-items: center;
      gap: 11px;
      border-bottom: 1px solid #E2E8F0;
    }

    .brand-logo {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background-color: #0F172A;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
      overflow: hidden;
    }

    .brand-name {
      font-size: 15px;
      font-weight: 700;
      color: #0F172A;
      letter-spacing: -0.02em;
    }

    .brand-company {
      font-size: 11px;
      font-weight: 500;
      color: #64748B;
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }

    .sidebar-nav {
      flex: 1;
      padding: 12px 10px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      overflow-y: auto;
    }

    .nav-divider {
      height: 1px;
      background-color: #E2E8F0;
      margin: 8px 6px;
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 9px 12px;
      border-radius: 8px;
      color: #64748B;
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.14s ease;
      position: relative;

      &:hover {
        background-color: #F8FAFC;
        color: #0F172A;
      }

      &.active {
        background-color: #F1F5F9;
        color: #0F172A;
        font-weight: 600;

        &::before {
          content: '';
          position: absolute;
          left: 0;
          top: 7px;
          bottom: 7px;
          width: 3px;
          border-radius: 0 3px 3px 0;
          background-color: #0F172A;
        }
      }
    }

    .sidebar.collapsed .nav-link {
      justify-content: center;
      padding: 10px 0;
    }

    .sidebar-footer {
      padding: 12px 10px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .user-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px;
      border-radius: 8px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;

      &.user-card-collapsed {
        justify-content: center;
        padding: 6px;
      }
    }

    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background-color: #0F172A;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .user-meta {
      min-width: 0;
      flex: 1;
    }

    .user-name {
      font-size: 12px;
      font-weight: 600;
      color: #0F172A;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-role {
      font-size: 10.5px;
      color: #64748B;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .footer-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      border-radius: 7px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      border: 1px solid transparent;
      background: transparent;
      color: #64748B;
      cursor: pointer;
      transition: all 0.14s ease;

      &:hover {
        background-color: #F1F5F9;
        color: #0F172A;
      }
    }

    .logout-btn:hover {
      background-color: #FEE2E2;
      color: #B91C1C;
    }

    .sidebar.collapsed .footer-btn {
      justify-content: center;
      padding: 8px 0;
    }
  `]
})
export class SidebarComponent {
  readonly authService = inject(AuthService);

  @Input() collapsed = false;
  @Output() toggleCollapse = new EventEmitter<void>();
  @Output() logoutClick = new EventEmitter<void>();

  readonly navItems: NavItem[] = [
    {
      label: 'Dashboard',
      route: '/dashboard',
      icon: 'dashboard',
      allowedRoles: ['ROLE_ADMIN', 'ROLE_LOGISTICA', 'ROLE_QA_QC', 'ROLE_ALMACEN']
    },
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
      label: 'Inventario',
      route: '/inventario',
      icon: 'boxes',
      allowedRoles: ['ROLE_ADMIN', 'ROLE_LOGISTICA', 'ROLE_QA_QC', 'ROLE_ALMACEN']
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
    },
    {
      label: 'Reportes',
      route: '/reportes',
      icon: 'bar-chart',
      allowedRoles: ['ROLE_ADMIN']
    },
    {
      label: 'Configuración',
      route: '/configuracion',
      icon: 'settings',
      allowedRoles: ['ROLE_ADMIN'],
      dividerBefore: true
    }
  ];

  readonly visibleNavItems = computed(() =>
    this.navItems.filter(item => this.authService.hasRole(item.allowedRoles))
  );
}
