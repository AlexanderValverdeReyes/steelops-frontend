import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';
import { ToastContainerComponent } from '../toast-container/toast-container.component';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { ConfiguracionService } from '../../../core/services/configuracion.service';

@Component({
  selector: 'app-main-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    TopbarComponent,
    ToastContainerComponent
  ],
  template: `
    <div class="shell-layout">
      <app-sidebar
        [collapsed]="sidebarCollapsed()"
        (toggleCollapse)="toggleSidebar()"
        (logoutClick)="onLogout()"
      ></app-sidebar>

      <div class="shell-main">
        <app-topbar [activeViewName]="activeViewName()"></app-topbar>

        <main class="shell-content">
          <router-outlet></router-outlet>
        </main>
      </div>

      <app-toast-container></app-toast-container>
    </div>
  `,
  styles: [`
    .shell-layout {
      display: flex;
      min-height: 100vh;
      background-color: #F8FAFC;
    }

    .shell-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .shell-content {
      flex: 1;
      padding: 24px 28px;
      max-width: 1600px;
      width: 100%;
      margin: 0 auto;

      @media (max-width: 768px) {
        padding: 16px;
      }
    }
  `]
})
export class MainShellComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly configService = inject(ConfiguracionService);

  readonly sidebarCollapsed = signal<boolean>(false);
  readonly activeViewName = signal<string>('Dashboard');

  ngOnInit(): void {
    this.updateViewName(this.router.url);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(event => {
        this.updateViewName(event.urlAfterRedirects);
      });

    this.dashboardService.refrescarAlertas();
    this.configService.obtenerConfiguracion().subscribe({ error: () => {} });
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update(v => !v);
  }

  onLogout(): void {
    this.authService.logout(true);
  }

  private updateViewName(url: string): void {
    if (url.includes('/importaciones')) {
      this.activeViewName.set('Importaciones');
    } else if (url.includes('/qa-qc')) {
      this.activeViewName.set('Recepción QA/QC');
    } else if (url.includes('/inventario')) {
      this.activeViewName.set('Inventario');
    } else if (url.includes('/retazos')) {
      this.activeViewName.set('Simulador de corte');
    } else if (url.includes('/despachos')) {
      this.activeViewName.set('Despachos');
    } else if (url.includes('/reportes')) {
      this.activeViewName.set('Reportes');
    } else if (url.includes('/configuracion')) {
      this.activeViewName.set('Configuración');
    } else {
      this.activeViewName.set('Dashboard');
    }
  }
}
