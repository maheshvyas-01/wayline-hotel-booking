import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Booking, BookingRequest, Hotel, Quote, StayOption } from './models';

export interface UiError { message: string; code: string; fields: Record<string, string>; }

/** Turns any failure into something safe to show: our API's message, or a friendly fallback. */
export function errorOf(e: unknown): UiError {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return { message: 'Cannot reach the server. Please check that the backend is running.', code: 'NETWORK', fields: {} };
    }
    const body = e.error as { code?: string; message?: string; details?: { field: string; message: string }[] } | null;
    const fields: Record<string, string> = {};
    (body?.details ?? []).forEach(d => (fields[d.field] = d.message));
    return { message: body?.message ?? 'Something went wrong. Please try again.', code: body?.code ?? 'UNKNOWN', fields };
  }
  return { message: 'Something went wrong. Please try again.', code: 'UNKNOWN', fields: {} };
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = '/api';

  private dates(checkIn?: string | null, checkOut?: string | null): HttpParams {
    let p = new HttpParams();
    if (checkIn) p = p.set('checkIn', checkIn);
    if (checkOut) p = p.set('checkOut', checkOut);
    return p;
  }

  locations() { return this.http.get<string[]>(`${this.base}/hotels/locations`); }

  search(location: string, checkIn?: string | null, checkOut?: string | null) {
    let params = this.dates(checkIn, checkOut);
    if (location) params = params.set('location', location);
    return this.http.get<Hotel[]>(`${this.base}/hotels`, { params });
  }

  hotel(id: number, checkIn?: string | null, checkOut?: string | null) {
    return this.http.get<Hotel>(`${this.base}/hotels/${id}`, { params: this.dates(checkIn, checkOut) });
  }

  quote(id: number, checkIn: string, checkOut: string) {
    return this.http.get<Quote>(`${this.base}/hotels/${id}/quote`, { params: this.dates(checkIn, checkOut) });
  }

  alternatives(id: number, checkIn: string, checkOut: string) {
    return this.http.get<StayOption[]>(`${this.base}/hotels/${id}/alternatives`, { params: this.dates(checkIn, checkOut) });
  }

  book(req: BookingRequest) { return this.http.post<Booking>(`${this.base}/bookings`, req); }

  lookup(reference: string, email: string) {
    return this.http.post<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}/lookup`, { email });
  }

  cancel(reference: string, email: string) {
    return this.http.post<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}/cancel`, { email });
  }
}
