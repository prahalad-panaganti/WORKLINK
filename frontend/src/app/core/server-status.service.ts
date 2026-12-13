import { Injectable, signal } from '@angular/core';

/**
 * Wakes the backend as soon as the app opens (Render's free plan sleeps when idle).
 * The app itself is already on screen from the phone's cache; this only shows a small banner while
 * the server finishes starting, instead of making the person stare at a blank loading page.
 */
@Injectable({ providedIn: 'root' })
export class ServerStatusService {
  waking = signal(false);

  constructor() {
    void this.wake();
  }

  private async wake() {
    const banner = setTimeout(() => this.waking.set(true), 1500);   // only show it if the server is actually slow
    for (let i = 0; i < 20; i++) {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (res.ok && (await res.json())?.status === 'ok') break;
      } catch { /* server still starting */ }
      await new Promise((r) => setTimeout(r, 3000));
    }
    clearTimeout(banner);
    this.waking.set(false);
  }
}
