import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppIconComponent } from '../app-icon/app-icon.component';

@Component({
  selector: 'app-modal-dialog',
  standalone: true,
  imports: [CommonModule, AppIconComponent],
  template: `
    <dialog
      #dialogEl
      class="steelops-dialog"
      [style.max-width]="maxWidth"
      aria-labelledby="modal-dialog-heading"
      (close)="onNativeClose()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
    >
      <div class="modal-header">
        <div>
          <h2 id="modal-dialog-heading" class="modal-title">{{ title }}</h2>
          @if (subtitle) {
            <p class="modal-subtitle">{{ subtitle }}</p>
          }
        </div>
        <button
          type="button"
          class="modal-close-btn"
          aria-label="Cerrar ventana"
          (click)="closeModal()"
        >
          <app-icon name="x" [size]="18"></app-icon>
        </button>
      </div>

      <div class="modal-body">
        <ng-content></ng-content>
      </div>
    </dialog>
  `,
  styles: [`
    .steelops-dialog {
      width: calc(100% - 32px);
      margin: auto;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      background-color: #FFFFFF;
      color: #0F172A;
      padding: 0;
      box-shadow: 0 20px 38px -6px rgba(15, 23, 42, 0.18);
      overscroll-behavior: contain;
    }

    .steelops-dialog:not([open]) {
      display: none;
    }

    .modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 22px;
      border-bottom: 1px solid #E2E8F0;
    }

    .modal-title {
      font-size: 16px;
      font-weight: 700;
      color: #0F172A;
    }

    .modal-subtitle {
      font-size: 12.5px;
      color: #64748B;
      margin-top: 2px;
    }

    .modal-close-btn {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 8px;
      width: 32px;
      height: 32px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #64748B;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;

      &:hover {
        background-color: #F1F5F9;
        color: #0F172A;
      }
    }

    .modal-body {
      padding: 20px 22px;
      max-height: 78vh;
      overflow-y: auto;
    }
  `]
})
export class ModalDialogComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() maxWidth = '540px';
  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialogEl', { static: true }) dialogRef!: ElementRef<HTMLDialogElement>;

  private pressedOutside = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.dialogRef?.nativeElement) {
      const dialog = this.dialogRef.nativeElement;
      if (this.isOpen && !dialog.open) {
        dialog.showModal();
      } else if (!this.isOpen && dialog.open) {
        dialog.close();
      }
    }
  }

  closeModal(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    } else {
      this.closed.emit();
    }
  }

  onNativeClose(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog) {
      dialog.returnValue = '';
    }
    this.closed.emit();
  }

  onPointerDown(event: PointerEvent): void {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog) return;
    this.pressedOutside = this.isOutside(event, dialog);
  }

  onPointerUp(event: PointerEvent): void {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog) return;
    if (this.pressedOutside && this.isOutside(event, dialog)) {
      dialog.close();
    }
    this.pressedOutside = false;
  }

  private isOutside(event: PointerEvent, dialog: HTMLDialogElement): boolean {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }
}
