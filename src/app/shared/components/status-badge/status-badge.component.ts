import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="badgeClass">
      @if (showDot) {
        <span class="badge-dot"></span>
      }
      {{ displayLabel }}
    </span>
  `
})
export class StatusBadgeComponent {
  @Input() status = '';
  @Input() label = '';
  @Input() showDot = true;

  get displayLabel(): string {
    if (this.label) return this.label;
    switch (this.status) {
      case 'TRANSITO_MARITIMO':
        return 'Tránsito';
      case 'ADUANA_AGENTE':
        return 'En proceso';
      case 'DESCARGA_PATIO':
        return 'En patio';
      case 'CONCLUIDO':
        return 'Cerrado';
      case 'LIBERADO':
        return 'Liberado';
      case 'CUARENTENA':
      case 'EN_CUARENTENA':
        return 'Cuarentena';
      case 'RECHAZADO':
        return 'Rechazado';
      case 'APROBADO':
        return 'Validado';
      case 'DISPONIBLE':
        return 'Disponible';
      case 'ASIGNADO':
        return 'En curso';
      case 'RETAZO_UTIL':
        return 'Retazo útil';
      case 'SCRAP':
        return 'Scrap';
      case 'ACTIVA':
        return 'En ruta';
      case 'EN_FABRICACION':
        return 'En proceso';
      default:
        return this.status || 'Emitido';
    }
  }

  get badgeClass(): string {
    const key = (this.status || this.label || '').toUpperCase().trim();
    if (
      [
        'LIBERADO',
        'APROBADO',
        'VALIDADO',
        'DISPONIBLE',
        'EN RUTA',
        'REGISTRADO',
        'ACTIVA',
        'RETAZO_UTIL',
        'SI',
        'SUCCESS'
      ].includes(key)
    ) {
      return 'badge-success';
    }
    if (
      [
        'CUARENTENA',
        'EN_CUARENTENA',
        'PENDIENTE',
        'EN PROCESO',
        'EN INSPECCIÓN',
        'ADUANA_AGENTE',
        'EN_FABRICACION',
        'WARNING'
      ].includes(key)
    ) {
      return 'badge-warning';
    }
    if (
      [
        'TRANSITO_MARITIMO',
        'TRÁNSITO',
        'TRANSITO',
        'DOCUMENTACIÓN',
        'EN CURSO',
        'ASIGNADO',
        'INFO'
      ].includes(key)
    ) {
      return 'badge-info';
    }
    if (
      [
        'RECHAZADO',
        'EN RIESGO',
        'RIESGO',
        'RNC',
        'SCRAP',
        'NO',
        'DANGER'
      ].includes(key)
    ) {
      return 'badge-danger';
    }
    return 'badge-neutral';
  }
}
