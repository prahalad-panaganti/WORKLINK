import { Injectable, effect, inject } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

/** Polls every 3 s and pops a toast for each new notification (the "live" feel of the old app). */
@Injectable({ providedIn: 'root' })
export class NotificationPoller {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private timer: any = null;
  private lastId = 0;
  private primed = false;

  constructor() {
    effect(() => {
      const u = this.auth.user();
      clearInterval(this.timer);
      this.timer = null;
      this.primed = false;
      this.lastId = 0;
      if (u && u.role) {
        this.check();
        this.timer = setInterval(() => this.check(), 3000);
      }
    });
  }

  private async check() {
    try {
      const { notifications } = await this.api.get('/bookings/notifications');
      if (!Array.isArray(notifications)) return;
      const maxId = notifications.reduce((m: number, n: any) => Math.max(m, Number(n.id) || 0), 0);
      if (!this.primed) { this.primed = true; this.lastId = maxId; return; }
      notifications
        .filter((n: any) => Number(n.id) > this.lastId)
        .sort((a: any, b: any) => a.id - b.id)
        .forEach((n: any) => this.toast.show(`🔔 ${n.message}`));
      this.lastId = Math.max(this.lastId, maxId);
    } catch { /* never break the page */ }
  }
}
