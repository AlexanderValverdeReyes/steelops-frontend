import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { MainShellComponent } from './shared/components/main-shell/main-shell.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ImportacionesComponent } from './features/importaciones/importaciones.component';
import { QaQcComponent } from './features/qa-qc/qa-qc.component';
import { InventarioComponent } from './features/inventario/inventario.component';
import { RetazosComponent } from './features/retazos/retazos.component';
import { DespachosComponent } from './features/despachos/despachos.component';
import { ReportesComponent } from './features/reportes/reportes.component';
import { ConfiguracionComponent } from './features/configuracion/configuracion.component';

const ALL_ROLES = ['ROLE_ADMIN', 'ROLE_LOGISTICA', 'ROLE_QA_QC', 'ROLE_ALMACEN'];

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    title: 'Iniciar Sesión — SteelOps WMS'
  },
  {
    path: '',
    component: MainShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN', 'ROLE_LOGISTICA', 'ROLE_QA_QC', 'ROLE_ALMACEN'] },
        title: 'Dashboard Operativo — SteelOps WMS'
      },
      {
        path: 'importaciones',
        component: ImportacionesComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN', 'ROLE_LOGISTICA'] },
        title: 'Importaciones — SteelOps WMS'
      },
      {
        path: 'qa-qc',
        component: QaQcComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN', 'ROLE_QA_QC'] },
        title: 'Recepción QA/QC — SteelOps WMS'
      },
      {
        path: 'inventario',
        component: InventarioComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN', 'ROLE_LOGISTICA', 'ROLE_QA_QC', 'ROLE_ALMACEN'] },
        title: 'Inventario de Patio — SteelOps WMS'
      },
      {
        path: 'retazos',
        component: RetazosComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN', 'ROLE_ALMACEN'] },
        title: 'Simulador de Corte y Retazos — SteelOps WMS'
      },
      {
        path: 'despachos',
        component: DespachosComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN', 'ROLE_ALMACEN'] },
        title: 'Despachos a Obra — SteelOps WMS'
      },
      {
        path: 'reportes',
        component: ReportesComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN'] },
        title: 'Reportes y Auditoría — SteelOps WMS'
      },
      {
        path: 'configuracion',
        component: ConfiguracionComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ROLE_ADMIN'] },
        title: 'Configuración — SteelOps WMS'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
