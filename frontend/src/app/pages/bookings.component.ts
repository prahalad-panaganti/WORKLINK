import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { Row } from '../core/models';
import { bookingCode } from '../core/utils';
import { FmtDatePipe, FmtScheduledPipe } from '../shared/fmt-date.pipe';

type FormKind = 'accept' | 'review' | 'cancel' | 'complain' | 'rate';

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [FormsModule, RouterLink, FmtDatePipe, FmtScheduledPipe],
  template: `
    <main class="app">
      <h2>Your bookings</h2>
      @if (loading()) { <div class="empty-state">Loading bookings...</div> }
      @else if (error()) {
        <div class="empty-state"><h3>Unable to load bookings</h3><p class="muted">{{ error() }}</p>
          <button class="btn-primary" style="margin-top:14px;" (click)="load()">Try again</button></div>
      }
      @else if (bookings().length === 0) {
        <div class="empty-state"><h3>No bookings yet</h3>
          <p class="muted">{{ isSeeker ? 'Browse services and book a provider to get started.' : 'Requests from seekers will show up here.' }}</p>
          @if (isSeeker) { <a routerLink="/catalog" class="card-link" style="color:var(--navy);">Browse providers →</a> }
        </div>
      }
      @for (b of bookings(); track b['id']) {
        <div class="ticket">
          <div class="ticket-stub">
            <div class="num">{{ code(b['id']) }}</div>
            <span class="status-pill status-{{ b['status'] }}">{{ b['status'].replaceAll('_', ' ') }}</span>
          </div>
          <div class="ticket-body">
            <h4>{{ b['service_type'] || 'Service' }}</h4>
            <div class="ticket-meta">
              @if (isSeeker) { Provider: {{ b['provider_name'] || 'Unknown' }}@if (b['price_per_hour'] != null) { · ₹{{ b['price_per_hour'] }}/hr } }
              @else { Seeker: {{ b['seeker_name'] || 'Unknown' }}@if (b['seeker_phone']) { · 📞 {{ b['seeker_phone'] }} } }
            </div>
            @if (b['seeker_location']) { <div class="ticket-meta">📍 {{ b['seeker_location'] }}</div> }
            @if (b['scheduled_for']) { <div class="ticket-meta">🗓️ <strong>Scheduled:</strong> {{ b['scheduled_for'] | fmtScheduled }}</div> }
            @if (b['requested_at']) { <div class="ticket-meta">Requested {{ b['requested_at'] | fmtDate }}</div> }
            @if (b['eta_minutes']) { <div class="ticket-meta">⏱️ Provider arrival: {{ b['eta_minutes'] }} minutes</div> }
            @if (b['responded_at']) { <div class="ticket-meta">Responded {{ b['responded_at'] | fmtDate }}</div> }
            @if (b['completed_at']) { <div class="ticket-meta">Completed {{ b['completed_at'] | fmtDate }}</div> }

            <!-- main actions -->
            @if (!isSeeker && b['status'] === 'pending') {
              <div class="ticket-actions">
                <button class="btn-primary" (click)="openForm(b['id'], 'accept')">Accept</button>
                <button class="btn-ghost" style="color:var(--brick); border-color:var(--brick);" (click)="reject(b['id'])">Reject</button>
              </div>
            }
            @if (isSeeker && b['status'] === 'accepted') {
              <div class="ticket-actions"><button class="btn-primary" (click)="complete(b['id'])">Mark completed</button></div>
            }
            @if (isSeeker && b['status'] === 'completed' && b['review_rating'] == null) {
              <div class="ticket-actions"><button class="btn-ghost" style="color:var(--ink); border-color:var(--line);" (click)="openForm(b['id'], 'review')">Leave a review</button></div>
            }

            <!-- cancel -->
            @if (isSeeker && b['status'] === 'pending') {
              <div class="ticket-actions"><button class="btn-ghost" style="color:var(--brick);border-color:var(--brick)" (click)="openForm(b['id'], 'cancel')">Cancel request</button></div>
            }
            @if (isSeeker && b['status'] === 'accepted') {
              @if (b['can_cancel']) {
                <div class="ticket-actions"><button class="btn-ghost" style="color:var(--brick);border-color:var(--brick)" (click)="openForm(b['id'], 'cancel')">Cancel booking</button></div>
                <div class="verif-note">You can cancel until {{ timeOnly(b['cancel_until']) }} (the arrival time your provider gave).</div>
              } @else {
                <div class="verif-note">⏱️ The cancellation time has passed because your provider is on the way. If something is wrong, use “Report a problem”.</div>
              }
            }
            @if (!isSeeker && b['status'] === 'accepted' && b['cancel_until'] && b['can_cancel']) {
              <div class="verif-note">The customer can still cancel until {{ timeOnly(b['cancel_until']) }}.</div>
            }
            @if (b['status'] === 'cancelled') {
              <div class="job-summary cancelled">
                <strong>❌ This booking was cancelled{{ b['cancelled_by'] === 'seeker' ? ' by the customer' : '' }}.</strong>
                {{ isSeeker ? 'The worker will no longer come.' : 'You do not need to go to the location.' }}
                @if (b['cancelled_at']) {
                  <div class="verif-note">Cancelled {{ b['cancelled_at'] | fmtDate }}{{ b['cancel_reason'] ? ' · Reason: ' + b['cancel_reason'] : '' }}</div>
                }
              </div>
            }

            <!-- rate customer / complaint -->
            @if (!isSeeker && b['status'] === 'completed' && b['seeker_rating'] == null) {
              <div class="ticket-actions"><button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="openForm(b['id'], 'rate')">Rate the customer</button></div>
            }
            @if (['accepted', 'completed', 'cancelled'].includes(b['status'])) {
              @if (b['my_complaint_id']) {
                <div class="verif-note">🚩 Your complaint C-{{ pad(b['my_complaint_id']) }} ({{ b['my_complaint_category'] }}):
                  <strong>{{ complaintLabel(b['my_complaint_status']) }}</strong>@if (b['my_complaint_note']) { — {{ b['my_complaint_note'] }} }</div>
              } @else {
                <div class="ticket-actions"><button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="openForm(b['id'], 'complain')">
                  🚩 {{ isSeeker ? 'Report a problem with the provider' : 'Report a problem with the customer' }}</button></div>
              }
            }

            <!-- job summary -->
            @if (b['status'] === 'completed') {
              <div class="job-summary">
                <strong>📋 Job summary</strong>
                <div class="js-row"><span>Service</span><span>{{ b['service_type'] }}</span></div>
                <div class="js-row"><span>Customer</span><span>{{ isSeeker ? user()!.name : b['seeker_name'] }}</span></div>
                <div class="js-row"><span>Service provider</span><span>{{ b['provider_name'] }}</span></div>
                @if (b['seeker_location']) { <div class="js-row"><span>Location</span><span>{{ b['seeker_location'] }}</span></div> }
                @if (b['scheduled_for']) { <div class="js-row"><span>Scheduled for</span><span>{{ b['scheduled_for'] | fmtScheduled }}</span></div> }
                @if (b['responded_at']) { <div class="js-row"><span>Accepted</span><span>{{ b['responded_at'] | fmtDate }}</span></div> }
                @if (b['eta_minutes']) { <div class="js-row"><span>Promised arrival</span><span>{{ b['eta_minutes'] }} minutes after accepting</span></div> }
                @if (b['completed_at']) { <div class="js-row"><span>Completed</span><span>{{ b['completed_at'] | fmtDate }}</span></div> }
                <div class="js-row"><span>Customer’s rating of the provider</span>
                  <span>@if (b['review_rating'] != null) { <span class="stars-static">{{ stars(b['review_rating']) }}</span> @if (b['review_comment']) { <em>“{{ b['review_comment'] }}”</em> } } @else { <span class="muted">Not rated yet</span> }</span></div>
                <div class="js-row"><span>Provider’s rating of the customer</span>
                  <span>@if (b['seeker_rating'] != null) { <span class="stars-static">{{ stars(b['seeker_rating']) }}</span> @if (b['seeker_rating_comment']) { <em>“{{ b['seeker_rating_comment'] }}”</em> } } @else { <span class="muted">Not rated yet</span> }</span></div>
                @if (!isSeeker && b['seeker_avg_rating'] != null) {
                  <div class="js-row"><span>Customer’s overall rating</span><span><span class="stars-static">{{ stars(b['seeker_avg_rating']) }}</span> {{ b['seeker_avg_rating'] }} ({{ b['seeker_rating_count'] }})</span></div>
                }
              </div>
            }

            <!-- inline forms -->
            @if (formKind(b['id']); as kind) {
              <div class="x-form" style="margin-top:10px;">
                @switch (kind) {
                  @case ('accept') {
                    <div class="field" style="max-width:220px;"><label>Your arrival time (minutes)</label>
                      <input type="number" min="1" step="1" placeholder="e.g. 30" [(ngModel)]="fv(b['id']).eta" /></div>
                    <button class="btn-primary" style="margin-top:10px;" (click)="accept(b['id'])">Confirm accept</button>
                  }
                  @case ('review') {
                    <div class="field"><label>Your rating</label>
                      <div class="star-input">@for (n of [1,2,3,4,5]; track n) { <span [class.filled]="n <= fv(b['id']).rating" (click)="fv(b['id']).rating = n">★</span> }</div></div>
                    <div class="field"><textarea rows="2" placeholder="How did it go?" [(ngModel)]="fv(b['id']).comment"></textarea></div>
                    <button class="btn-primary" (click)="review(b['id'])">Submit review</button>
                  }
                  @case ('cancel') {
                    <label>Why are you cancelling?</label>
                    <select [(ngModel)]="fv(b['id']).reason">@for (r of options().cancel_reasons; track r) { <option [value]="r">{{ r }}</option> }</select>
                    <input maxlength="120" placeholder="Anything else the provider should know? (optional)" [(ngModel)]="fv(b['id']).note" />
                    <p class="verif-note">The provider will be told that the booking is cancelled and that they should not come.</p>
                    <button class="btn-primary" style="background:var(--brick);border-color:var(--brick)" (click)="cancel(b['id'])">Yes, cancel booking</button>
                    <button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="closeForm(b['id'])">Keep booking</button>
                  }
                  @case ('complain') {
                    <label>What went wrong?</label>
                    <select [(ngModel)]="fv(b['id']).category"><option value="">Choose…</option>@for (c of options().categories; track c) { <option [value]="c">{{ c }}</option> }</select>
                    <label>Describe the problem</label>
                    <textarea rows="4" maxlength="1000" placeholder="Tell us what happened (at least 10 characters)…" [(ngModel)]="fv(b['id']).description"></textarea>
                    <p class="verif-note">Our team reviews every complaint. The other person is told a complaint was filed, but does not see what you wrote.</p>
                    <button class="btn-primary" (click)="complain(b['id'])">Submit complaint</button>
                    <button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="closeForm(b['id'])">Close</button>
                  }
                  @case ('rate') {
                    <label>How was the customer?</label>
                    <div class="star-row">@for (n of [1,2,3,4,5]; track n) { <button type="button" class="star-btn" (click)="fv(b['id']).rating = n">{{ n <= fv(b['id']).rating ? '★' : '☆' }}</button> }</div>
                    <textarea rows="2" maxlength="500" placeholder="Optional comment about the customer…" [(ngModel)]="fv(b['id']).comment"></textarea>
                    <button class="btn-primary" (click)="rate(b['id'])">Submit rating</button>
                    <button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="closeForm(b['id'])">Close</button>
                  }
                }
              </div>
            }
          </div>
        </div>
      }
    </main>`,
})
export class BookingsComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  user = inject(AuthService).user;

  bookings = signal<Row[]>([]);
  loading = signal(true);
  error = signal('');
  options = signal<{ categories: string[]; cancel_reasons: string[] }>({ categories: [], cancel_reasons: [] });
  private forms = signal<Record<number, FormKind | null>>({});
  private values = new Map<number, Row>();
  private timer: any;
  code = bookingCode;

  get isSeeker() { return this.user()?.role === 'seeker'; }
  formKind = (id: number) => this.forms()[id] ?? null;
  fv(id: number): Row {
    if (!this.values.has(id)) this.values.set(id, { eta: null, rating: 0, comment: '', reason: '', note: '', category: '', description: '' });
    return this.values.get(id)!;
  }
  pad = (n: number) => String(n).padStart(5, '0');
  stars = (n: number) => { const r = Math.max(0, Math.min(5, Math.round(Number(n) || 0))); return '★'.repeat(r) + '☆'.repeat(5 - r); };
  timeOnly = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  complaintLabel = (s: string) => ({ open: 'Received', under_review: 'Under review', resolved: 'Resolved', dismissed: 'Closed after review' } as Record<string, string>)[s] ?? s;

  ngOnInit() {
    this.load();
    this.api.get('/complaints/options').then((o) => {
      this.options.set(o);
    }).catch(() => {});
  }
  ngOnDestroy() { clearTimeout(this.timer); }

  async load() {
    try {
      const { bookings } = await this.api.get('/bookings/mine');
      this.bookings.set(Array.isArray(bookings) ? bookings : []);
      this.error.set('');
      this.scheduleCancelRefresh();
    } catch (e: any) { this.error.set(e?.message || 'Something went wrong while loading bookings.'); }
    this.loading.set(false);
  }

  openForm(id: number, kind: FormKind) {
    const v = this.fv(id);
    if (kind === 'cancel' && !v['reason']) v['reason'] = this.options().cancel_reasons[0] ?? '';
    this.forms.update((f) => ({ ...f, [id]: kind }));
  }
  closeForm(id: number) { this.forms.update((f) => ({ ...f, [id]: null })); }

  private async act(fn: () => Promise<any>, fallbackMsg?: string) {
    try { const r = await fn(); this.toast.show(r?.message || fallbackMsg || 'Done.'); await this.load(); }
    catch (e: any) { this.toast.show(e.message, true); }
  }

  async accept(id: number) {
    const eta = Number(this.fv(id)['eta']);
    if (!eta || eta <= 0) return this.toast.show('Please enter your estimated arrival time in minutes.', true);
    await this.act(() => this.api.patch(`/bookings/${id}/respond`, { action: 'accept', eta_minutes: eta }), 'Booking accepted.');
  }
  async reject(id: number) {
    if (!window.confirm('Are you sure you want to reject this booking?')) return;
    await this.act(() => this.api.patch(`/bookings/${id}/respond`, { action: 'reject' }), 'Booking rejected.');
  }
  async complete(id: number) {
    if (!window.confirm('Mark this booking as completed?')) return;
    await this.act(() => this.api.patch(`/bookings/${id}/complete`), 'Booking marked as completed.');
  }
  async review(id: number) {
    const v = this.fv(id);
    if (!v['rating']) return this.toast.show('Please select a star rating.', true);
    await this.act(() => this.api.post('/reviews', { booking_id: id, rating: v['rating'], comment: String(v['comment']).trim() }), 'Thanks for your feedback!');
  }
  async cancel(id: number) {
    const v = this.fv(id);
    const note = String(v['note']).trim();
    await this.act(() => this.api.patch(`/bookings/${id}/cancel`, { reason: note ? `${v['reason']}: ${note}` : v['reason'] }));
  }
  async complain(id: number) {
    const v = this.fv(id);
    if (!v['category']) return this.toast.show('Please choose what went wrong.', true);
    if (String(v['description']).trim().length < 10) return this.toast.show('Please describe the problem (at least 10 characters).', true);
    await this.act(() => this.api.post('/complaints', { booking_id: id, category: v['category'], description: String(v['description']).trim() }));
  }
  async rate(id: number) {
    const v = this.fv(id);
    if (!v['rating']) return this.toast.show('Please tap the stars to choose a rating.', true);
    await this.act(() => this.api.post('/reviews/seeker', { booking_id: id, rating: v['rating'], comment: String(v['comment']).trim() }));
  }

  /** When a cancel window closes, refresh so the button disappears. */
  private scheduleCancelRefresh() {
    clearTimeout(this.timer);
    const now = Date.now();
    const next = this.bookings()
      .filter((b) => b['status'] === 'accepted' && b['cancel_until'] && b['can_cancel'])
      .map((b) => new Date(b['cancel_until']).getTime() - now)
      .filter((ms) => ms > 0)
      .sort((a, b) => a - b)[0];
    if (next !== undefined && next < 6 * 3600 * 1000) this.timer = setTimeout(() => this.load(), next + 800);
  }
}
