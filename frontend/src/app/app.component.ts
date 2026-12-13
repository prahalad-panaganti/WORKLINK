import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './shared/toast.component';
import { NotificationPoller } from './core/notification-poller.service';
import { ServerStatusService } from './core/server-status.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent],
  template: `
    @if (server.waking()) {
      <div class="wake-banner" role="status">
        <span class="wake-dot" aria-hidden="true"></span>
        Connecting to server… the first start can take a little while.
      </div>
    }
    <router-outlet />
    <app-toast />
  `,
})
export class AppComponent {
  // Instantiating the poller starts live notification toasts for logged-in users.
  private poller = inject(NotificationPoller);
  server = inject(ServerStatusService);
}
