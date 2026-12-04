import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Row } from '../core/models';

@Component({
  selector: 'app-analytics',
  standalone: true,
  template: `
    <main class="app">
      <h2>Platform insights</h2>
      @if (error()) { <div class="empty-state">{{ error() }}</div> }
      @else if (!d()) { <div class="empty-state">Loading…</div> }
      @else {
        <div class="stat-grid">
          <div class="stat-box"><div class="num">{{ d()!.satisfaction.total_bookings }}</div><div class="label">Total bookings</div></div>
          <div class="stat-box"><div class="num">{{ d()!.satisfaction.completed }}</div><div class="label">Completed</div></div>
          <div class="stat-box"><div class="num">{{ d()!.satisfaction.declined }}</div><div class="label">Declined / expired</div></div>
          <div class="stat-box"><div class="num">{{ d()!.satisfaction.avg_rating_overall ?? '—' }}</div><div class="label">Avg rating</div></div>
        </div>
        <div class="card">
          <h3>Popular services</h3>
          @if (d()!.popularServices.length) {
            <table><thead><tr><th>Service</th><th>Bookings</th></tr></thead>
              <tbody>@for (s of d()!.popularServices; track s.service_type) { <tr><td>{{ s.service_type }}</td><td>{{ s.bookings }}</td></tr> }</tbody></table>
          } @else { <p class="muted">No bookings yet.</p> }
        </div>
        <div class="card">
          <h3>Top-rated providers</h3>
          @if (d()!.topProviders.length) {
            <table><thead><tr><th>Provider</th><th>Service</th><th>Rating</th></tr></thead>
              <tbody>@for (p of d()!.topProviders; track $index) { <tr><td>{{ p.name }}</td><td>{{ p.service_type }}</td><td>★ {{ p.avg_rating }} ({{ p.rating_count }})</td></tr> }</tbody></table>
          } @else { <p class="muted">No reviews yet.</p> }
        </div>
      }
    </main>`,
})
export class AnalyticsComponent implements OnInit {
  private api = inject(ApiService);
  d = signal<Row | null>(null);
  error = signal('');
  async ngOnInit() {
    try { this.d.set(await this.api.get('/analytics')); } catch (e: any) { this.error.set(e.message); }
  }
}
