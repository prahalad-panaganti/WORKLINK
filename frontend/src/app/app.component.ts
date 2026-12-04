import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './shared/toast.component';
import { NotificationPoller } from './core/notification-poller.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent],
  template: `<router-outlet /><app-toast />`,
})
export class AppComponent {
  // Instantiating the poller starts live notification toasts for logged-in users.
  private poller = inject(NotificationPoller);
}
