import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ToastContainerComponent } from '../../../shared/components/toast-container/toast-container.component';

interface DemoAccount {
  username: string;
  label: string;
  roleTag: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ToastContainerComponent],
  template: `
    <div class="login-viewport">
      <div class="login-card">
        <!-- Brand Header -->
        <div class="login-brand">
          <div class="brand-logo" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M5 7H19M5 17H19M12 7V17M8.5 7V17M15.5 7V17" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="brand-titles">
            <span class="brand-name">SteelOps</span>
            <span class="brand-module">MÓDULO DE ABASTECIMIENTO</span>
          </div>
        </div>

        <!-- Welcome Heading -->
        <div class="login-header">
          <h1 class="login-title">Bienvenido de nuevo</h1>
          <p class="login-subtitle">Ingresa a tu cuenta de operaciones</p>
        </div>

        <!-- Reactive Login Form -->
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-group">
            <label class="form-label" for="username">Usuario o correo corporativo</label>
            <input
              id="username"
              type="text"
              class="form-control"
              formControlName="username"
              placeholder="Ej. admin, logistica, qaqc, almacen"
              autocomplete="username"
              autofocus
            />
            @if (loginForm.controls.username.invalid && loginForm.controls.username.touched) {
              <span class="form-error">Ingresa tu usuario corporativo obligatorio.</span>
            }
          </div>

          <div class="form-group">
            <label class="form-label" for="password">
              <span>Contraseña</span>
              <span class="pwd-hint">Estándar: Password123!</span>
            </label>
            <input
              id="password"
              type="password"
              class="form-control"
              formControlName="password"
              placeholder="••••••••••••"
              autocomplete="current-password"
            />
            @if (loginForm.controls.password.invalid && loginForm.controls.password.touched) {
              <span class="form-error">La contraseña debe tener al menos 4 caracteres.</span>
            }
          </div>

          @if (errorMessage()) {
            <div class="login-alert">
              {{ errorMessage() }}
            </div>
          }

          <button
            type="submit"
            class="btn-primary login-submit-btn"
            [disabled]="loading()"
          >
            @if (loading()) {
              <span>Verificando credenciales...</span>
            } @else {
              <span>Iniciar sesión</span>
            }
          </button>
        </form>

        <!-- Quick Demo Role Access -->
        <div class="demo-access-section">
          <div class="demo-divider">
            <span>Acceso rápido demostrativo (4 roles)</span>
          </div>
          <div class="demo-grid">
            @for (acc of demoAccounts; track acc.username) {
              <button
                type="button"
                class="demo-role-btn"
                (click)="fillAndLogin(acc.username)"
                [disabled]="loading()"
              >
                <span class="demo-user">{{ acc.username }}</span>
                <span class="demo-tag">{{ acc.roleTag }}</span>
              </button>
            }
          </div>
        </div>

        <div class="login-footer">
          Echeverría Izquierdo S.A. · Patio Principal Lima, Perú · 2026
        </div>
      </div>

      <app-toast-container></app-toast-container>
    </div>
  `,
  styles: [`
    .login-viewport {
      min-height: 100vh;
      background-color: #F8FAFC;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
    }

    .login-card {
      width: 100%;
      max-width: 420px;
      background-color: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 32px 30px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
    }

    .login-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }

    .brand-logo {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background-color: #0F172A;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .brand-titles {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .brand-name {
      font-size: 18px;
      font-weight: 700;
      color: #0F172A;
      letter-spacing: -0.02em;
      line-height: 1.1;
    }

    .brand-module {
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #64748B;
    }

    .login-header {
      margin-bottom: 22px;
    }

    .login-title {
      font-size: 21px;
      font-weight: 700;
      color: #0F172A;
      letter-spacing: -0.02em;
    }

    .login-subtitle {
      font-size: 13.5px;
      color: #64748B;
      margin-top: 3px;
    }

    .pwd-hint {
      font-size: 11px;
      font-weight: 500;
      color: #94A3B8;
    }

    .login-alert {
      background-color: #FEE2E2;
      color: #B91C1C;
      border: 1px solid #FECACA;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 12.5px;
      font-weight: 500;
      margin-bottom: 14px;
    }

    .login-submit-btn {
      width: 100%;
      padding: 11px 16px;
      font-size: 13.5px;
      margin-top: 4px;
    }

    .demo-access-section {
      margin-top: 24px;
      padding-top: 18px;
      border-top: 1px solid #E2E8F0;
    }

    .demo-divider {
      font-size: 11.5px;
      font-weight: 600;
      color: #64748B;
      margin-bottom: 10px;
      text-align: center;
    }

    .demo-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }

    .demo-role-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px;
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.14s ease;

      &:hover:not(:disabled) {
        background-color: #F1F5F9;
        border-color: #CBD5E1;
      }

      .demo-user {
        font-size: 12px;
        font-weight: 600;
        color: #0F172A;
      }

      .demo-tag {
        font-size: 10px;
        font-weight: 600;
        color: #475569;
        background-color: #E2E8F0;
        padding: 2px 6px;
        border-radius: 9999px;
      }
    }

    .login-footer {
      margin-top: 20px;
      text-align: center;
      font-size: 11px;
      color: #94A3B8;
    }
  `]
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string>('');

  readonly demoAccounts: DemoAccount[] = [
    { username: 'admin', label: 'Administrador', roleTag: 'ADMIN' },
    { username: 'logistica', label: 'Logística', roleTag: 'ADUANA' },
    { username: 'qaqc', label: 'Calidad', roleTag: 'QA/QC' },
    { username: 'almacen', label: 'Almacén', roleTag: 'PATIO' }
  ];

  readonly loginForm = this.fb.nonNullable.group({
    username: ['admin', [Validators.required]],
    password: ['Password123!', [Validators.required, Validators.minLength(4)]]
  });

  fillAndLogin(username: string): void {
    this.loginForm.patchValue({
      username,
      password: 'Password123!'
    });
    this.onSubmit();
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const payload = this.loginForm.getRawValue();
    this.authService.login(payload).subscribe({
      next: res => {
        this.loading.set(false);
        this.toastService.success(
          `Bienvenido, ${res.nombreCompleto}`,
          `Sesión iniciada como ${this.authService.getRoleDisplayName(res.rol)}`
        );
        this.router.navigate(['/dashboard']);
      },
      error: err => {
        this.loading.set(false);
        const msg =
          err.error?.message ||
          'Credenciales inválidas o servidor backend no disponible en puerto 8080.';
        this.errorMessage.set(msg);
      }
    });
  }
}
