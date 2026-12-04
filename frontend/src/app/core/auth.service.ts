import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from './api.service';
import { User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  private readonly _user = signal<User | null>(this.read());
  readonly user = this._user.asReadonly();

  get token(): string | null { return localStorage.getItem('wl_token'); }

  private read(): User | null {
    try { return JSON.parse(localStorage.getItem('wl_user') || 'null'); } catch { return null; }
  }

  setSession(token: string, user: User) {
    localStorage.setItem('wl_token', token);
    localStorage.setItem('wl_user', JSON.stringify(user));
    this._user.set(user);
  }

  clear() {
    localStorage.removeItem('wl_token');
    localStorage.removeItem('wl_user');
    this._user.set(null);
  }

  logout() {
    this.clear();
    this.router.navigateByUrl('/');
  }

  /** After login / role choice: send the person to the right first page. */
  async goToRightPlace() {
    const user = this._user();
    if (!user) return this.router.navigateByUrl('/login');
    if (!user.role) return this.router.navigateByUrl('/role-select');
    if (user.role === 'provider') {
      try {
        const { provider } = await this.api.get('/providers/me');
        return this.router.navigateByUrl(provider ? '/dashboard' : '/provider-setup');
      } catch {
        return this.router.navigateByUrl('/provider-setup');
      }
    }
    return this.router.navigateByUrl('/dashboard');
  }
}
