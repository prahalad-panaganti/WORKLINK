import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { FmtDatePipe } from '../shared/fmt-date.pipe';
import { Row } from '../core/models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [FmtDatePipe],
  template: `
    <main class="app">
      <h2>Notifications</h2>
      @if (error()) { <div class="empty-state">{{ error() }}</div> }
      @else if (list() === null) { <div class="empty-state">Loading…</div> }
      @else if (list()!.length === 0) { <div class="empty-state">No notifications yet.</div> }
      @else {
        <div class="card" style="padding:0;">
          @for (n of list(); track n['id']) {
            <div class="notif">{{ n['message'] }}<time>{{ n['created_at'] | fmtDate }}</time></div>
          }
        </div>
      }
    </main>`,
})
export class NotificationsComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  list = signal<Row[] | null>(null);
  error = signal('');
  private timer: any;

  ngOnInit() {
    this.load();
    this.timer = setInterval(() => this.load(), 5000);
  }
  ngOnDestroy() { clearInterval(this.timer); }

  async load() {
    try { this.list.set((await this.api.get('/bookings/notifications')).notifications); this.error.set(''); }
    catch (e: any) { this.error.set(e.message); }
  }
}
