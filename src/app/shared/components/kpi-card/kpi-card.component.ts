import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppIconComponent } from '../app-icon/app-icon.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule, AppIconComponent, StatusBadgeComponent],
  template: `
    <article
      class="kpi-card"
      [class.clickable]="clickable"
      (click)="onCardClick()"
    >
      <div class="kpi-top">
        <span class="kpi-title">{{ title }}</span>
        @if (icon) {
          <span class="kpi-icon-box" [attr.data-tone]="tone">
            <app-icon [name]="icon" [size]="17"></app-icon>
          </span>
        }
      </div>

      <div class="kpi-value-row">
        <span class="kpi-value tabular-nums">{{ value ?? '0' }}</span>
        @if (unit) {
          <span class="kpi-unit">{{ unit }}</span>
        }
      </div>

      <div class="kpi-footer">
        @if (badgeStatus || badgeLabel) {
          <app-status-badge
            [status]="badgeStatus"
            [label]="badgeLabel"
          ></app-status-badge>
        }
        @if (subtitle) {
          <span class="kpi-subtitle">{{ subtitle }}</span>
        }
      </div>
    </article>
  `,
  styles: [`
    .kpi-card {
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;

      &.clickable {
        cursor: pointer;
        &:hover {
          border-color: #CBD5E1;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        }
      }
    }

    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .kpi-title {
      font-size: 12.5px;
      font-weight: 600;
      color: #64748B;
    }

    .kpi-icon-box {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background-color: #F1F5F9;
      color: #0F172A;

      &[data-tone="success"] {
        background-color: #DCFCE7;
        color: #15803D;
      }
      &[data-tone="warning"] {
        background-color: #FEF3C7;
        color: #B45309;
      }
      &[data-tone="info"] {
        background-color: #DBEAFE;
        color: #1D4ED8;
      }
      &[data-tone="danger"] {
        background-color: #FEE2E2;
        color: #B91C1C;
      }
    }

    .kpi-value-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }

    .kpi-value {
      font-size: 26px;
      font-weight: 700;
      color: #0F172A;
      letter-spacing: -0.025em;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;
    }

    .kpi-unit {
      font-size: 13px;
      font-weight: 600;
      color: #64748B;
    }

    .kpi-footer {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-height: 22px;
    }

    .kpi-subtitle {
      font-size: 12px;
      color: #64748B;
    }
  `]
})
export class KpiCardComponent {
  @Input() title = '';
  @Input() value: string | number | null = '0';
  @Input() unit = '';
  @Input() subtitle = '';
  @Input() icon = '';
  @Input() tone: 'default' | 'success' | 'warning' | 'info' | 'danger' = 'default';
  @Input() badgeStatus = '';
  @Input() badgeLabel = '';
  @Input() clickable = false;

  @Output() cardClick = new EventEmitter<void>();

  onCardClick(): void {
    if (this.clickable) {
      this.cardClick.emit();
    }
  }
}
