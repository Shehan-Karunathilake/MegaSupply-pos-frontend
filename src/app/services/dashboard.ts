import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

/**
 * Service for the dashboard's sales figures. The server adds everything up, so the browser
 * no longer has to download every order ever made.
 */
@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private baseUrl = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  /** Helper that attaches the JWT access token to a request. */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  /**
   * Today's sales and profit, the all-time profit, and the sales of each of the last 30 days.
   * Profit figures are null for cashiers. Mapped to GET /api/v1/dashboard/summary
   */
  getSummary(): Observable<any> {
    return this.http.get(`${this.baseUrl}/summary`, { headers: this.getHeaders() });
  }
}
