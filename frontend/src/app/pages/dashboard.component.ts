import { Component, OnInit, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { Row } from '../core/models';
import { bookingCode } from '../core/utils';
import { FmtDatePipe } from '../shared/fmt-date.pipe';
import { VerifyBadgeComponent } from '../shared/verify-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet, FmtDatePipe, VerifyBadgeComponent],
  template: `
    <ng-template #row let-b>
      <div class="ticket">
        <div class="ticket-stub">
          <div class="num">{{ code(b.id) }}</div>
          <span class="status-pill status-{{ b.status }}">{{ b.status.replace('_', ' ') }}</span>
        </div>
        <div class="ticket-body">
          <h4>{{ b.service_type }}</h4>
          <div class="ticket-meta">{{ user()!.role === 'seeker' ? 'Provider: ' + b.provider_name : 'Seeker: ' + b.seeker_name }}</div>
          @if (b.seeker_location) { <div class="ticket-meta">📍 {{ b.seeker_location }}</div> }
          <div class="ticket-meta">Requested {{ b.requested_at | fmtDate }}</div>
        </div>
      </div>
    </ng-template>

    <main class="app">
      @if (error()) { <div class="empty-state">{{ error() }}</div> }
      @else if (bookings() === null) { <div class="empty-state">Loading…</div> }
      @else {
        <h2>Welcome back, {{ user()!.name }} 👋</h2>
        @if (user()!.role === 'seeker') {
          <p class="muted">Here's what's happening with your bookings.</p>
          <div class="dash-grid">
            <div class="dash-card"><h3>Awaiting response</h3><div class="big-num">{{ count('pending') }}</div></div>
            <div class="dash-card"><h3>Accepted / in progress</h3><div class="big-num">{{ count('accepted') }}</div></div>
            <div class="dash-card"><h3>Completed</h3><div class="big-num">{{ count('completed') }}</div></div>
            <div class="dash-card"><h3>Need something done?</h3>
              <p class="muted">Browse plumbers, tutors, cleaners and more.</p>
              <a class="card-link" routerLink="/catalog">Browse services →</a></div>
          </div>
          <div class="section-title"><h3>Recent bookings</h3><a class="card-link" routerLink="/bookings">View all →</a></div>
          @if (bookings()!.length === 0) {
            <div class="empty-state">No bookings yet. <a routerLink="/catalog" style="color:var(--navy)">Browse providers</a></div>
          }
          @for (b of bookings()!.slice(0, 3); track b['id']) { <ng-container *ngTemplateOutlet="row; context: { $implicit: b }" /> }
        } @else {
          <p class="muted">Here's what's happening with your service.</p>
          @if (verification(); as v) {
            <div class="verif-banner" [class.ok]="v.status === 'approved'">
              <div><app-verify-badge [badge]="v.badge" /> &nbsp;{{ bannerText(v.status) }}</div>
              <a class="card-link" routerLink="/verification">{{ v.status === 'approved' ? 'View' : 'Verify now' }} →</a>
            </div>
          }
          <div class="availability-panel">
            <div class="availability-info">
              <div class="availability-title">Availability</div>
              <div class="availability-status" [class.available]="available()" [class.unavailable]="!available()">
                {{ available() ? 'Available' : 'Unavailable' }}
              </div>
            </div>
            <label class="availability-switch">
              <input type="checkbox" [checked]="available()" [disabled]="saving()" (change)="toggle($event)" />
              <span class="availability-slider"></span>
            </label>
          </div>
          <div class="dash-grid">
            <div class="dash-card"><h3>New requests</h3><div class="big-num">{{ pending().length }}</div></div>
            <div class="dash-card"><h3>Completed jobs</h3><div class="big-num">{{ count('completed') }}</div></div>
            <div class="dash-card"><h3>Manage your listing</h3>
              <p class="muted">Update pricing, bio, or availability.</p>
              <a class="card-link" routerLink="/provider-setup">Edit profile →</a></div>
          </div>
          @if (pending().length) {
            <div class="section-title"><h3>Requests waiting on you</h3><a class="card-link" routerLink="/bookings">View all →</a></div>
            @for (b of pending().slice(0, 3); track b['id']) { <ng-container *ngTemplateOutlet="row; context: { $implicit: b }" /> }
          } @else { <div class="empty-state">No pending requests right now.</div> }
        }
      }
    </main>`,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  user = this.auth.user;
  bookings = signal<Row[] | null>(null);
  error = signal('');
  verification = signal<Row | null>(null);
  available = signal(false);
  saving = signal(false);
  code = bookingCode;

  pending = () => (this.bookings() ?? []).filter((b) => b['status'] === 'pending');
  count = (s: string) => (this.bookings() ?? []).filter((b) => b['status'] === s).length;

  bannerText(status: string) {
    return ({
      unverified: 'Your profile is hidden from customers. Submit your evidence to get listed.',
      submitted: 'Your evidence is under review. Your profile is hidden from customers until it is approved.',
      approved: 'Your profile is live — customers can find and book you.',
      rejected: 'Your profile is hidden from customers. Check the reason and submit again.',
    } as Record<string, string>)[status] ?? '';
  }

  async ngOnInit() {
    if (!this.user()!.role) { this.router.navigateByUrl('/role-select'); return; }
    try {
      this.bookings.set((await this.api.get('/bookings/mine')).bookings);
      if (this.user()!.role === 'provider') {
        try { this.available.set(!!(await this.api.get('/providers/me')).provider?.is_available); } catch { /* ignore */ }
        try { this.verification.set((await this.api.get('/verification/me')).verification); } catch { /* ignore */ }
      }
      const msg = sessionStorage.getItem('profileUpdated');
      if (msg) { sessionStorage.removeItem('profileUpdated'); setTimeout(() => this.toast.show(msg), 200); }
    } catch (e: any) { this.error.set(e.message); }
  }

  async toggle(ev: Event) {
    const checked = (ev.target as HTMLInputElement).checked;
    this.saving.set(true);
    try {
      await this.api.patch('/providers/availability', { is_available: checked });
      this.available.set(checked);
      this.toast.show(checked ? 'You are now available.' : 'You are now unavailable.');
    } catch (e: any) {
      (ev.target as HTMLInputElement).checked = !checked;
      this.toast.show(e.message || 'Unable to update availability.', true);
    }
    this.saving.set(false);
  }
}
