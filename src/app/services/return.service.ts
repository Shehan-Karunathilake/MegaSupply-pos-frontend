import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Data Transfer Object defining the structure of the return request payload.
 * Ensures strict typing when communicating with the Spring Boot backend.
 */
export interface ReturnRequestDTO {
  orderId: number | null;
  itemId: number | null;
  itemType: string;
  returnedQuantity: number | null;
  returnReason: string;
  clientReturnId?: string;
}

/**
 * Standardized API response wrapper interface to handle backend responses uniformly.
 */
export interface StandardResponse {
  code: number;
  message: string;
  data: string;
}

/**
 * Angular Service dedicated to handling product returns and refunds for Mega Supply POS.
 * Establishes a secure HTTP communication layer with the backend REST endpoints.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class ReturnService {
  // Base URL for the return processing API endpoint
  private readonly apiUrl = `${environment.apiUrl}/returns`;

  /**
   * Constructor-based dependency injection for the Angular HttpClient.
   * @param http The HttpClient module used for network requests.
   */
  constructor(private http: HttpClient) {}

  /**
   * Helper method to attach the JWT authorization token securely to outbound requests.
   * Ensures compliance with the backend's stateless security filter chain.
   *
   * @returns HttpHeaders configured with the active Bearer token.
   */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  /**
   * Dispatches the return payload to the backend system to execute the refund
   * and automated inventory replenishment logic.
   *
   * @param payload The finalized return transaction details from the UI.
   * @returns An Observable emitting the standardized success or error response.
   */
  processReturn(payload: ReturnRequestDTO): Observable<StandardResponse> {
    return this.http.post<StandardResponse>(`${this.apiUrl}/process`, payload, {
      headers: this.getHeaders(),
    });
  }

  /**
   * The 500 most recent returns, newest first (administrators only).
   * Mapped to GET /api/v1/returns/history
   */
  getHistory(): Observable<any> {
    return this.http.get(`${this.apiUrl}/history`, { headers: this.getHeaders() });
  }
}
