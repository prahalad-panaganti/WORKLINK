import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

/** Thin promise-based wrapper over HttpClient. Errors become `Error(message)`. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  private async call<T>(req: Promise<T>): Promise<T> {
    try {
      return await req;
    } catch (e: any) {
      throw new Error(e?.error?.error || (e?.status === 0 ? 'Cannot reach the server.' : 'Something went wrong.'));
    }
  }

  /** Reads are retried a few times when the server is still waking up (no response / 502 / 503 / 504). */
  async get<T = any>(path: string, headers?: Record<string, string>): Promise<T> {
    const attempt = () => firstValueFrom(this.http.get<T>('/api' + path, { headers: new HttpHeaders(headers ?? {}) }));
    for (let i = 0; ; i++) {
      try {
        return await attempt();
      } catch (e: any) {
        const waking = [0, 502, 503, 504].includes(e?.status);
        if (!waking || i >= 5) return this.call(Promise.reject(e));
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  post<T = any>(path: string, body: unknown = {}, headers?: Record<string, string>): Promise<T> {
    return this.call(firstValueFrom(this.http.post<T>('/api' + path, body, { headers: new HttpHeaders(headers ?? {}) })));
  }
  patch<T = any>(path: string, body: unknown = {}): Promise<T> {
    return this.call(firstValueFrom(this.http.patch<T>('/api' + path, body)));
  }
  blob(path: string, headers: Record<string, string>): Promise<Blob> {
    return this.call(firstValueFrom(this.http.get('/api' + path, { headers: new HttpHeaders(headers), responseType: 'blob' })));
  }
}
