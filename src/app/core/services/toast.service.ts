import { Injectable, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ToastMessage } from '../models/steelops.models';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private readonly toastsSubject = new BehaviorSubject<ToastMessage[]>([]);
  readonly toasts$ = this.toastsSubject.asObservable();
  readonly toastsSignal = signal<ToastMessage[]>([]);

  show(type: ToastMessage['type'], title: string, message: string, durationMs = 4500): void {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const toast: ToastMessage = { id, type, title, message };
    const updated = [...this.toastsSubject.value, toast];
    this.toastsSubject.next(updated);
    this.toastsSignal.set(updated);

    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  success(title: string, message: string): void {
    this.show('success', title, message);
  }

  warning(title: string, message: string): void {
    this.show('warning', title, message);
  }

  danger(title: string, message: string): void {
    this.show('danger', title, message, 6000);
  }

  info(title: string, message: string): void {
    this.show('info', title, message);
  }

  dismiss(id: string): void {
    const filtered = this.toastsSubject.value.filter(t => t.id !== id);
    this.toastsSubject.next(filtered);
    this.toastsSignal.set(filtered);
  }
}
