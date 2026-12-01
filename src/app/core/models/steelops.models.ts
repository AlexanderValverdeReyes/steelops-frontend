// ============================================================================
// STEELOPS WMS — STRICT CONTRACTS SYNCHRONIZED 100% WITH STEELOPS-BACKEND
// ============================================================================

export type EstadoAduanero =
  | 'TRANSITO_MARITIMO'
  | 'ADUANA_AGENTE'
  | 'DESCARGA_PATIO'
  | 'CONCLUIDO';

export type EstadoQa = 'CUARENTENA' | 'LIBERADO' | 'RECHAZADO';

export type EstadoRetazo = 'DISPONIBLE' | 'ASIGNADO';

export type RolNombre =
  | 'ROLE_ADMIN'
  | 'ROLE_LOGISTICA'
  | 'ROLE_QA_QC'
  | 'ROLE_ALMACEN';

export type TipoSobrante = 'RETAZO_UTIL' | 'SCRAP';

// 0. Autenticación (/api/v1/auth)
export interface LoginRequestDTO {
  username: string;
  password: string;
}

export interface AuthResponseDTO {
  token: string;
  username: string;
  nombreCompleto: string;
  cargo: string;
  rol: RolNombre | string;
}

// 1. Dashboard (/api/v1/dashboard)
export interface MiniKanbanColumnaDTO {
  cantidad: number;
  toneladasTotales: number;
  embarques: ImportacionResponseDTO[];
}

export interface DashboardResumenResponseDTO {
  tonelajeTransito: number;
  tonelajeAduanaRiesgo: number;
  stockLiberadoKg: number;
  metrosRetazosUtiles: number;
  alertasReactivas: string[];
  miniKanban: Record<string, MiniKanbanColumnaDTO>;
  ultimosMovimientos: AuditoriaLogResponseDTO[];
}

// 2. Importaciones (/api/v1/importaciones)
export interface ImportacionRequestDTO {
  codigoImp?: string;
  proveedor: string;
  paisOrigen: string;
  tipoMaterial: string;
  normaAstm: string;
  toneladas: number;
  diasEnPuerto?: number;
  dua?: string;
  bl?: string;
  incoterm: string;
}

export interface ImportacionResponseDTO {
  id: number;
  codigoImp: string;
  proveedor: string;
  paisOrigen: string;
  tipoMaterial: string;
  normaAstm: string;
  toneladas: number;
  estadoAduanero: EstadoAduanero;
  diasEnPuerto: number;
  dua: string;
  bl: string;
  incoterm: string;
  fechaRegistro: string;
  enRiesgoDemora: boolean;
}

export interface ExpedienteImportacionResponseDTO {
  importacionId: number;
  codigoImp: string;
  proveedor: string;
  paisOrigen: string;
  tipoMaterial: string;
  normaAstm: string;
  toneladas: number;
  estadoAduanero: EstadoAduanero;
  incoterm: string;
  dua: string;
  bl: string;
  packingList: string;
  facturaCif: string;
  valorEstimadoUsd: number;
  puertoDestino: string;
  agenteAduanal: string;
  checklistDocumental: string[];
}

// 3. Recepción QA/QC (/api/v1/qa-qc)
export interface ValidarMtrRequestDTO {
  inspectorResponsable: string;
  carbonoPct: number;
  manganesoPct: number;
  limiteFluenciaMpa: number;
  observaciones?: string;
}

export interface RechazarRncRequestDTO {
  inspectorResponsable: string;
  observacionesRnc: string;
  carbonoPct?: number | null;
  manganesoPct?: number | null;
  limiteFluenciaMpa?: number | null;
}

export interface InspeccionQaQcResponseDTO {
  id: number | null;
  loteId: number;
  codigoLote: string;
  tipoPerfil: string;
  normaAstm: string;
  coladaHeatNumber: string;
  longitudDisponibleM: number;
  pesoDisponibleKg: number;
  ubicacionPatio: string;
  estadoQa: EstadoQa;
  mtrAdjunto: boolean;
  inspectorResponsable: string;
  resultado: string;
  carbonoPct: number | null;
  manganesoPct: number | null;
  limiteFluenciaMpa: number | null;
  observacionesRnc: string | null;
  fechaInspeccion: string | null;
}

// 4. Inventario (/api/v1/inventario)
export interface LoteInventarioResponseDTO {
  id: number;
  codigoLote: string;
  tipoPerfil: string;
  normaAstm: string;
  coladaHeatNumber: string;
  longitudInicialM: number;
  longitudDisponibleM: number;
  pesoInicialKg: number;
  pesoDisponibleKg: number;
  ubicacionPatio: string;
  estadoQa: EstadoQa;
  mtrAdjunto: boolean;
  importacionId: number | null;
  codigoImp: string | null;
  otAsignadaId: number | null;
  codigoOtAsignada: string | null;
  nombreProyectoOt: string | null;
}

// 5. Simulador de Corte y Retazos (/api/v1/cortes, /api/v1/retazos)
export interface EjecutarCorteRequestDTO {
  loteId: number;
  otDestinoId: number;
  longitudRequeridaM: number;
  ejecutadoPor?: string;
}

export interface ReasignarRetazoRequestDTO {
  otAsignadaId: number;
  usuarioResponsable?: string;
}

export interface RetazoUtilResponseDTO {
  id: number;
  codigoHijo: string;
  lotePadreId: number | null;
  codigoLotePadre: string | null;
  coladaOriginal: string;
  tipoPerfil: string;
  normaAstm: string;
  longitudRemanenteM: number;
  pesoEstimadoKg: number;
  estado: EstadoRetazo;
  otAsignadaId: number | null;
  codigoOtAsignada: string | null;
  nombreProyectoOt: string | null;
  fechaGeneracion: string;
}

export interface RegistroCorteResponseDTO {
  id: number;
  loteOrigenId: number;
  codigoLoteOrigen: string;
  coladaHeatNumber: string;
  otDestinoId: number;
  codigoOtDestino: string;
  nombreProyectoOt: string;
  longitudRequeridaM: number;
  sobranteM: number;
  tipoSobrante: TipoSobrante;
  scrapGeneradoKg: number;
  retazoGenerado: RetazoUtilResponseDTO | null;
  ejecutadoPor: string;
  fechaCorte: string;
  mensajeResultado: string | null;
}

export interface ScrapAcumuladoResponseDTO {
  totalScrapAcumuladoKg: number;
  cantidadCortesConScrap: number;
  umbralMinimoRetazoM: number;
  historialCortes: RegistroCorteResponseDTO[];
}

// 6. Despachos y Órdenes de Trabajo (/api/v1/despachos, /api/v1/ordenes-trabajo)
export interface OrdenTrabajoResponseDTO {
  id: number;
  codigoOt: string;
  nombreProyecto: string;
  cliente: string;
  estado: string;
}

export interface ItemDespachoRequestDTO {
  loteId: number;
  longitudRetiradaM: number;
  pesoRetiradoKg?: number;
}

export interface DespachoRequestDTO {
  ordenTrabajoId: number;
  supervisorResponsable: string;
  observaciones?: string;
  items: ItemDespachoRequestDTO[];
}

export interface DetalleDespachoResponseDTO {
  id: number;
  loteId: number;
  codigoLote: string;
  tipoPerfil: string;
  normaAstm: string;
  coladaHeatNumber: string;
  longitudRetiradaM: number;
  pesoRetiradoKg: number;
}

export interface DespachoResponseDTO {
  id: number;
  codigoVale: string;
  ordenTrabajoId: number;
  codigoOt: string;
  nombreProyecto: string;
  cliente: string;
  supervisorResponsable: string;
  pesoTotalKg: number;
  observaciones: string | null;
  fechaDespacho: string;
  detalles: DetalleDespachoResponseDTO[];
}

// 7. Reportes y Auditoría (/api/v1/reportes)
export interface ReporteMetricasResponseDTO {
  kgAprovechados: number;
  kgScrap: number;
  kgRetazosUtiles: number;
  porcentajeEficiencia: number;
  diasPromedioAduana: number;
  totalLotesPorEstado: Record<string, number>;
  toneladasPorEstadoAduanero: Record<string, number>;
  totalDespachosEmitidos: number;
}

export interface AuditoriaLogResponseDTO {
  id: number;
  usuario: string;
  modulo: string;
  accion: string;
  detalle: string;
  fechaHora: string;
}

// 8. Configuración (/api/v1/configuracion)
export interface ConfiguracionResponseDTO {
  diasAlertaAduana: number;
  longitudMinRetazo: number;
  almacenActivo: string;
  empresaNombre: string;
  parametros: Record<string, string>;
}

export interface ConfiguracionUpdateRequestDTO {
  diasAlertaAduana: number;
  longitudMinRetazo: number;
  almacenActivo: string;
  empresaNombre: string;
}

// Excepciones Estándar Backend
export interface ErrorResponseDTO {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}

// UI Toast Notification
export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'danger' | 'info';
  title: string;
  message: string;
}
