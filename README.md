# SteelOps WMS — Front-End SPA (Angular 18)

Aplicación web *Single Page Application* (SPA) desarrollada en **Angular 18.2.0** con arquitectura **100 % Standalone Components y Angular Signals** para el sistema de gestión de almacenes de acero estructural **SteelOps WMS** de **Echeverría Izquierdo S.A.**

---

## Características Principales

* **Arquitectura Reactiva Moderna:** Combina **Angular Signals** (`signal`, `computed`, `effect`) para el estado sincrónico de la interfaz y **RxJS** (`Observable`, `BehaviorSubject`, `tap`, `catchError`) para transacciones HTTP y sincronización cruzada de alertas en tiempo real.
* **Seguridad en Cliente y Control de Acceso (RBAC):**
  * `authInterceptor`: Inyecta automáticamente la cabecera `Authorization: Bearer <jwt>` en todas las peticiones hacia `/api/v1/**` y traduce respuestas HTTP `400`, `401`, `403`, `409` y `0` en notificaciones visuales mediante `ToastService`.
  * `authGuard` y `roleGuard`: Protegen las rutas según sesión activa y permisos del rol asignado (`ROLE_ADMIN`, `ROLE_LOGISTICA`, `ROLE_QA_QC`, `ROLE_ALMACEN`), complementados con filtrado dinámico del menú lateral (`SidebarComponent`).
* **Tipado Estricto 1:1:** Contratos TypeScript en `steelops.models.ts` (24 interfaces y tipos de unión) sincronizados con los DTO de entrada y salida de Spring Boot.
* **Diseño Industrial Enterprise Light SaaS:** Sistema modular de estilos en **SASS** con alineación tabular numérica (`tabular-nums`), modales nativos `<dialog>` y biblioteca propia de iconos vectoriales SVG.

---

## Estructura de Carpetas (`src/app/`)

```text
steelops-frontend/
├── angular.json
├── package.json
└── src/
    ├── styles/                  # Tokens SASS (_variables, _mixins, _badges, _tables)
    └── app/
        ├── app.config.ts        # Configuración global (Router + HttpClient con authInterceptor)
        ├── app.routes.ts        # Definición de rutas protegidas con authGuard y roleGuard
        ├── core/
        │   ├── guards/          # auth.guard.ts y role.guard.ts
        │   ├── interceptors/    # auth.interceptor.ts
        │   ├── models/          # steelops.models.ts (contratos REST tipados)
        │   └── services/        # 10 servicios singleton (Auth, Dashboard, Importacion, QaQc, Inventario, Corte, Despacho, Reporte, Configuracion, Toast)
        ├── shared/components/   # 9 componentes reutilizables (MainShell, Sidebar, Topbar, KpiCard, KanbanCard, StatusBadge, ModalDialog, ToastContainer, AppIcon)
        └── features/            # 9 vistas funcionales:
            ├── auth/login/      # Inicio de sesión y selector rápido demostrativo de 4 roles
            ├── dashboard/       # KPIs ejecutivos, comparativa ASTM A36/A572, mini-Kanban y alertas
            ├── importaciones/   # Tablero Kanban aduanero de 4 etapas y modal de expediente DUA/BL
            ├── qa-qc/           # Inspección por colada, validación MTR y reporte RNC
            ├── inventario/      # Búsqueda multicriterio en vivo, ficha técnica y exportación CSV
            ├── retazos/         # Simulador de corte CNC con validador cruzado y gestión de retazos
            ├── despachos/       # Emisión de vales maestro-detalle con selección múltiple de lotes
            ├── reportes/        # Ratios de eficiencia metalúrgica y bitácora de auditoría
            └── configuracion/   # Administración en caliente de umbrales operativos
```

---

## Requisitos Previos e Instalación

* **Node.js:** v18.19.1+, v20.11.1+ o v22+ (LTS recomendado)
* **NPM:** v10+
* **Back-End activo:** `steelops-backend` ejecutándose en `http://localhost:8080`

### Pasos de Ejecución Local

1. **Instalar dependencias** (solo la primera vez):
   ```powershell
   cd steelops-frontend
   npm install
   ```

2. **Iniciar el servidor de desarrollo:**
   ```powershell
   npm start
   ```

3. **Acceder a la aplicación:**
   Abre tu navegador en `http://localhost:4200`. Puedes iniciar sesión usando los botones de acceso rápido en la pantalla de login o ingresando manualmente cualquiera de los perfiles (`admin`, `logistica`, `qaqc`, `almacen` con contraseña `Password123!`).

---

## Compilación para Producción

Para generar los artefactos estáticos optimizados en `dist/`:

```powershell
npm run build
```