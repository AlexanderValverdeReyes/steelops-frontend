import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImportacionResponseDTO } from '../../../core/models/steelops.models';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { AppIconComponent } from '../app-icon/app-icon.component';

@Component({
  selector: 'app-kanban-card',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent, AppIconComponent],
  template: `
    <article class="kanban-card" [class.risk-border]="importacion.enRiesgoDemora">
      <div class="kc-top">
        <span class="kc-code">{{ importacion.codigoImp }}</span>
        @if (importacion.enRiesgoDemora) {
          <app-status-badge status="EN RIESGO" label="En riesgo"></app-status-badge>
        } @else {
          <app-status-badge [status]="importacion.estadoAduanero"></app-status-badge>
        }
      </div>

      <div class="kc-provider">
        <strong>{{ importacion.proveedor }}</strong>
        <span class="kc-country">{{ importacion.paisOrigen }}</span>
      </div>

      <div class="kc-material">
        <span>{{ importacion.tipoMaterial }}</span>
        <span class="kc-norma">{{ importacion.normaAstm }}</span>
      </div>

      <div class="kc-metrics tabular-nums">
        <div class="kc-metric-box">
          <span class="kc-metric-label">Tonelaje</span>
          <strong class="kc-metric-val">{{ importacion.toneladas | number:'1.1-1' }} T</strong>
        </div>
        <div class="kc-metric-box">
          <span class="kc-metric-label">Días puerto</span>
          <strong class="kc-metric-val" [class.text-danger]="importacion.enRiesgoDemora">
            {{ importacion.diasEnPuerto }} d
          </strong>
        </div>
        <div class="kc-metric-box">
          <span class="kc-metric-label">Incoterm</span>
          <strong class="kc-metric-val">{{ importacion.incoterm }}</strong>
        </div>
      </div>

      <div class="kc-docs tabular-nums">
        <div><span>DUA:</span> {{ importacion.dua }}</div>
        <div><span>B/L:</span> {{ importacion.bl }}</div>
      </div>

      <div class="kc-actions">
        <button
          type="button"
          class="btn-secondary btn-sm"
          (click)="viewExpediente.emit(importacion)"
        >
          <app-icon name="file-text" [size]="13"></app-icon>
          <span>Expediente</span>
        </button>

        @if (importacion.estadoAduanero !== 'CONCLUIDO') {
          <button
            type="button"
            class="btn-primary btn-sm"
            [disabled]="advancing"
            (click)="advanceStage.emit(importacion)"
          >
            <span>Avanzar →</span>
          </button>
        }
      </div>
    </article>
  `,
  styles: [`
    .kanban-card {
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;

      &:hover {
        border-color: #CBD5E1;
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.06);
      }

      &.risk-border {
        border-left: 3px solid #B91C1C;
      }
    }

    .kc-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .kc-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      font-weight: 700;
      color: #0F172A;
    }

    .kc-provider {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 13px;
      color: #0F172A;

      .kc-country {
        font-size: 11px;
        color: #64748B;
        background-color: #F8FAFC;
        padding: 2px 7px;
        border-radius: 9999px;
        border: 1px solid #E2E8F0;
      }
    }

    .kc-material {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      color: #475569;

      .kc-norma {
        font-weight: 600;
        color: #0F172A;
      }
    }

    .kc-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      background-color: #F8FAFC;
      border: 1px solid #F1F5F9;
      border-radius: 7px;
      padding: 7px 9px;
    }

    .kc-metric-box {
      display: flex;
      flex-direction: column;

      .kc-metric-label {
        font-size: 10px;
        color: #64748B;
      }
      .kc-metric-val {
        font-size: 12px;
        color: #0F172A;
      }
      .text-danger {
        color: #B91C1C;
      }
    }

    .kc-docs {
      font-size: 11px;
      color: #64748B;
      display: flex;
      flex-direction: column;
      gap: 2px;

      span {
        font-weight: 600;
        color: #475569;
      }
    }

    .kc-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 6px;
      border-top: 1px solid #F1F5F9;
    }
  `]
})
export class KanbanCardComponent {
  @Input({ required: true }) importacion!: ImportacionResponseDTO;
  @Input() advancing = false;

  @Output() viewExpediente = new EventEmitter<ImportacionResponseDTO>();
  @Output() advanceStage = new EventEmitter<ImportacionResponseDTO>();
}
