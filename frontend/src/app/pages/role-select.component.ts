import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-role-select',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="app">
      <h2 style="text-align:center">How do you want to use WorkLink?</h2>
      <p class="muted" style="text-align:center; margin-bottom:28px;">This decides what your dashboard looks like. Pick the one that fits.</p>
      @if (needsPhone()) {
        <div class="card" style="max-width:420px; margin:0 auto 24px;">
          <div class="field">
            <label>Phone number</label>
            <input type="tel" inputmode="tel" maxlength="16" placeholder="e.g. 9876543210" [(ngModel)]="phone" />
          </div>
          <p class="verif-note">Required so providers and customers can reach each other.</p>
        </div>
      }
      <div class="role-cards">
        <div class="role-card" (click)="choose('seeker')">
          <div class="icon">🔍</div><h3>I need a service</h3>
          <p>Browse providers, book appointments, and leave reviews.</p>
        </div>
        <div class="role-card" (click)="choose('provider')">
          <div class="icon">🛠️</div><h3>I offer a service</h3>
          <p>List your services, receive booking requests, and get rated.</p>
        </div>
      </div>
    </main>`,
})
export class RoleSelectComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  needsPhone = signal(false);
  phone = '';

  async ngOnInit() {
    try { const { user } = await this.api.get('/auth/me'); this.needsPhone.set(!user.has_phone); } catch { /* ignore */ }
  }

  async choose(role: 'seeker' | 'provider') {
    try {
      const body: any = { role };
      if (this.needsPhone()) {
        if (!/^\+?[0-9 \-]{10,16}$/.test(this.phone.trim())) {
          return this.toast.show('Please enter your phone number (10 to 13 digits) first.', true);
        }
        body.phone = this.phone.trim();
      }
      const { token, user } = await this.api.patch('/auth/role', body);
      this.auth.setSession(token, user); // token is re-issued with the new role
      this.toast.show(role === 'provider' ? "Great -- let's set up your provider profile." : 'Welcome! Start browsing providers.');
      await this.auth.goToRightPlace();
    } catch (e: any) { this.toast.show(e.message, true); }
  }
}
