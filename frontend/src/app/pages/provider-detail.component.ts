import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { Row } from '../core/models';
import { avatarUrl } from '../core/utils';
import { FmtDatePipe } from '../shared/fmt-date.pipe';
import { VerifyBadgeComponent } from '../shared/verify-badge.component';

@Component({
  selector: 'app-provider-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, FmtDatePipe, VerifyBadgeComponent],
  template: `
    <main class="app">
      <div class="breadcrumb"><a routerLink="/catalog">Browse</a> / Provider details</div>
      @if (error()) { <div class="empty-state">{{ error() }}</div> }
      @else if (!p()) { <div class="empty-state">Loading…</div> }
      @else {
        <div class="provider-hero">
          <div class="info">
            <div class="provider-card-head">
              <img class="avatar avatar-lg" [src]="avatar()" [alt]="p()!['name']" />
              <div class="name-block">
                <h2 style="margin-bottom:2px;">{{ p()!['name'] }}</h2>
                <div class="exp">{{ p()!['experience_years'] || 0 }} yrs experience</div>
              </div>
            </div>
            <div class="provider-tags" style="margin-top:10px;">
              <span class="tag">{{ p()!['service_type'] }}</span>
              <app-verify-badge [badge]="p()!['verification'].badge" />
              <span class="tag" [class.available]="p()!['is_available']" [class.unavailable]="!p()!['is_available']">{{ p()!['is_available'] ? 'Available' : 'Unavailable' }}</span>
              <button type="button" class="btn-ghost btn-small" style="color:var(--ink); border-color:var(--line);" [disabled]="checking()" (click)="checkAvailability()">
                {{ checking() ? 'Checking…' : 'Check availability' }}
              </button>
            </div>
            <p class="muted">📍 {{ p()!['location'] }}</p>
            @if (p()!['phone']) { <p class="muted">📞 {{ p()!['phone'] }}</p> }
            <p>{{ p()!['bio'] || 'No bio provided yet.' }}</p>
            <p class="rating" style="font-size:1.1rem">★ {{ p()!['avg_rating'] || '—' }} {{ p()!['rating_count'] ? '(' + p()!['rating_count'] + ' reviews)' : '(no reviews yet)' }}</p>
          </div>
          <div class="book-box">
            <p class="price" style="font-size:1.4rem; margin-bottom:10px;">\${{ p()!['price_per_hour'] }}/hr</p>
            @if (!user()) {
              <a class="btn-primary" style="width:100%; text-align:center; display:block;" routerLink="/login">Log in to book</a>
            } @else if (user()!.role !== 'seeker') {
              <p class="muted" style="font-size:0.85rem">Only seeker accounts can book providers.</p>
            } @else if (!p()!['is_available']) {
              <button class="btn-primary" style="width:100%" disabled>Currently unavailable</button>
            } @else {
              <button class="btn-primary" style="width:100%" (click)="modal.set(true)">Book this service</button>
            }
          </div>
        </div>

        <div class="verif-panel">
          <h3>Skill verification <app-verify-badge [badge]="v().badge" /></h3>
          <div class="verif-stats">
            <div><b>{{ v().completed_jobs }}</b><span>Completed bookings</span></div>
            <div><b>{{ p()!['rating_count'] || 0 }}</b><span>Customer reviews</span></div>
            <div><b>{{ v().repeat_customers }}</b><span>Repeat customers</span></div>
          </div>
          @if (approved() && v().type === 'professional') {
            <p>🎓 Credentials reviewed@if (v().certificate_issuer) { · issued by <strong>{{ v().certificate_issuer }}</strong> }.</p>
          } @else if (approved()) {
            @if (v().skills.length) { <div class="provider-tags">@for (s of v().skills; track s) { <span class="tag">{{ s }}</span> }</div> }
            @if (v().work_photos.length) { <div class="work-gallery">@for (u of v().work_photos; track u) { <img [src]="u" alt="Previous work" loading="lazy" /> }</div> }
            <p class="verif-note">Work samples and quiz result were reviewed by WorkLink. Experience years are self-declared.</p>
          } @else if (v().badge.key === 'evidence_submitted') {
            <p class="muted">This provider has submitted evidence that is waiting for review.</p>
          } @else {
            <p class="muted">This provider has not completed skill verification yet.</p>
          }
        </div>

        <h3>Reviews</h3>
        @if (reviews().length === 0) { <p class="muted">No reviews yet.</p> }
        @for (r of reviews(); track $index) {
          <div class="card" style="padding:14px 18px;">
            <div class="rating">{{ '★'.repeat(r['rating']) }}{{ '☆'.repeat(5 - r['rating']) }}</div>
            <p style="margin:6px 0 4px;">{{ r['comment'] }}</p>
            <p class="muted" style="font-size:0.8rem">{{ r['seeker_name'] }} · {{ r['created_at'] | fmtDate }}</p>
          </div>
        }

        @if (modal()) {
          <div class="booking-modal">
            <div class="booking-modal-overlay" (click)="modal.set(false)"></div>
            <div class="booking-modal-box">
              <button type="button" class="booking-close" (click)="modal.set(false)">×</button>
              <h2>Book {{ p()!['service_type'] }}</h2>
              <p class="muted">Select when and where you need the service.</p>
              <div class="field"><label>📍 Service location</label>
                <input type="text" [(ngModel)]="bLocation" placeholder="e.g. 12 MG Road, Bengaluru" /></div>
              <div class="field"><label>📅 Booking date</label>
                <input type="date" [(ngModel)]="bDate" [min]="today" /></div>
              <div class="field"><label>🕐 Booking time</label>
                <input type="time" [(ngModel)]="bTime" /></div>
              <div class="booking-summary">{{ summary() }}</div>
              <div class="booking-modal-actions">
                <button type="button" class="btn-ghost" (click)="modal.set(false)">Cancel</button>
                <button type="button" class="btn-primary" [disabled]="booking()" (click)="confirm()">{{ booking() ? 'Booking…' : 'Confirm booking' }}</button>
              </div>
            </div>
          </div>
        }
      }
    </main>`,
})
export class ProviderDetailComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  user = inject(AuthService).user;

  p = signal<Row | null>(null);
  reviews = signal<Row[]>([]);
  error = signal('');
  checking = signal(false);
  modal = signal(false);
  booking = signal(false);

  bLocation = ''; bDate = ''; bTime = '';
  today = new Date().toISOString().split('T')[0];

  v = () => this.p()!['verification'];
  approved = () => ['reviewed', 'customer_trusted'].includes(this.v().badge.key);
  avatar = () => avatarUrl(this.p()!['name'], this.p()!['photo_url']);

  summary() {
    if (!this.bDate || !this.bTime) return 'Select date and time for your booking.';
    const d = new Date(`${this.bDate}T${this.bTime}`);
    return `Booking requested for ${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`;
  }

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    try {
      const [{ provider }, { reviews }] = await Promise.all([this.api.get(`/providers/${id}`), this.api.get(`/reviews/provider/${id}`)]);
      this.p.set(provider);
      this.reviews.set(reviews);
    } catch (e: any) { this.error.set(e.message); }
  }

  async checkAvailability() {
    this.checking.set(true);
    try {
      const { provider: fresh } = await this.api.get(`/providers/${this.p()!['id']}`);
      const changed = fresh.is_available !== this.p()!['is_available'];
      this.p.set(fresh);
      this.toast.show(changed
        ? (fresh.is_available ? `${fresh.name} is now available.` : `${fresh.name} is currently unavailable.`)
        : (fresh.is_available ? 'Still available.' : 'Still unavailable.'));
    } catch (e: any) { this.toast.show(e.message, true); }
    this.checking.set(false);
  }

  async confirm() {
    if (!this.bLocation.trim()) return this.toast.show('Please enter where you need this service.', true);
    if (!this.bDate) return this.toast.show('Please select a booking date.', true);
    if (!this.bTime) return this.toast.show('Please select a booking time.', true);
    if (new Date(`${this.bDate}T${this.bTime}`) < new Date()) return this.toast.show('Please select a future date and time.', true);
    this.booking.set(true);
    try {
      await this.api.post('/bookings', {
        provider_id: this.p()!['id'], seeker_location: this.bLocation.trim(),
        scheduled_date: this.bDate, scheduled_time: this.bTime,
      });
      this.toast.show('Booking requested! The provider has been notified.');
      this.router.navigateByUrl('/bookings');
    } catch (e: any) {
      this.toast.show(e.message, true);
      this.booking.set(false);
    }
  }
}
