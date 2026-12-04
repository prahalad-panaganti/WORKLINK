import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { Row } from '../core/models';
import { FmtDatePipe } from '../shared/fmt-date.pipe';

interface EvFile { url: SafeUrl; raw: string; isPdf: boolean; }

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, RouterLink, FmtDatePipe],
  template: `
    <header class="topbar"><div class="topbar-inner"><a routerLink="/" class="logo">Work<span>Link</span> admin</a></div></header>
    <main class="app">
      <h2>Verification review</h2>
      <p class="muted">Providers stay hidden from customers until you approve them. Evidence stays saved, so you can re-open any provider here at any time.</p>

      <div class="card" style="max-width:480px">
        <div class="field"><label>Admin key (ADMIN_KEY on the server)</label>
          <input type="password" [(ngModel)]="key" (keydown.enter)="loadList()" /></div>
        <button class="btn-primary" (click)="loadList()">Open review panel</button>
        <div style="margin-top:12px">
          @if (status()) { <div class="form-error">{{ status() }}</div> }
          @if (checking()) { <span class="muted">Checking…</span> }
        </div>
      </div>

      @if (authed()) {
        <div class="mode-tabs" style="display:flex">
          <button type="button" class="admin-tab" [class.active]="mode() === 'verification'" (click)="setMode('verification')">🛡️ Provider verification</button>
          <button type="button" class="admin-tab" [class.active]="mode() === 'complaints'" (click)="setMode('complaints')">🚩 Complaints{{ openComplaints() ? ' (' + openComplaints() + ' new)' : '' }}</button>
        </div>

        @if (mode() === 'verification') {
          <div class="admin-tabs">
            @for (t of tabs; track t[0]) {
              <button type="button" class="admin-tab" [class.active]="tab() === t[0]" (click)="tab.set(t[0]); detail.set(null); loadList()">{{ t[1] }} ({{ n(t[0]) }})</button>
            }
          </div>
          <div class="field" style="max-width:360px"><input placeholder="Search name, service or city…" [(ngModel)]="search" (ngModelChange)="debounce(loadList)" /></div>
          @for (p of list(); track p['id']) {
            <div class="admin-row">
              <div>
                <strong>{{ p['name'] }}</strong> · {{ p['service_type'] }} · {{ p['location'] }}
                <span class="tag">{{ p['verification_type'] === 'professional' ? 'Professional' : 'Independent' }}</span>
                <span class="tag {{ vCls(p['verification_status']) }}">{{ vLabel(p['verification_status']) }}</span>
                <div class="muted" style="font-size:0.8rem">Submitted {{ p['submitted_at'] | fmtDate }}{{ p['verified_at'] ? ' · Approved ' : '' }}{{ p['verified_at'] | fmtDate }}</div>
              </div>
              <button class="btn-primary btn-small" (click)="openDetail(p['id'])">View evidence</button>
            </div>
          } @empty { <p class="muted">Nobody in this list yet.</p> }

          @if (detail(); as d) {
            <div class="verif-panel">
              <h3>{{ d['name'] }} — {{ d['service_type'] }} <span class="tag {{ vCls(d['verification_status']) }}">{{ vLabel(d['verification_status']) }}</span></h3>
              <p class="muted">{{ d['location'] }} · phone {{ d['phone'] || '-' }} · {{ d['experience_years'] }} yrs (self-declared)<br>
                Submitted {{ d['submitted_at'] | fmtDate }}</p>
              @if (d['review_note']) { <p><strong>Last admin note:</strong> {{ d['review_note'] }}</p> }
              @if (d['verification_type'] === 'professional') {
                <p><strong>Issued by:</strong> {{ d['certificate_issuer'] }}</p>
              } @else {
                <p><strong>Quiz:</strong> {{ d['quiz_score'] }}/6 {{ d['quiz_passed'] ? '(passed)' : '(not passed)' }}<br>
                  <strong>Skills claimed:</strong> {{ d['skills'].join(', ') || '-' }}<br>
                  <strong>Reference:</strong> {{ d['reference_name'] || '-' }} {{ d['reference_phone'] }}</p>
              }
              <div class="work-gallery">
                @for (f of files(); track f.raw) {
                  @if (f.isPdf) { <a class="btn-ghost" style="color:var(--ink);border-color:var(--line)" target="_blank" [href]="f.url">📄 Open PDF</a> }
                  @else { <a target="_blank" [href]="f.url"><img [src]="f.url" alt="evidence" /></a> }
                } @empty { <span class="muted">No files saved.</span> }
              </div>
              <div class="field" style="margin-top:12px"><label>Note to provider (required when rejecting / removing)</label>
                <input maxlength="300" [(ngModel)]="note" /></div>
              @if (d['verification_status'] !== 'approved') { <button class="btn-primary" (click)="decide('approve')">Approve (make profile live)</button> }
              @if (d['verification_status'] !== 'rejected') {
                <button class="btn-ghost" style="color:var(--brick);border-color:var(--brick)" (click)="decide('reject')">
                  {{ d['verification_status'] === 'approved' ? 'Remove approval (hide profile)' : 'Reject' }}</button>
              }
            </div>
          }
        }

        @if (mode() === 'complaints') {
          <div class="admin-tabs">
            @for (t of ctabs; track t[0]) {
              <button type="button" class="admin-tab" [class.active]="ctab() === t[0]" (click)="ctab.set(t[0]); loadComplaints()">{{ t[1] }} ({{ cn(t[0]) }})</button>
            }
          </div>
          <div class="field" style="max-width:360px"><input placeholder="Search name, category or text…" [(ngModel)]="csearch" (ngModelChange)="debounce(loadComplaints)" /></div>
          @for (c of complaints(); track c['id']) {
            <div class="complaint-card">
              <div><strong>{{ c['ref'] }}</strong> · {{ c['category'] }}
                <span class="tag {{ c['status'] === 'resolved' ? 'v-reviewed' : c['status'] === 'dismissed' ? 'v-registered' : 'v-evidence_submitted' }}">{{ cLabel[c['status']] || c['status'] }}</span>
                <span class="muted" style="font-size:0.8rem"> · filed {{ c['created_at'] | fmtDate }}</span></div>
              <div class="muted" style="font-size:0.85rem; margin-top:4px">
                <strong>{{ c['complainant_role'] === 'provider' ? 'Provider' : 'Customer' }}</strong>
                {{ c['complainant_role'] === 'provider' ? c['provider_name'] : c['seeker_name'] }} complained about
                <strong>{{ c['complainant_role'] === 'provider' ? 'the customer' : 'the provider' }}</strong> {{ c['against_name'] }}
                ({{ c['against_total'] }} complaint{{ c['against_total'] === 1 ? '' : 's' }} in total against them)</div>
              <div class="cc-text">{{ c['description'] }}</div>
              @if (c['counter']) { <div class="verif-note"><strong>Other side also complained:</strong> {{ c['counter'].category }} — {{ c['counter'].description }}</div> }
              <div class="verif-note">
                Booking {{ c['booking_code'] }} · {{ c['service_type'] }} · {{ c['booking_status'] }}{{ c['seeker_location'] ? ' · 📍 ' + c['seeker_location'] : '' }}<br>
                Customer: {{ c['seeker_name'] }}{{ c['seeker_phone'] ? ' · 📞 ' + c['seeker_phone'] : '' }}<br>
                Provider: {{ c['provider_name'] }}{{ c['provider_phone'] ? ' · 📞 ' + c['provider_phone'] : '' }}<br>
                Ratings given: customer → provider {{ c['customer_rating'] ?? '—' }}/5 · provider → customer {{ c['provider_rating'] ?? '—' }}/5
                @if (c['cancel_reason']) { <br>Cancel reason: {{ c['cancel_reason'] }} }
              </div>
              @if (c['admin_note']) { <div class="verif-note"><strong>Admin note:</strong> {{ c['admin_note'] }}</div> }
              <div class="field" style="margin-top:10px"><input maxlength="500" placeholder="Note to the person who complained (required to resolve / close)" [(ngModel)]="cnotes[c['id']]" /></div>
              <div class="ticket-actions">
                @if (c['status'] === 'open') { <button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="decideComplaint(c['id'], 'under_review')">Mark under review</button> }
                @if (c['status'] !== 'resolved') { <button class="btn-primary btn-small" (click)="decideComplaint(c['id'], 'resolved')">Resolve</button> }
                @if (c['status'] !== 'dismissed') { <button class="btn-ghost" style="color:var(--brick);border-color:var(--brick)" (click)="decideComplaint(c['id'], 'dismissed')">Close (no action)</button> }
                <button class="btn-ghost" style="color:var(--ink);border-color:var(--line)" (click)="setMode('verification'); openDetail(c['provider_id'])">View provider's verification evidence</button>
              </div>
            </div>
          } @empty { <p class="muted">No complaints here.</p> }
        }
      }
    </main>`,
})
export class AdminComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private san = inject(DomSanitizer);

  key = sessionStorage.getItem('wl_admin_key') || '';
  status = signal('');
  checking = signal(false);
  authed = signal(false);
  mode = signal<'verification' | 'complaints'>('verification');

  tabs: [string, string][] = [['submitted', 'Waiting for review'], ['approved', 'Approved (live)'], ['rejected', 'Rejected / removed'], ['all', 'All']];
  ctabs: [string, string][] = [['open', 'New'], ['under_review', 'Under review'], ['resolved', 'Resolved'], ['dismissed', 'Closed'], ['all', 'All']];
  cLabel: Record<string, string> = { open: 'New', under_review: 'Under review', resolved: 'Resolved', dismissed: 'Closed' };

  tab = signal('submitted');
  ctab = signal('open');
  counts = signal<Record<string, number>>({});
  ccounts = signal<Record<string, number>>({});
  openComplaints = signal(0);
  list = signal<Row[]>([]);
  complaints = signal<Row[]>([]);
  detail = signal<Row | null>(null);
  files = signal<EvFile[]>([]);
  search = ''; csearch = ''; note = '';
  cnotes: Record<number, string> = {};
  private t: any;

  ngOnInit() { if (this.key) this.loadList(); }

  debounce = (fn: () => void) => { clearTimeout(this.t); this.t = setTimeout(() => fn.call(this), 300); };
  h = () => ({ 'x-admin-key': this.key.trim() });

  n(k: string) {
    const c = this.counts();
    return k === 'all' ? (c['submitted'] || 0) + (c['approved'] || 0) + (c['rejected'] || 0) : c[k] || 0;
  }
  cn(k: string) {
    const c = this.ccounts();
    return k === 'all' ? Object.values(c).reduce((a, b) => a + b, 0) : c[k] || 0;
  }
  vLabel = (s: string) => ({ submitted: 'Waiting', approved: 'Approved', rejected: 'Rejected' } as Record<string, string>)[s] || s;
  vCls = (s: string) => ({ submitted: 'v-evidence_submitted', approved: 'v-reviewed', rejected: 'v-registered' } as Record<string, string>)[s] || '';

  async loadList() {
    if (!this.key.trim()) { this.status.set('Please type your admin key first.'); return; }
    sessionStorage.setItem('wl_admin_key', this.key.trim());
    this.checking.set(true); this.status.set('');
    try {
      const data = await this.api.get(`/verification/admin/list?status=${this.tab()}&q=${encodeURIComponent(this.search.trim())}`, this.h());
      this.counts.set(data.counts); this.list.set(data.providers); this.authed.set(true);
      this.refreshComplaintBadge();
      if (this.mode() === 'complaints') this.loadComplaints();
    } catch (e: any) {
      this.authed.set(false);
      sessionStorage.removeItem('wl_admin_key');
      let msg = e.message;
      if (/disabled/i.test(msg)) msg += ' Set the ADMIN_KEY environment variable and restart the backend.';
      this.status.set(msg);
    }
    this.checking.set(false);
  }

  setMode(m: 'verification' | 'complaints') { this.mode.set(m); if (m === 'complaints') this.loadComplaints(); }

  async openDetail(id: number) {
    try {
      const { provider, evidence } = await this.api.get(`/verification/admin/provider/${id}`, this.h());
      this.detail.set(provider); this.note = ''; this.files.set([]);
      const out: EvFile[] = [];
      for (const e of evidence) {
        const blob = await this.api.blob(`/verification/admin/file/${e.id}`, this.h());
        const raw = URL.createObjectURL(blob);
        out.push({ raw, url: this.san.bypassSecurityTrustUrl(raw), isPdf: blob.type === 'application/pdf' });
      }
      this.files.set(out);
    } catch (e: any) { this.toast.show(e.message, true); }
  }

  async decide(decision: 'approve' | 'reject') {
    try {
      const r = await this.api.post('/verification/admin/decision', { provider_id: this.detail()!['id'], decision, note: this.note }, this.h());
      this.toast.show(r.message); this.detail.set(null); this.loadList();
    } catch (e: any) { this.toast.show(e.message, true); }
  }

  async refreshComplaintBadge() {
    try { this.openComplaints.set((await this.api.get('/complaints/admin/list?status=open', this.h())).counts.open || 0); } catch { /* ignore */ }
  }

  async loadComplaints() {
    try {
      const { complaints, counts } = await this.api.get(`/complaints/admin/list?status=${this.ctab()}&q=${encodeURIComponent(this.csearch.trim())}`, this.h());
      this.complaints.set(complaints); this.ccounts.set(counts); this.openComplaints.set(counts.open || 0);
    } catch (e: any) { this.toast.show(e.message, true); }
  }

  async decideComplaint(id: number, status: string) {
    try {
      const r = await this.api.post(`/complaints/admin/${id}/decision`, { status, note: this.cnotes[id] || '' }, this.h());
      this.toast.show(r.message); this.loadComplaints();
    } catch (e: any) { this.toast.show(e.message, true); }
  }
}
