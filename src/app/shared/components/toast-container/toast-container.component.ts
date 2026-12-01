import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';
import { AppIconComponent } from '../app-icon/app-icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, AppIconComponent],
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastService.toastsSignal(); track toast.id) {
        <div class="toast-card" [attr.data-type]="toast.type">
          <div class="toast-icon">
            @switch (toast.type) {
              @case ('success') {
                <app-icon name="check-circle" [size]="18"></app-icon>
              }
              @case ('warning') {
                <app-icon name="alert-triangle" [size]="18"></app-icon>
              }
              @case ('danger') {
                <app-icon name="x-circle" [size]="18"></app-icon>
              }
              @default {
                <app-icon name="info" [size]="18"></app-icon>
              }
            }
          </div>
          <div class="toast-content">
            <div class="toast-title">{{ toast.title }}</div>
            <div class="toast-msg">{{ toast.message }}</div>
          </div>
          <button
            type="button"
            class="toast-dismiss"
            aria-label="Cerrar notificación"
            (click)="toastService.dismiss(toast.id)"
          >
            <app-icon name="x" [size]="15"></app-icon>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 390px;
      width: calc(100vw - 40px);
      pointer-events: none;
    }

    .toast-card {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-left: 4px solid #0F172A;
      border-radius: 10px;
      padding: 13px 15px;
      box-shadow: 0 10px 24px -4px rgba(15, 23, 42, 0.14);

      &[data-type="success"] {
        border-left-color: #15803D;
        .toast-icon { color: #15803D; }
      }
      &[data-type="warning"] {
        border-left-color: #B45309;
        .toast-icon { color: #B45309; }
      }
      &[data-type="danger"] {
        border-left-color: #B91C1C;
        .toast-icon { color: #B91C1C; }
      }
      &[data-type="info"] {
        border-left-color: #1D4ED8;
        .toast-icon { color: #1D4ED8; }
      }
    }

    .toast-icon {
      margin-top: 1px;
    }

    .toast-content {
      flex: 1;
      min-width: 0;
    }

    .toast-title {
      font-size: 13px;
      font-weight: 700;
      color: #0F172A;
    }

    .toast-msg {
      font-size: 12px;
      color: #475569;
      margin-top: 2px;
      line-height: 1.4;
    }

    .toast-dismiss {
      background: transparent;
      border: none;
      color: #94A3B8;
      cursor: pointer;
      padding: 2px;
      border-radius: 4px;

      &:hover {
        color: #0F172A;
        background-color: #F1F5F9;
      }
    }
  `]
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
