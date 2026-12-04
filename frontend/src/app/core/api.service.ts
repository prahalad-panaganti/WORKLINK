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

  get<T = any>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.call(firstValueFrom(this.http.get<T>('/api' + path, { headers: new HttpHeaders(headers ?? {}) })));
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
