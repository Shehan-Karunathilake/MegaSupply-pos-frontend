import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

/**
 * Service for the offline orders that the server refused. They are kept in the database,
 * so a manager can review them from ANY computer.
 */
@Injectable({
  providedIn: 'root',
})
export class RejectedOrderService {
  private baseUrl = `${environment.apiUrl}/rejected-orders`;

  constructor(private http: HttpClient) {}

  /** Helper that attaches the JWT access token to a request. */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  /**
   * Reports an order the server refused. The same order can be reported twice safely.
   * Mapped to POST /api/v1/rejected-orders
   *
   * @param entry { order, reason }: the order exactly as it was sent, and why it was refused.
   */
  record(entry: { order: any; reason: string }): Observable<any> {
    return this.http.post(
      this.baseUrl,
      {
        clientOrderId: entry.order?.clientOrderId,
        customerId: entry.order?.customerId ?? null,
        totalAmount: entry.order?.totalAmount ?? 0,
        reason: entry.reason,
        orderJson: JSON.stringify(entry.order),
      },
      { headers: this.getHeaders() },
    );
  }

  /** The refused orders that still need attention. Mapped to GET /api/v1/rejected-orders */
  list(): Observable<any> {
    return this.http.get(this.baseUrl, { headers: this.getHeaders() });
  }

  /** Marks an order as saved after all. Mapped to POST /api/v1/rejected-orders/{id}/resolve */
  resolve(rejectedId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/${rejectedId}/resolve`, {}, { headers: this.getHeaders() });
  }

  /** Gives up on an order (administrators only). Mapped to POST /api/v1/rejected-orders/{id}/dismiss */
  dismiss(rejectedId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/${rejectedId}/dismiss`, {}, { headers: this.getHeaders() });
  }
}
